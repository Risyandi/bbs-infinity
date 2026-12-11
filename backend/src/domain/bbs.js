import { InvalidBbsDirectoryError } from './errors.js';

/**
 * A network address of a BBS service.
 * @typedef {Object} Endpoint
 * @property {string} host Hostname or IP address.
 * @property {number} port
 * @property {string} [user] Login name some SSH services require. Stored for the SSH phase.
 */

/**
 * One listed BBS. Text fields come from a public list, so they are data, never markup.
 * @typedef {Object} BbsEntry
 * @property {string} id URL-safe slug.
 * @property {string} name
 * @property {boolean} isNew New in this edition of the list.
 * @property {string | null} lastUpdated ISO date (YYYY-MM-DD).
 * @property {string} location
 * @property {string} software
 * @property {string} nodes Free text from the list, for example "10", "-", or "Unlim".
 * @property {string} login Hint for the login prompt, for example "NEW".
 * @property {string} web Website as written in the list. It may lack a scheme.
 * @property {string} description
 * @property {Endpoint} telnet
 * @property {Endpoint | null} ssh Not used yet. SSH support is the next phase.
 */

/**
 * @typedef {Object} BbsDirectorySource
 * @property {string[]} files Source file names.
 * @property {string} edition Edition of the list, for example "2026-11".
 * @property {string} publisher
 * @property {string} url
 */

/**
 * @typedef {Object} BbsDirectory
 * @property {BbsDirectorySource} source
 * @property {BbsEntry[]} entries
 */

export const BBS_LIMITS = Object.freeze({
  id: 80,
  name: 120,
  location: 120,
  software: 60,
  nodes: 16,
  login: 120,
  web: 300,
  description: 6000,
  host: 253,
});

export const BBS_ID_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const HOST_PATTERN = /^[A-Za-z0-9_-]+(?:\.[A-Za-z0-9_-]+)*$/;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const TEXT_FIELDS = /** @type {const} */ (['name', 'location', 'software', 'nodes', 'login', 'web', 'description']);

/**
 * Validates a directory loaded from storage and returns a frozen copy with only known fields.
 * @param {unknown} raw
 * @returns {BbsDirectory}
 * @throws {InvalidBbsDirectoryError}
 */
export function parseBbsDirectory(raw) {
  /** @type {string[]} */
  const problems = [];
  const data = /** @type {any} */ (raw);
  if (!isObject(data) || !isObject(data.source) || !Array.isArray(data.entries)) {
    throw new InvalidBbsDirectoryError(['directory must have "source" and "entries"']);
  }

  const seen = new Set();
  data.entries.forEach((/** @type {unknown} */ entry, /** @type {number} */ index) => {
    const entryProblems = findEntryProblems(entry);
    problems.push(...entryProblems.map((p) => `entries[${index}].${p}`));
    const id = /** @type {any} */ (entry)?.id;
    if (entryProblems.length === 0 && seen.has(id)) {
      problems.push(`entries[${index}].id is a duplicate`);
    }
    seen.add(id);
  });

  if (problems.length > 0) {
    throw new InvalidBbsDirectoryError(problems.slice(0, 20));
  }

  return Object.freeze({
    source: Object.freeze({
      files: Object.freeze([...data.source.files].map(String)),
      edition: String(data.source.edition),
      publisher: String(data.source.publisher),
      url: String(data.source.url),
    }),
    entries: Object.freeze(data.entries.map(normalizeEntry)),
  });
}

/**
 * Text used to match a search query. Lowercase, so callers lowercase the query once.
 * @param {BbsEntry} entry
 * @returns {string}
 */
export function searchTextOf(entry) {
  return `${entry.name}\n${entry.location}\n${entry.software}\n${entry.telnet.host}`.toLowerCase();
}

/**
 * Country is the last comma-separated part of the location, for example "USA".
 * @param {BbsEntry} entry
 * @returns {string}
 */
export function countryOf(entry) {
  const parts = entry.location.split(',').map((part) => part.trim()).filter(Boolean);
  return parts.at(-1) ?? '';
}

/**
 * @param {unknown} entry
 * @returns {string[]}
 */
function findEntryProblems(entry) {
  if (!isObject(entry)) return ['must be an object'];
  const e = /** @type {any} */ (entry);
  /** @type {string[]} */
  const problems = [];

  if (typeof e.id !== 'string' || e.id.length > BBS_LIMITS.id || !BBS_ID_PATTERN.test(e.id)) {
    problems.push('id must be a lowercase slug');
  }
  for (const field of TEXT_FIELDS) {
    if (typeof e[field] !== 'string' || e[field].length > BBS_LIMITS[field]) {
      problems.push(`${field} must be text of at most ${BBS_LIMITS[field]} characters`);
    }
  }
  if (typeof e.name === 'string' && e.name.trim() === '') problems.push('name must not be empty');
  if (typeof e.isNew !== 'boolean') problems.push('isNew must be true or false');
  if (e.lastUpdated !== null && !(typeof e.lastUpdated === 'string' && DATE_PATTERN.test(e.lastUpdated))) {
    problems.push('lastUpdated must be YYYY-MM-DD or null');
  }
  problems.push(...findEndpointProblems(e.telnet, 'telnet'));
  if (e.ssh !== null) problems.push(...findEndpointProblems(e.ssh, 'ssh'));
  return problems;
}

/**
 * @param {unknown} endpoint
 * @param {string} path
 * @returns {string[]}
 */
function findEndpointProblems(endpoint, path) {
  if (!isObject(endpoint)) return [`${path} must be an object`];
  const e = /** @type {any} */ (endpoint);
  /** @type {string[]} */
  const problems = [];
  if (typeof e.host !== 'string' || e.host.length > BBS_LIMITS.host || !HOST_PATTERN.test(e.host)) {
    problems.push(`${path}.host must be a hostname or IP address`);
  }
  if (!Number.isInteger(e.port) || e.port < 1 || e.port > 65535) {
    problems.push(`${path}.port must be from 1 to 65535`);
  }
  if (e.user !== undefined && (typeof e.user !== 'string' || e.user.length > 64)) {
    problems.push(`${path}.user must be text of at most 64 characters`);
  }
  return problems;
}

/**
 * @param {any} e
 * @returns {BbsEntry}
 */
function normalizeEntry(e) {
  return Object.freeze({
    id: e.id,
    name: e.name.trim(),
    isNew: e.isNew,
    lastUpdated: e.lastUpdated,
    location: e.location.trim(),
    software: e.software.trim(),
    nodes: e.nodes.trim(),
    login: e.login.trim(),
    web: e.web.trim(),
    description: e.description.trim(),
    telnet: normalizeEndpoint(e.telnet),
    ssh: e.ssh === null ? null : normalizeEndpoint(e.ssh),
  });
}

/**
 * @param {any} e
 * @returns {Endpoint}
 */
function normalizeEndpoint(e) {
  const endpoint = { host: e.host.toLowerCase(), port: e.port };
  return Object.freeze(e.user === undefined ? endpoint : { ...endpoint, user: e.user });
}

/**
 * @param {unknown} value
 * @returns {value is Record<string, unknown>}
 */
function isObject(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
