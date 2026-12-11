/**
 * Runs a task now (after an initial delay) and then repeatedly, one run at a time.
 * stop() cancels the next run and aborts the current one through its signal.
 * Timers are unref'd, so a pending run never keeps the process alive.
 * @param {{
 *   task: (signal: AbortSignal) => Promise<unknown>,
 *   intervalMs: number,
 *   initialDelayMs?: number,
 *   onError?: (err: unknown) => void
 * }} options
 */
export function createIntervalScheduler({ task, intervalMs, initialDelayMs = 0, onError = () => {} }) {
  /** @type {ReturnType<typeof setTimeout> | undefined} */
  let timer;
  /** @type {AbortController | undefined} */
  let controller;
  let stopped = true;

  /** @param {number} delay */
  function schedule(delay) {
    timer = setTimeout(run, delay);
    timer.unref?.();
  }

  async function run() {
    controller = new AbortController();
    try {
      await task(controller.signal);
    } catch (err) {
      onError(err);
    }
    if (!stopped) schedule(intervalMs);
  }

  return {
    start() {
      if (!stopped) return;
      stopped = false;
      schedule(initialDelayMs);
    },
    stop() {
      stopped = true;
      clearTimeout(timer);
      controller?.abort();
    },
  };
}
