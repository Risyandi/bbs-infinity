import { describe, expect, it } from 'vitest';
import {
	describeStatus,
	formatAddress,
	formatListDate,
	pageCount,
	parseDirectoryQuery,
	toSearchParams,
	webLink
} from './bbs-format.js';

describe('directory query', () => {
	it('round-trips filters through the URL', () => {
		const query = { q: 'mystic', software: 'Mystic', country: 'USA', isNew: true, status: 'online', page: 3 };
		const params = toSearchParams(/** @type {any} */ (query));
		expect(params.toString()).toBe('q=mystic&software=Mystic&country=USA&isNew=true&status=online&page=3');
		expect(parseDirectoryQuery(params)).toEqual(query);
	});

	it('leaves defaults out of the URL', () => {
		expect(toSearchParams({ q: '  ', isNew: false, page: 1, status: '' }).toString()).toBe('');
	});

	it('ignores invalid values', () => {
		const query = parseDirectoryQuery(new URLSearchParams('page=-2&status=maybe&isNew=yes&q=' + 'x'.repeat(200)));
		expect(query).toMatchObject({ page: 1, status: '', isNew: false });
		expect(query.q).toHaveLength(100);
	});
});

describe('webLink', () => {
	it('adds https to bare hosts and keeps http(s) links', () => {
		expect(webLink('13leader.net')).toBe('https://13leader.net/');
		expect(webLink('x-bit.org/info/ftelnet/32bit_bbs.html')).toBe('https://x-bit.org/info/ftelnet/32bit_bbs.html');
		expect(webLink('20forbeers.com:1339')).toBe('https://20forbeers.com:1339/');
		expect(webLink('http://example.com/')).toBe('http://example.com/');
	});

	it('rejects empty, unsafe, and non-web values', () => {
		expect(webLink('')).toBeNull();
		expect(webLink('javascript:alert(1)')).toBeNull();
		expect(webLink('ftp://files.example.com')).toBeNull();
		expect(webLink('see our site')).toBeNull();
		expect(webLink('localhost')).toBeNull();
	});
});

describe('formatting', () => {
	it('formats addresses, dates, and page counts', () => {
		expect(formatAddress({ host: 'bbs.example.com', port: 23 })).toBe('bbs.example.com');
		expect(formatAddress({ host: 'bbs.example.com', port: 2323 })).toBe('bbs.example.com:2323');
		expect(formatListDate('2025-03-22')).toBe('Mar 22, 2025');
		expect(formatListDate(null)).toBe('Unknown');
		expect(pageCount(0, 25)).toBe(1);
		expect(pageCount(1074, 25)).toBe(43);
	});

	it('describes status with its age', () => {
		const now = new Date('2026-11-05T10:30:00Z');
		expect(describeStatus({ state: 'unknown', checkedAt: null }, now)).toBe('Not checked yet');
		expect(describeStatus({ state: 'online', checkedAt: '2026-11-05T10:18:00Z' }, now)).toBe(
			'Online, checked 12 min ago'
		);
		expect(describeStatus({ state: 'offline', checkedAt: '2026-11-05T08:30:00Z' }, now)).toBe(
			'Offline, checked 2 h ago'
		);
		expect(describeStatus({ state: 'online', checkedAt: '2026-11-05T10:30:00Z' }, now)).toBe(
			'Online, checked just now'
		);
	});
});
