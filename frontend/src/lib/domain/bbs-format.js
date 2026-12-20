/**
 * Formatting and URL-state rules for the BBS directory.
 * Pure: no framework or network imports.
 */

export const PAGE_SIZE = 25;
const QUERY_MAX = 100;

/**
 * @typedef {Object} DirectoryQuery
 * @property {string} q
 * @property {string} software
 * @property {string} country
 * @property {boolean} isNew
 * @property {'' | 'online' | 'offline' | 'unknown'} status
 * @property {'directory' | 'name' | 'updated' | 'status'} sort
 * @property {number} page
 */

/**
 * Reads directory filters from the page URL. Unknown or invalid values fall back to defaults.
 * @param {URLSearchParams} params
 * @returns {DirectoryQuery}
 */
export function parseDirectoryQuery(params) {
	const page = Number(params.get('page'));
	const status = params.get('status');
	const sort = params.get('sort');
	return {
		q: (params.get('q') ?? '').slice(0, QUERY_MAX),
		software: params.get('software') ?? '',
		country: params.get('country') ?? '',
		isNew: params.get('isNew') === 'true',
		status: status === 'online' || status === 'offline' || status === 'unknown' ? status : '',
		sort: sort === 'name' || sort === 'updated' || sort === 'status' ? sort : 'directory',
		page: Number.isInteger(page) && page >= 1 ? page : 1
	};
}

/**
 * Writes directory filters back to URL parameters, leaving out defaults so URLs stay short.
 * @param {Partial<DirectoryQuery>} query
 * @returns {URLSearchParams}
 */
export function toSearchParams(query) {
	const params = new URLSearchParams();
	if (query.q?.trim()) params.set('q', query.q.trim());
	if (query.software) params.set('software', query.software);
	if (query.country) params.set('country', query.country);
	if (query.isNew) params.set('isNew', 'true');
	if (query.status) params.set('status', query.status);
	if (query.sort && query.sort !== 'directory') params.set('sort', query.sort);
	if (query.page && query.page > 1) params.set('page', String(query.page));
	return params;
}

/**
 * Turns the list's website text into a safe link, or null. Values often lack a
 * scheme ("example.com/bbs"). Only http and https links are allowed.
 * @param {string} web
 * @returns {string | null}
 */
export function webLink(web) {
	const text = web.trim();
	if (text === '' || /\s/.test(text)) return null;
	const withScheme = /^[a-z][a-z0-9+.-]*:/i.test(text) ? text : `https://${text}`;
	try {
		const url = new URL(withScheme);
		return (url.protocol === 'https:' || url.protocol === 'http:') && url.hostname.includes('.') ? url.href : null;
	} catch {
		return null;
	}
}

/**
 * @param {{ host: string, port: number }} telnet
 * @returns {string} For example "bbs.example.com:2323", or the host alone for port 23.
 */
export function formatAddress(telnet) {
	return telnet.port === 23 ? telnet.host : `${telnet.host}:${telnet.port}`;
}

/**
 * @param {string | null} isoDate YYYY-MM-DD
 * @returns {string} For example "Mar 22, 2025".
 */
export function formatListDate(isoDate) {
	if (!isoDate) return 'Unknown';
	const [year, month, day] = isoDate.split('-').map(Number);
	const date = new Date(Date.UTC(year, month - 1, day));
	return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' });
}

/**
 * @param {{ state: string, checkedAt: string | null }} status
 * @param {Date} now
 * @returns {string} For example "Online, checked 12 min ago".
 */
export function describeStatus(status, now) {
	if (status.state === 'unknown' || !status.checkedAt) return 'Not checked yet';
	const label = status.state === 'online' ? 'Online' : 'Offline';
	const minutes = Math.max(0, Math.round((now.getTime() - Date.parse(status.checkedAt)) / 60_000));
	if (minutes < 1) return `${label}, checked just now`;
	if (minutes < 60) return `${label}, checked ${minutes} min ago`;
	return `${label}, checked ${Math.round(minutes / 60)} h ago`;
}

/**
 * @param {number} total
 * @param {number} pageSize
 * @returns {number} At least 1.
 */
export function pageCount(total, pageSize) {
	return Math.max(1, Math.ceil(total / pageSize));
}

/**
 * Builds a compact page-number window around the current page.
 * @param {number} current
 * @param {number} total
 * @param {number} [radius]
 * @returns {number[]}
 */
export function paginationWindow(current, total, radius = 2) {
	const safeTotal = Math.max(1, Math.floor(total));
	const safeCurrent = Math.min(safeTotal, Math.max(1, Math.floor(current)));
	const start = Math.max(1, safeCurrent - radius);
	const end = Math.min(safeTotal, safeCurrent + radius);
	return Array.from({ length: end - start + 1 }, (_, index) => start + index);
}
