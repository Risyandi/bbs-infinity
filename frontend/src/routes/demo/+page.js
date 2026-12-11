import { ApiError, getWorld, listWorlds } from '#lib/api/client.js';

/**
 * Loads the demo worlds and the first one for the hero preview.
 * Errors are returned as plain objects so they can be serialized to the page.
 */
export async function load({ fetch }) {
	try {
		const worlds = await listWorlds(fetch);
		const featured = worlds.length > 0 ? await getWorld(fetch, worlds[0].id) : null;
		return { worlds, featured, error: null };
	} catch (err) {
		if (err instanceof ApiError) {
			return { worlds: [], featured: null, error: { code: err.code, status: err.status } };
		}
		throw err;
	}
}
