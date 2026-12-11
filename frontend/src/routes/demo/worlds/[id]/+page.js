import { error } from '@sveltejs/kit';
import { ApiError, getWorld } from '#lib/api/client.js';
import { describeError } from '#lib/domain/messages.js';

/** @type {import('./$types').PageLoad} */
export async function load({ fetch, params }) {
	try {
		const world = await getWorld(fetch, params.id);
		return { world };
	} catch (err) {
		if (err instanceof ApiError) {
			const status = err.status >= 400 && err.status < 600 ? err.status : 503;
			error(status, describeError({ code: err.code }));
		}
		throw err;
	}
}
