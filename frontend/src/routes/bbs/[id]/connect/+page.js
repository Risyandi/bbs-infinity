import { error } from '@sveltejs/kit';
import { ApiError, getBbs } from '#lib/api/client.js';
import { describeError } from '#lib/domain/messages.js';

// The terminal needs the browser (canvas, WebSocket), so this page renders on the client only.
export const ssr = false;

/** @type {import('./$types').PageLoad} */
export async function load({ fetch, params }) {
	try {
		return { bbs: await getBbs(fetch, params.id) };
	} catch (err) {
		if (err instanceof ApiError) {
			const status = err.status >= 400 && err.status < 600 ? err.status : 503;
			error(status, describeError({ code: err.code }));
		}
		throw err;
	}
}
