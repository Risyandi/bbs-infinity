/**
 * Parser for the Telnet BBS Guide "full" text list (for example full_Nov_26.txt).
 * Pure: takes the file text, returns plain records. No file or network access.
 *
 * Record layout (one block between lines of dashes):
 *
 *      * NAME OF BBS                    <- "* " marks a new listing
 *      Last Updated: March 22, 2025
 *      Telnet: host[:port]
 *         SSH: [user@]host[:port] | :port
 *         WEB: ...
 *       Email: ...
 *    Location: City, Region, Country
 *     Dial-Up: ...
 *    Software: Name    Total Nodes: N    Login: hint
 *    free-text description...
 */

const SEPARATOR = /^-{70,}\s*$/;
const FOOTER_START = /^Added in the past \d+ days:/m;
const TOTAL = /TOTAL SYSTEMS LISTED\s*:\s*(\d+)/;
const EDITION = /TELNET BBS GUIDE\s+-\s+([A-Za-z]+)\s+(\d{4})/;
const LABEL = /^\s*(Last Updated|Telnet|SSH|WEB|Email|Location|Dial-Up):\s?(.*)$/;
const SOFTWARE = /^\s*Software:\s?(.*?)\s*Total Nodes:\s?(.*?)\s*Login:\s?(.*)$/;
const ADDRESS = /^([A-Za-z0-9._-]+)(?::(\d{1,5}))?$/;
const MONTHS = [
  'january', 'february', 'march', 'april', 'may', 'june',
  'july', 'august', 'september', 'october', 'november', 'december',
];
const ENTITIES = { nbsp: ' ', amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };
const DEFAULT_TELNET_PORT = 23;
const DEFAULT_SSH_PORT = 22;

/**
 * @typedef {{ host: string, port: number, user?: string }} Endpoint
 *
 * @typedef {Object} FullListRecord
 * @property {string} name Name as printed (uppercase in this list).
 * @property {boolean} isNew
 * @property {string | null} lastUpdated ISO date.
 * @property {Endpoint} telnet
 * @property {Endpoint | null} ssh
 * @property {string} web
 * @property {string} location
 * @property {string} software
 * @property {string} nodes
 * @property {string} login
 * @property {string} description
 *
 * @typedef {Object} FullListResult
 * @property {FullListRecord[]} records
 * @property {number | null} declaredTotal Total from the list footer.
 * @property {string | null} edition For example "2026-11".
 * @property {string[]} warnings
 */

/**
 * @param {string} text
 * @returns {FullListResult}
 */
export function parseFullList(text) {
  const normalized = text.replace(/\r\n?/g, '\n');
  const blocks = splitBlocks(normalized);
  /** @type {string[]} */
  const warnings = [];
  /** @type {FullListRecord[]} */
  const records = [];

  // The first block is the guide's header. It contains a "Telnet:" line for the
  // guide's own BBS, which is not a listing.
  for (const block of blocks.slice(1)) {
    const record = parseBlock(block.split(FOOTER_START)[0], warnings);
    if (record) records.push(record);
  }

  const total = normalized.match(TOTAL);
  return {
    records,
    declaredTotal: total ? Number(total[1]) : null,
    edition: parseEdition(normalized),
    warnings,
  };
}

/** @param {string} text */
function splitBlocks(text) {
  /** @type {string[][]} */
  const blocks = [[]];
  for (const line of text.split('\n')) {
    if (SEPARATOR.test(line)) blocks.push([]);
    else blocks[blocks.length - 1].push(line);
  }
  return blocks.map((lines) => lines.join('\n'));
}

/**
 * @param {string} block
 * @param {string[]} warnings
 * @returns {FullListRecord | null}
 */
