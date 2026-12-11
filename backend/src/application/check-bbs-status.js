/**
 * Checks every listed BBS and records whether it accepts connections.
 * At most `concurrency` checks run at once. An aborted sweep starts no new checks.
 * @param {{
 *   directory: import('../ports/bbs-directory.js').BbsDirectoryReader,
 *   probe: import('../ports/status-store.js').ReachabilityProbe,
 *   statuses: import('../ports/status-store.js').StatusStore,
 *   concurrency: number,
 *   now?: () => Date
 * }} deps
 */
export function createCheckBbsStatus({ directory, probe, statuses, concurrency, now = () => new Date() }) {
  /**
   * @param {{ signal?: AbortSignal }} [options]
   * @returns {Promise<{ checked: number, online: number }>}
   */
  return async function checkBbsStatus({ signal } = {}) {
    const entries = await directory.list();
    let next = 0;
    let checked = 0;
    let online = 0;

    async function worker() {
      while (next < entries.length && !signal?.aborted) {
        const entry = entries[next];
        next += 1;
        const reachable = await probe.isReachable(entry.telnet);
        statuses.set(entry.id, { state: reachable ? 'online' : 'offline', checkedAt: now().toISOString() });
        checked += 1;
        if (reachable) online += 1;
      }
    }

    const workers = Math.max(1, Math.min(concurrency, entries.length));
    await Promise.all(Array.from({ length: workers }, worker));
    return { checked, online };
  };
}
