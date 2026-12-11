/**
 * Base error for use-case failures. Each error has a stable `code`
 * that the HTTP adapter maps to a status code.
 */
export class ApplicationError extends Error {
  /**
   * @param {string} code
   * @param {string} message
   */
  constructor(code, message) {
    super(message);
    this.name = new.target.name;
    this.code = code;
  }
}

export class WorldNotFoundError extends ApplicationError {
  /** @param {string} id */
  constructor(id) {
    super('WORLD_NOT_FOUND', `No world with id "${id}".`);
  }
}

export class WorldConflictError extends ApplicationError {
  /** @param {string} id */
  constructor(id) {
    super('WORLD_CONFLICT', `A world with id "${id}" already exists.`);
  }
}

export class InvalidIntentError extends ApplicationError {
  /** @param {number} maxLength */
  constructor(maxLength) {
    super('INVALID_INTENT', `Intent must be non-empty text of at most ${maxLength} characters.`);
  }
}

export class GeneratorUnavailableError extends ApplicationError {
  constructor() {
    super('GENERATOR_UNAVAILABLE', 'World generation is not configured on this server.');
  }
}

export class BbsNotFoundError extends ApplicationError {
  /** @param {string} id */
  constructor(id) {
    super('BBS_NOT_FOUND', `No BBS with id "${id}".`);
  }
}

/**
 * Why a terminal session could not open or why it ended. The WebSocket
 * adapter maps each code to a close code.
 * @typedef {'BBS_NOT_FOUND' | 'RATE_LIMITED' | 'TOO_MANY_SESSIONS' | 'SERVER_BUSY'
 *   | 'ADDRESS_BLOCKED' | 'CONNECT_TIMEOUT' | 'HOST_UNREACHABLE'
 *   | 'IDLE_TIMEOUT' | 'SESSION_LIMIT' | 'REMOTE_CLOSED' | 'CLIENT_CLOSED' | 'SERVER_SHUTDOWN'} SessionEndReason
 */

export class TerminalSessionError extends ApplicationError {
  /**
   * @param {SessionEndReason} code
   * @param {string} message
   */
  constructor(code, message) {
    super(code, message);
  }
}