function parseBlock(block, warnings) {
  const lines = block.split('\n');
  const nameIndex = lines.findIndex((line) => line.trim() !== '');
  const softwareIndex = lines.findIndex((line) => SOFTWARE.test(line));
  if (nameIndex < 0 || softwareIndex < 0) return null;

  /** @type {Record<string, string>} */
  const fields = {};
  for (const line of lines.slice(nameIndex + 1, softwareIndex)) {
    const match = line.match(LABEL);
    if (match) fields[match[1]] = match[2].trim();
  }
  if (fields.Telnet === undefined) return null;

  const rawName = lines[nameIndex].trim();
  const isNew = rawName.startsWith('* ');
  const name = isNew ? rawName.slice(2).trim() : rawName;

  const telnet = parseAddress(fields.Telnet, DEFAULT_TELNET_PORT);
  if (!telnet) {
    warnings.push(`${name}: skipped, telnet address "${fields.Telnet}" is not valid`);
    return null;
  }

  const [, software, nodes, login] = /** @type {RegExpMatchArray} */ (lines[softwareIndex].match(SOFTWARE));
  return {
    name,
    isNew,
    lastUpdated: parseDate(fields['Last Updated'] ?? ''),
    telnet,
    ssh: parseSsh(fields.SSH ?? '', telnet.host, name, warnings),
    web: fields.WEB ?? '',
    location: (fields.Location ?? '').replace(/,\s*,/g, ','),
    software: software.trim(),
    nodes: nodes.trim(),
    login: login.trim(),
    description: cleanDescription(lines.slice(softwareIndex + 1)),
  };
}

/**
 * @param {string} value
 * @param {number} defaultPort
 * @returns {Endpoint | null}
 */
export function parseAddress(value, defaultPort) {
  const match = value.trim().match(ADDRESS);
  if (!match) return null;
  const port = match[2] === undefined ? defaultPort : Number(match[2]);
  if (port < 1 || port > 65535) return null;
  return { host: match[1].toLowerCase().replace(/\.$/, ''), port };
}

/**
 * SSH values come as "host[:port]", ":port" (same host as telnet), or
 * "user[:password]@host[:port]". A password is never kept.
 * @param {string} value
 * @param {string} telnetHost
 * @param {string} name
 * @param {string[]} warnings
 * @returns {Endpoint | null}
 */
function parseSsh(value, telnetHost, name, warnings) {
  if (value === '') return null;
  const at = value.lastIndexOf('@');
  const user = at >= 0 ? value.slice(0, at).split(':')[0] : undefined;
  let address = at >= 0 ? value.slice(at + 1) : value;
  if (address.startsWith(':')) address = `${telnetHost}${address}`;

  const endpoint = parseAddress(address, DEFAULT_SSH_PORT);
  if (!endpoint) {
    warnings.push(`${name}: SSH value ignored, it is not a valid address`);
    return null;
  }
  return user ? { ...endpoint, user } : endpoint;
}

/**
 * @param {string} value For example "March 22, 2025".
 * @returns {string | null}
 */
export function parseDate(value) {
  const match = value.trim().match(/^([A-Za-z]+)\s+(\d{1,2}),\s*(\d{4})$/);
  if (!match) return null;
  const month = MONTHS.indexOf(match[1].toLowerCase()) + 1;
  const day = Number(match[2]);
  if (month === 0 || day < 1 || day > 31) return null;
  return `${match[3]}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

/** @param {string} text */
function parseEdition(text) {
  const match = text.match(EDITION);
  if (!match) return null;
  const month = MONTHS.indexOf(match[1].toLowerCase()) + 1;
  return month === 0 ? null : `${match[2]}-${String(month).padStart(2, '0')}`;
}

/**
 * Decodes the HTML entities the list contains, turns non-breaking spaces into
 * spaces, and removes runs of blank lines. The result is plain text.
 * @param {string[]} lines
 * @returns {string}
 */
export function cleanDescription(lines) {
  const text = lines
    .map((line) => decodeEntities(line).replace(/\u00a0/g, ' ').trimEnd())
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  return text;
}

/** @param {string} text */
function decodeEntities(text) {
  return text.replace(/&(#\d{1,6}|#x[0-9a-f]{1,6}|[a-z]+);/gi, (entity, body) => {
    const key = body.toLowerCase();
    if (key.startsWith('#x')) return codePointOrSelf(parseInt(key.slice(2), 16), entity);
    if (key.startsWith('#')) return codePointOrSelf(Number(key.slice(1)), entity);
    return ENTITIES[/** @type {keyof typeof ENTITIES} */ (key)] ?? entity;
  });
}

/** @param {number} code @param {string} fallback */
function codePointOrSelf(code, fallback) {
  return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : fallback;
}
