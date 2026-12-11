import { TerminalSessionError } from './errors.js';

const RATE_WINDOW_MS = 60_000;
const RATE_SWEEP_THRESHOLD = 10_000;
const CONNECTOR_ERRORS = new Set(['ADDRESS_BLOCKED', 'CONNECT_TIMEOUT', 'HOST_UNREACHABLE']);

/**
 * @typedef {import('./errors.js').SessionEndReason} SessionEndReason
 *
 * @typedef {Object} SessionLimits
 * @property {number} maxSessionsPerIp
 * @property {number} maxSessionsTotal
 * @property {number} connectsPerMinute Connection attempts per client IP.
 * @property {number} connectTimeoutMs
 * @property {number} idleTimeoutMs Time without keyboard input before the session ends.
 * @property {number} maxSessionMs
 *
 * @typedef {Object} Timers
 * @property {() => number} now
 * @property {(fn: () => void, ms: number) => unknown} setTimeout
 * @property {(handle: any) => void} clearTimeout
 *
 * @typedef {Object} TerminalSession
 * @property {{ id: string, name: string }} bbs
 * @property {(bytes: Uint8Array) => void} write Keyboard input from the user.
 * @property {(listener: (bytes: Uint8Array) => void) => void} onData Output for the screen.
 *   Output that arrives before a listener is set is kept and delivered to it.
 * @property {(listener: (reason: SessionEndReason) => void) => void} onEnd Called once.
 * @property {() => void} pause
 * @property {() => void} resume
 * @property {(reason?: SessionEndReason) => void} close
 */

/** @type {Timers} Unref'd, so a session timer never keeps the process alive on its own. */
const systemTimers = {
  now: () => Date.now(),
  setTimeout: (fn, ms) => setTimeout(fn, ms).unref(),
  clearTimeout: (handle) => clearTimeout(handle),
};

/**
 * Opens terminal sessions to listed BBSes. The client names a BBS by id and
 * never supplies a host or port, so the bridge cannot be used as an open relay.
 * @param {{
 *   directory: import('../ports/bbs-directory.js').BbsDirectoryReader,
 *   connector: import('../ports/terminal-connector.js').TerminalConnector,
 *   limits: SessionLimits,
 *   timers?: Timers
 * }} deps
 */
