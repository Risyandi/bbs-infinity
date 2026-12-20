import { toSearchParams } from './bbs-format.js';

/**
 * Builds deterministic discovery links from real directory facets.
 * @param {import('../api/client.js').BbsFacets} facets
 * @returns {Array<{ label: string, detail: string, href: string }>}
 */
export function directoryDiscoveryLinks(facets) {
	const links = [
		link('Online now', 'Systems that answered the latest reachability check', { status: 'online' }),
		link('New this edition', 'Listings marked new by the directory publisher', { isNew: true })
	];

	for (const facet of facets.software.slice(0, 3)) {
		if (facet.value.trim()) {
			links.push(link(facet.value, `${facet.count.toLocaleString('en-US')} listed systems`, { software: facet.value }));
		}
	}
	for (const facet of facets.countries.slice(0, 2)) {
		if (facet.value.trim()) {
			links.push(link(`Boards in ${facet.value}`, `${facet.count.toLocaleString('en-US')} listed systems`, { country: facet.value }));
		}
	}
	return links;
}

/** @param {string} label @param {string} detail @param {Record<string, string | boolean>} query */
function link(label, detail, query) {
	return { label, detail, href: `/?${toSearchParams(query)}` };
}
