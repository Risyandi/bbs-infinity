import { describe, expect, it } from 'vitest';
import { directoryDiscoveryLinks } from './directory-discovery.js';

describe('directoryDiscoveryLinks', () => {
	it('builds real, shareable routes from ordered facets', () => {
		const links = directoryDiscoveryLinks({
			total: 3,
			software: [{ value: 'Mystic', count: 2 }, { value: 'Synchronet', count: 1 }],
			countries: [{ value: 'USA', count: 2 }],
			source: { files: [], edition: '2026-11', publisher: 'Guide', url: 'https://example.com' }
		});
		expect(links).toEqual([
			{ label: 'Online now', detail: 'Systems that answered the latest reachability check', href: '/?status=online' },
			{ label: 'New this edition', detail: 'Listings marked new by the directory publisher', href: '/?isNew=true' },
			{ label: 'Mystic', detail: '2 listed systems', href: '/?software=Mystic' },
			{ label: 'Synchronet', detail: '1 listed systems', href: '/?software=Synchronet' },
			{ label: 'Boards in USA', detail: '2 listed systems', href: '/?country=USA' }
		]);
	});

	it('skips blank facet labels without inventing routes', () => {
		const links = directoryDiscoveryLinks({
			total: 0,
			software: [{ value: '', count: 1 }],
			countries: [],
			source: { files: [], edition: '', publisher: '', url: '' }
		});
		expect(links).toHaveLength(2);
	});
});
