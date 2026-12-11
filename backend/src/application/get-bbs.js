import { withStatus } from './bbs-status.js';
import { BbsNotFoundError } from './errors.js';

/**
 * @param {{
 *   directory: import('../ports/bbs-directory.js').BbsDirectoryReader,
 *   statuses: import('../ports/status-store.js').StatusStore
 * }} deps
 * @returns {(id: string) => Promise<import('./bbs-status.js').BbsWithStatus>}
 */
export function createGetBbs({ directory, statuses }) {
  return async function getBbs(id) {
    const entry = await directory.findById(id);
    if (!entry) {
      throw new BbsNotFoundError(id);
    }
    return withStatus(entry, statuses);
  };
}
