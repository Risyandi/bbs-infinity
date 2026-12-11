/**
 * The only module that calls the backend. Pages pass in a fetch function, so
 * SvelteKit load functions can use their own fetch and the browser uses the global one.
 */

const API_BASE = '/api';

/** Error with the backend's stable error code, or NETWORK_ERROR when no response arrived. */
export class ApiError extends Error {
	/**
	 * @param {number} status HTTP status, or 0 when the request never completed.
	 * @param {string} code
	 * @param {string} message
	 */
	constructor(status, code, message) {
		super(message);
		this.name = 'ApiError';
		this.status = status;
		this.code = code;
	}
}

/**
 * @param {typeof fetch} fetchFn
 * @param {string} path
 * @param {RequestInit} [init]
 * @returns {Promise<unknown>}
 */
async function request(fetchFn, path, init) {
	let response;
	try {
		response = await fetchFn(`${API_BASE}${path}`, init);
	} catch {
		throw new ApiError(0, 'NETWORK_ERROR', 'Network request failed.');
	}

	const body = await response.json().catch(() => null);
	if (!response.ok) {
		const code = body?.error?.code ?? 'HTTP_ERROR';
		const message = body?.error?.message ?? response.statusText;
		throw new ApiError(response.status, code, message);
	}
	return body;
}

/**
 * @param {typeof fetch} fetchFn
 * @returns {Promise<Array<{ id: string, title: string, summary: string }>>}
 */
export function listWorlds(fetchFn) {
	return /** @type {Promise<any>} */ (request(fetchFn, '/worlds'));
}

/**
 * @param {typeof fetch} fetchFn
 * @param {string} id
 * @returns {Promise<any>}
 */
export function getWorld(fetchFn, id) {
	return request(fetchFn, `/worlds/${encodeURIComponent(id)}`);
}

/**
 * @param {typeof fetch} fetchFn
 * @param {string} intent
 * @returns {Promise<any>}
 */
export function createWorld(fetchFn, intent) {
	return request(fetchFn, '/worlds', {
		method: 'POST',
		headers: { 'content-type': 'application/json' },
		body: JSON.stringify({ intent })
	});
}

/**
 * @typedef {{ state: 'online' | 'offline' | 'unknown', checkedAt: string | null }} BbsStatus
 * @typedef {{
 *   id: string, name: string, isNew: boolean, lastUpdated: string | null, location: string,
 *   software: string, telnet: { host: string, port: number }, status: BbsStatus
 * }} BbsSummary
 * @typedef {BbsSummary & { nodes: string, login: string, web: string, description: string }} BbsDetail
 * @typedef {{ items: BbsSummary[], total: number, page: number, pageSize: number }} BbsPage
 * @typedef {{ value: string, count: number }} Facet
 * @typedef {{
 *   total: number, software: Facet[], countries: Facet[],
 *   source: { files: string[], edition: string, publisher: string, url: string }
 * }} BbsFacets
 */

/**
 * @param {typeof fetch} fetchFn
 * @param {Record<string, string | number | boolean | undefined>} query Empty and false values are left out.
 * @returns {Promise<BbsPage>}
 */
export function listBbs(fetchFn, query) {
	const params = new URLSearchParams();
	for (const [key, value] of Object.entries(query)) {
		if (value !== undefined && value !== '' && value !== false) params.set(key, String(value));
	}
	const search = params.size > 0 ? `?${params}` : '';
	return /** @type {Promise<any>} */ (request(fetchFn, `/bbs${search}`));
}

/**
 * @param {typeof fetch} fetchFn
 * @param {string} id
 * @returns {Promise<BbsDetail>}
 */
export function getBbs(fetchFn, id) {
	return /** @type {Promise<any>} */ (request(fetchFn, `/bbs/${encodeURIComponent(id)}`));
}

/**
 * @param {typeof fetch} fetchFn
 * @returns {Promise<BbsFacets>}
 */
export function getBbsFacets(fetchFn) {
	return /** @type {Promise<any>} */ (request(fetchFn, '/bbs/facets'));
}
