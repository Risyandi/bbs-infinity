import { redirect } from '@sveltejs/kit';

/**
 * Demo worlds moved under /demo. Old links keep working through a permanent redirect.
 * @type {import('./$types').PageLoad}
 */
export function load({ params }) {
	redirect(308, `/demo/worlds/${encodeURIComponent(params.id)}`);
}
