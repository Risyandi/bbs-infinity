/**
 * Base error for domain rule violations. Each error has a stable `code`
 * that the HTTP adapter maps to a status code.
 */
export class DomainError extends Error {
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

export class InvalidWorldError extends DomainError {
  /** @param {string[]} problems Field paths and rules only, never raw values. */
  constructor(problems) {
    super('INVALID_WORLD', `World data failed validation: ${problems.join('; ')}`);
    this.problems = problems;
  }
}

export class InvalidBbsDirectoryError extends DomainError {
  /** @param {string[]} problems Field paths and rules only, never raw values. */
  constructor(problems) {
    super('INVALID_BBS_DIRECTORY', `BBS directory failed validation: ${problems.join('; ')}`);
    this.problems = problems;
  }
}
