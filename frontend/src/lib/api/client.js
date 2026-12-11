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
