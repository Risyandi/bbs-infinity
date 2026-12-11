/**
 * Parser for a SyncTERM dialing directory (syncterm.lst). Pure: text in, entries out.
 * The file is INI-like: "[Name]" starts a section and "Key   =value" lines follow,
 * with padding before the "=". Lines before the first section hold defaults and are skipped.
 */

/**
 * @typedef {Object} SynctermEntry
 * @property {string} name Name in its original case.
 * @property {string} host
 * @property {number} port
 * @property {string} connectionType For example "Telnet" or "SSH".
 */

/**
 * @param {string} text
 * @returns {SynctermEntry[]}
 */
export function parseSyncterm(text) {
  /** @type {Array<{ name: string, values: Record<string, string> }>} */
  const sections = [];
  for (const rawLine of text.replace(/\r\n?/g, '\n').split('\n')) {
    const line = rawLine.trim();
    const header = line.match(/^\[(.+)\]$/);
    if (header) {
      sections.push({ name: header[1].trim(), values: {} });
      continue;
    }
    const eq = line.indexOf('=');
    const current = sections.at(-1);
    if (current && eq > 0) {
      current.values[line.slice(0, eq).trim().toLowerCase()] = line.slice(eq + 1).trim();
    }
  }

  return sections
    .filter((section) => section.values.address)
    .map((section) => ({
      name: section.name,
      host: section.values.address.toLowerCase(),
      port: Number(section.values.port ?? 23),
      connectionType: section.values.connectiontype ?? 'Telnet',
    }));
}
