import { ApiError, getBbsFacets, listBbs } from '#lib/api/client.js';
import { PAGE_SIZE, parseDirectoryQuery } from '#lib/domain/bbs-format.js';

/**
 * Loads one page of the BBS directory. Filters live in the URL, so results can be linked and shared.
 * Errors are returned as plain objects so they can be serialized to the page.
 * @type {import('./$types').PageLoad}
 */
export async function load({ fetch, url }) {
	const query = parseDirectoryQuery(url.searchParams);
	try {
		const [results, facets] = await Promise.all([
			listBbs(fetch, { ...query, pageSize: PAGE_SIZE }),
			getBbsFacets(fetch)
		]);
		return { query, results, facets, error: null };
	} catch (err) {
		if (err instanceof ApiError) {
			return { query, results: null, facets: null, error: { code: err.code, status: err.status } };
		}
		throw err;
	}
}
