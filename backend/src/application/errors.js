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
