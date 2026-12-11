import { countryOf } from '../domain/bbs.js';

/**
 * Lists filter choices with counts, and where the data came from.
 * The directory does not change while the server runs, so the result is computed once.
 * @param {{ directory: import('../ports/bbs-directory.js').BbsDirectoryReader }} deps
 */
export function createGetBbsFacets({ directory }) {
  /** @type {Promise<object> | undefined} */
  let cached;

  return function getBbsFacets() {
    cached ??= directory.list().then((entries) => ({
      total: entries.length,
      source: directory.source(),
      software: countValues(entries.map((entry) => entry.software)),
      countries: countValues(entries.map(countryOf)),
    }));
    return cached;
  };
}

/**
 * @param {string[]} values
 * @returns {Array<{ value: string, count: number }>} Most common first, then by name.
 */
function countValues(values) {
  /** @type {Map<string, { value: string, count: number }>} */
  const counts = new Map();
  for (const value of values) {
    if (value === '') continue;
    const key = value.toLowerCase();
    const current = counts.get(key) ?? { value, count: 0 };
    current.count += 1;
    counts.set(key, current);
  }
  return [...counts.values()].sort((a, b) => b.count - a.count || a.value.localeCompare(b.value));
}
