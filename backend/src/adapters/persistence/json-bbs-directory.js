import { readFileSync } from 'node:fs';
import { parseBbsDirectory } from '../../domain/bbs.js';

/** Default location of the file written by `npm run import:bbs`. */
export const DEFAULT_DIRECTORY_FILE = new URL('../../data/bbs-directory.json', import.meta.url);

/**
 * Reads and validates the directory file. Runs once at startup, so a bad file
 * stops the server before it accepts traffic.
 * @param {string | URL} [file]
 * @returns {import('../../domain/bbs.js').BbsDirectory}
 */
export function loadBbsDirectoryFile(file = DEFAULT_DIRECTORY_FILE) {
  return parseBbsDirectory(JSON.parse(readFileSync(file, 'utf8')));
}

/**
 * @param {import('../../domain/bbs.js').BbsDirectory} directory Validated directory.
 * @returns {import('../../ports/bbs-directory.js').BbsDirectoryReader}
 */
export function createBbsDirectoryReader(directory) {
  const byId = new Map(directory.entries.map((entry) => [entry.id, entry]));
  return {
    list: async () => directory.entries,
    findById: async (id) => byId.get(id),
    source: () => directory.source,
  };
}
