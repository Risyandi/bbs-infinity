import { InvalidWorldError } from './errors.js';

/**
 * @typedef {{ id: string, name: string, description: string }} Board
 * @typedef {{ id: string, handle: string, persona: string }} User
 * @typedef {{ title: string, description: string }} Game
 * @typedef {{ name: string, greeting: string }} Sysop
 * @typedef {{
 *   id: string,
 *   title: string,
 *   summary: string,
 *   boards: Board[],
 *   users: User[],
 *   game: Game,
 *   sysop: Sysop
 * }} World
 */

export const LIMITS = Object.freeze({
  id: 64,
  handle: 32,
  title: 120,
  text: 300,
  summary: 500,
  boards: 10,
  users: 20,
});

/** Lowercase words separated by single hyphens, for example "kyoto-trip-plan". */
export const ID_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/**
 * Validates untrusted world data (for example, LLM output) and returns a clean copy.
 * Unknown fields are dropped. Throws InvalidWorldError when a rule fails.
 * @param {unknown} raw
 * @returns {World}
 */
export function parseWorld(raw) {
  const problems = findProblems(raw);
  if (problems.length > 0) {
    throw new InvalidWorldError(problems);
  }
  return normalize(/** @type {Record<string, any>} */ (raw));
}

/**
 * @param {World} world
 * @returns {{ id: string, title: string, summary: string }}
 */
export function toSummary(world) {
  return { id: world.id, title: world.title, summary: world.summary };
}

/**
 * @param {unknown} raw
 * @returns {string[]}
 */
function findProblems(raw) {
  const problems = [];
  if (!isRecord(raw)) {
    return ['world must be an object'];
  }

  checkId(raw.id, 'id', problems);
  checkText(raw.title, 'title', LIMITS.title, problems);
  checkText(raw.summary, 'summary', LIMITS.summary, problems);

  checkList(raw.boards, 'boards', LIMITS.boards, problems, (item, path, errors) => {
    checkText(item.name, `${path}.name`, LIMITS.title, errors);
    checkText(item.description, `${path}.description`, LIMITS.text, errors);
  });

  checkList(raw.users, 'users', LIMITS.users, problems, (item, path, errors) => {
    checkText(item.handle, `${path}.handle`, LIMITS.handle, errors);
    checkText(item.persona, `${path}.persona`, LIMITS.text, errors);
  });

  if (!isRecord(raw.game)) {
    problems.push('game must be an object');
  } else {
    checkText(raw.game.title, 'game.title', LIMITS.title, problems);
    checkText(raw.game.description, 'game.description', LIMITS.text, problems);
  }

  if (!isRecord(raw.sysop)) {
    problems.push('sysop must be an object');
  } else {
    checkText(raw.sysop.name, 'sysop.name', LIMITS.title, problems);
    checkText(raw.sysop.greeting, 'sysop.greeting', LIMITS.text, problems);
  }

  return problems;
}

/**
 * @param {Record<string, any>} raw Already validated by findProblems.
 * @returns {World}
 */
function normalize(raw) {
  return {
    id: raw.id,
    title: raw.title.trim(),
    summary: raw.summary.trim(),
    boards: raw.boards.map((board) => ({
      id: board.id,
      name: board.name.trim(),
      description: board.description.trim(),
    })),
    users: raw.users.map((user) => ({
      id: user.id,
      handle: user.handle.trim(),
      persona: user.persona.trim(),
    })),
    game: {
      title: raw.game.title.trim(),
      description: raw.game.description.trim(),
    },
    sysop: {
      name: raw.sysop.name.trim(),
      greeting: raw.sysop.greeting.trim(),
    },
  };
}

/**
 * @param {unknown} value
 * @param {string} path
 * @param {string[]} problems
 */
function checkId(value, path, problems) {
  if (typeof value !== 'string' || value.length > LIMITS.id || !ID_PATTERN.test(value)) {
    problems.push(`${path} must be a lowercase slug of at most ${LIMITS.id} characters`);
  }
}

/**
 * @param {unknown} value
 * @param {string} path
 * @param {number} max
 * @param {string[]} problems
 */
function checkText(value, path, max, problems) {
  if (typeof value !== 'string' || value.trim().length === 0 || value.length > max) {
    problems.push(`${path} must be non-empty text of at most ${max} characters`);
  }
}

/**
 * Checks a list of records: size limits, object shape, a unique id per item,
 * and item-specific rules supplied by the caller.
 * @param {unknown} value
 * @param {string} path
 * @param {number} max
 * @param {string[]} problems
 * @param {(item: Record<string, any>, itemPath: string, errors: string[]) => void} checkItem
 */
function checkList(value, path, max, problems, checkItem) {
  if (!Array.isArray(value) || value.length < 1 || value.length > max) {
    problems.push(`${path} must contain 1 to ${max} items`);
    return;
  }

  const ids = new Set();
  value.forEach((item, index) => {
    const itemPath = `${path}[${index}]`;
    if (!isRecord(item)) {
      problems.push(`${itemPath} must be an object`);
      return;
    }
    checkId(item.id, `${itemPath}.id`, problems);
    if (ids.has(item.id)) {
      problems.push(`${itemPath}.id is a duplicate`);
    }
    ids.add(item.id);
    checkItem(item, itemPath, problems);
  });
}

/**
 * @param {unknown} value
 * @returns {value is Record<string, any>}
 */
function isRecord(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
