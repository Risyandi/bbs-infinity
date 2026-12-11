import { countryOf, searchTextOf } from '../domain/bbs.js';
import { withStatus } from './bbs-status.js';

export const PAGE_SIZE_DEFAULT = 25;
export const PAGE_SIZE_MAX = 100;
export const QUERY_MAX_LENGTH = 100;

/**
 * @typedef {Object} BbsQuery
 * @property {string} [q] Matches name, location, software, or host. Case-insensitive.
 * @property {string} [software] Exact software name. Case-insensitive.
 * @property {string} [country] Exact country. Case-insensitive.
 * @property {boolean} [isNew] Only entries new in this edition.
 * @property {'online' | 'offline'} [status]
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
