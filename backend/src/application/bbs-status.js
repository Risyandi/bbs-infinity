/**
 * @typedef {Object} StatusView
 * @property {'online' | 'offline' | 'unknown'} state
 * @property {string | null} checkedAt
 *
 * @typedef {import('../domain/bbs.js').BbsEntry & { status: StatusView }} BbsWithStatus
 */

const UNKNOWN = Object.freeze({ state: /** @type {const} */ ('unknown'), checkedAt: null });

/**
 * Adds the last known reachability to an entry. Entries never checked are "unknown".
 * @param {import('../domain/bbs.js').BbsEntry} entry
 * @param {import('../ports/status-store.js').StatusStore} statuses
 * @returns {BbsWithStatus}
 */
export function withStatus(entry, statuses) {
  return { ...entry, status: statuses.get(entry.id) ?? UNKNOWN };
}
