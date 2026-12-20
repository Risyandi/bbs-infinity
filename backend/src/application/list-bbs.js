import { countryOf, searchTextOf } from '../domain/bbs.js';
import { withStatus } from './bbs-status.js';

export const PAGE_SIZE_DEFAULT = 25;
export const PAGE_SIZE_MAX = 100;
export const QUERY_MAX_LENGTH = 100;
export const BBS_STATUSES = /** @type {const} */ (['online', 'offline', 'unknown']);
export const BBS_SORTS = /** @type {const} */ (['directory', 'name', 'updated', 'status']);

/** @typedef {typeof BBS_STATUSES[number]} BbsStatusFilter */
/** @typedef {typeof BBS_SORTS[number]} BbsSort */

/**
 * @typedef {Object} BbsQuery
 * @property {string} [q] Matches name, location, software, or host. Case-insensitive.
 * @property {string} [software] Exact software name. Case-insensitive.
 * @property {string} [country] Exact country. Case-insensitive.
 * @property {boolean} [isNew] Only entries new in this edition.
 * @property {BbsStatusFilter} [status]
 * @property {BbsSort} [sort] Directory order by default.
 * @property {number} [page] 1-based.
 * @property {number} [pageSize]
 */

/**
 * Searches, filters, and pages the directory.
 * @param {{
 *   directory: import('../ports/bbs-directory.js').BbsDirectoryReader,
 *   statuses: import('../ports/status-store.js').StatusStore
 * }} deps
 */
export function createListBbs({ directory, statuses }) {
  /** @param {BbsQuery} [query] */
  return async function listBbs(query = {}) {
    const page = Math.max(1, Math.floor(query.page ?? 1));
    const pageSize = Math.min(PAGE_SIZE_MAX, Math.max(1, Math.floor(query.pageSize ?? PAGE_SIZE_DEFAULT)));
    const matches = (await directory.list())
      .map((entry) => withStatus(entry, statuses))
      .filter(createFilter(query));
    sortMatches(matches, query.sort ?? 'directory');

    const start = (page - 1) * pageSize;
    return { items: matches.slice(start, start + pageSize), total: matches.length, page, pageSize };
  };
}

/**
 * @param {BbsQuery} query
 * @returns {(entry: import('./bbs-status.js').BbsWithStatus) => boolean}
 */
function createFilter(query) {
  const text = (query.q ?? '').trim().toLowerCase();
  const software = (query.software ?? '').trim().toLowerCase();
  const country = (query.country ?? '').trim().toLowerCase();

  return (entry) =>
    (text === '' || searchTextOf(entry).includes(text)) &&
    (software === '' || entry.software.toLowerCase() === software) &&
    (country === '' || countryOf(entry).toLowerCase() === country) &&
    (!query.isNew || entry.isNew) &&
    (!query.status || entry.status.state === query.status);
}

const STATUS_ORDER = Object.freeze({ online: 0, unknown: 1, offline: 2 });

/**
 * Sorts in place. Modern JavaScript guarantees stable Array sorting, so equal
 * values retain their directory order.
 * @param {import('./bbs-status.js').BbsWithStatus[]} matches
 * @param {BbsSort} sort
 */
function sortMatches(matches, sort) {
  if (sort === 'name') {
    matches.sort((a, b) => compareText(a.name.toLowerCase(), b.name.toLowerCase()));
  } else if (sort === 'updated') {
    matches.sort((a, b) => compareText(b.lastUpdated ?? '', a.lastUpdated ?? ''));
  } else if (sort === 'status') {
    matches.sort((a, b) => STATUS_ORDER[a.status.state] - STATUS_ORDER[b.status.state]);
  }
}

/** @param {string} a @param {string} b */
function compareText(a, b) {
  if (a < b) return -1;
  if (a > b) return 1;
  return 0;
}
