/**
 * Keeps the last reachability result per BBS in memory. Results are rebuilt
 * after a restart by the next status sweep.
 * @returns {import('../../ports/status-store.js').StatusStore}
 */
export function createMemoryStatusStore() {
  /** @type {Map<string, import('../../ports/status-store.js').BbsStatus>} */
  const statuses = new Map();
  return {
    get: (id) => statuses.get(id),
    set: (id, status) => {
      statuses.set(id, Object.freeze({ ...status }));
    },
  };
}
