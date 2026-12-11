/**
 * Joins the full list with the SyncTERM directory and builds the directory
 * file the backend loads. Pure: parsed data in, directory and warnings out.
 * The full list is the source of truth. SyncTERM supplies the original-case names.
 */

const SLUG_MAX = 80;

/**
 * @typedef {import('./parse-full-list.mjs').FullListRecord} FullListRecord
 * @typedef {import('./parse-syncterm.mjs').SynctermEntry} SynctermEntry
 */

/**
 * @param {{
 *   records: FullListRecord[],
 *   syncterm: SynctermEntry[],
 *   source: { files: string[], edition: string, publisher: string, url: string }
 * }} input
 * @returns {{ directory: { source: object, entries: object[] }, warnings: string[] }}
 */
export function buildDirectory({ records, syncterm, source }) {
  /** @type {string[]} */
  const warnings = [];
  const byAddress = groupBy(
    syncterm.filter((entry) => entry.connectionType.toLowerCase() === 'telnet'),
    (entry) => `${entry.host}:${entry.port}`,
  );
  const usedSlugs = new Set();

  const entries = records.map((record) => {
    const match = findSynctermMatch(record, byAddress.get(`${record.telnet.host}:${record.telnet.port}`) ?? []);
    if (!match) {
      warnings.push(`${record.name}: no SyncTERM match, kept the uppercase name`);
    }
    const name = match?.name ?? record.name;
    return {
      id: uniqueSlug(name, usedSlugs),
      name,
      isNew: record.isNew,
      lastUpdated: record.lastUpdated,
      location: record.location,
      software: record.software,
      nodes: record.nodes,
      login: record.login,
      web: record.web,
      description: record.description,
      telnet: record.telnet,
      ssh: record.ssh,
    };
  });

  return { directory: { source, entries }, warnings };
}

/**
 * Finds the SyncTERM entry whose name matches the full-list name, ignoring case and punctuation.
 * @param {FullListRecord} record
 * @param {SynctermEntry[]} candidates Entries with the same host and port.
 * @returns {SynctermEntry | undefined}
 */
function findSynctermMatch(record, candidates) {
  const key = nameKey(record.name);
  return candidates.find((candidate) => nameKey(candidate.name) === key);
}

/** @param {string} name */
function nameKey(name) {
  return name.normalize('NFKD').toLowerCase().replace(/[^a-z0-9]/g, '');
}

/**
 * @param {string} name
 * @param {Set<string>} used
 */
export function uniqueSlug(name, used) {
  const base =
    name
      .normalize('NFKD')
      .toLowerCase()
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, SLUG_MAX - 4)
      .replace(/-+$/, '') || 'bbs';
  let slug = base;
  for (let n = 2; used.has(slug); n += 1) slug = `${base}-${n}`;
  used.add(slug);
  return slug;
}

/**
 * @template T
 * @param {T[]} items
 * @param {(item: T) => string} keyOf
 * @returns {Map<string, T[]>}
 */
function groupBy(items, keyOf) {
  const map = new Map();
  for (const item of items) {
    const key = keyOf(item);
    map.set(key, [...(map.get(key) ?? []), item]);
  }
  return map;
}