export function createTerminalSessions({ directory, connector, limits, timers = systemTimers }) {
  /** @type {Map<string, number[]>} */
  const attemptsByIp = new Map();
  /** @type {Map<string, number>} */
  const sessionsByIp = new Map();
  /** @type {Set<(reason: SessionEndReason) => void>} */
  const enders = new Set();
  let reserved = 0;
  let shuttingDown = false;

  /**
   * @param {string} bbsId
   * @param {string} clientIp
   * @returns {Promise<TerminalSession>}
   */
  async function open(bbsId, clientIp) {
    if (shuttingDown) throw new TerminalSessionError('SERVER_SHUTDOWN', 'The server is shutting down.');
    recordAttempt(clientIp);

    const entry = await directory.findById(bbsId);
    if (!entry) throw new TerminalSessionError('BBS_NOT_FOUND', `No BBS with id "${bbsId}".`);

    reserveSlot(clientIp);
    let connection;
    try {
      connection = await connector.connect(entry.telnet, { timeoutMs: limits.connectTimeoutMs });
    } catch (err) {
      releaseSlot(clientIp);
      throw toSessionError(err);
    }
    return startSession({ id: entry.id, name: entry.name }, connection, () => releaseSlot(clientIp));
  }

  /** @param {string} ip */
  function recordAttempt(ip) {
    const now = timers.now();
    if (attemptsByIp.size > RATE_SWEEP_THRESHOLD) sweepAttempts(now);
    const recent = (attemptsByIp.get(ip) ?? []).filter((time) => now - time < RATE_WINDOW_MS);
    if (recent.length >= limits.connectsPerMinute) {
      attemptsByIp.set(ip, recent);
      throw new TerminalSessionError('RATE_LIMITED', 'Too many connection attempts. Wait a minute.');
    }
    recent.push(now);
    attemptsByIp.set(ip, recent);
  }

  /** @param {number} now */
  function sweepAttempts(now) {
    for (const [ip, times] of attemptsByIp) {
      if (times.every((time) => now - time >= RATE_WINDOW_MS)) attemptsByIp.delete(ip);
    }
  }

  /** @param {string} ip */
  function reserveSlot(ip) {
    const forIp = sessionsByIp.get(ip) ?? 0;
    if (forIp >= limits.maxSessionsPerIp) {
      throw new TerminalSessionError('TOO_MANY_SESSIONS', 'Too many open sessions from this address.');
    }
    if (reserved >= limits.maxSessionsTotal) {
      throw new TerminalSessionError('SERVER_BUSY', 'The server has no free terminal sessions.');
    }
    sessionsByIp.set(ip, forIp + 1);
    reserved += 1;
  }

  /** @param {string} ip */
  function releaseSlot(ip) {
    const forIp = (sessionsByIp.get(ip) ?? 1) - 1;
    if (forIp <= 0) sessionsByIp.delete(ip);
    else sessionsByIp.set(ip, forIp);
    reserved -= 1;
  }

  /**
   * @param {{ id: string, name: string }} bbs
   * @param {import('../ports/terminal-connector.js').TerminalConnection} connection
   * @param {() => void} release
   * @returns {TerminalSession}
   */
  function startSession(bbs, connection, release) {
    let ended = false;
    let lastInput = timers.now();
    /** @type {((bytes: Uint8Array) => void) | null} */
    let dataListener = null;
    /** @type {Uint8Array[]} */
    const pending = [];
    /** @type {Array<(reason: SessionEndReason) => void>} */
    const endListeners = [];

    const maxTimer = timers.setTimeout(() => end('SESSION_LIMIT'), limits.maxSessionMs);
    let idleTimer = timers.setTimeout(checkIdle, limits.idleTimeoutMs);

    function checkIdle() {
      const quietFor = timers.now() - lastInput;
      if (quietFor >= limits.idleTimeoutMs) end('IDLE_TIMEOUT');
      else idleTimer = timers.setTimeout(checkIdle, limits.idleTimeoutMs - quietFor);
    }

    /** @param {SessionEndReason} reason */
    function end(reason) {
      if (ended) return;
      ended = true;
      timers.clearTimeout(maxTimer);
      timers.clearTimeout(idleTimer);
      enders.delete(end);
      release();
      connection.close();
      for (const listener of endListeners) listener(reason);
    }

    connection.onData((bytes) => {
      if (dataListener) dataListener(bytes);
      else pending.push(bytes);
    });
    connection.onClose(() => end('REMOTE_CLOSED'));
    enders.add(end);

    return {
      bbs,
      write(bytes) {
        if (ended) return;
        lastInput = timers.now();
        connection.write(bytes);
      },
      onData(listener) {
        dataListener = listener;
        for (const bytes of pending.splice(0)) listener(bytes);
      },
      onEnd(listener) {
        endListeners.push(listener);
      },
      pause: () => connection.pause(),
      resume: () => connection.resume(),
      close: (reason = 'CLIENT_CLOSED') => end(reason),
    };
  }

  return {
    open,
    /**
     * Ends every session and refuses new ones. Used during graceful shutdown.
     * @param {SessionEndReason} reason
     */
    closeAll(reason) {
      shuttingDown = true;
      for (const end of [...enders]) end(reason);
    },
    /** @returns {number} Sessions open or connecting. */
    activeCount: () => reserved,
  };
}

/**
 * @param {unknown} err
 * @returns {Error}
 */
function toSessionError(err) {
  const code = /** @type {{ code?: string }} */ (err)?.code;
  if (code && CONNECTOR_ERRORS.has(code)) {
    return new TerminalSessionError(
      /** @type {SessionEndReason} */ (code),
      /** @type {Error} */ (err).message,
    );
  }
  return /** @type {Error} */ (err);
}
