import { describe, expect, it } from 'vitest';
import {
	DIAL_LIST_SCHEMA_VERSION,
	MAX_BBS_ID_LENGTH,
	MAX_DIAL_LIST_ENTRIES,
	MAX_DISPLAY_NAME_LENGTH,
	clearRecentConnections,
	createEmptyDialList,
	favoriteBbs,
	favoriteEntries,
	parseDialList,
	recentEntries,
	recordSuccessfulConnection,
	unfavoriteBbs
} from './personal-dial-list.js';

const bbs = { bbsId: 'alpha-bbs', displayName: 'Alpha BBS' };

describe('personal dial-list state', () => {
	it('tracks favorite and successful-connection timestamps without mutating prior state', () => {
		const empty = createEmptyDialList();
		const favorite = favoriteBbs(empty, bbs, '2026-12-14T10:00:00Z');
		const connected = recordSuccessfulConnection(favorite, bbs, new Date('2026-12-15T11:30:00Z'));

		expect(empty.entries).toEqual([]);
		expect(connected).toEqual({
			version: DIAL_LIST_SCHEMA_VERSION,
			entries: [
				{
					bbsId: 'alpha-bbs',
					displayName: 'Alpha BBS',
					favoritedAt: '2026-12-14T10:00:00.000Z',
					successfulConnectionAt: '2026-12-15T11:30:00.000Z'
				}
			]
		});
	});

	it('removes an unused unfavorite and retains connection history for a used BBS', () => {
		const onlyFavorite = favoriteBbs(createEmptyDialList(), bbs, '2026-12-14T10:00:00Z');
		expect(unfavoriteBbs(onlyFavorite, bbs.bbsId).entries).toEqual([]);

		const connected = recordSuccessfulConnection(onlyFavorite, bbs, '2026-12-15T10:00:00Z');
		expect(unfavoriteBbs(connected, bbs.bbsId).entries[0]).toMatchObject({
			favoritedAt: null,
			successfulConnectionAt: '2026-12-15T10:00:00.000Z'
		});
	});

	it('recovers valid entries and strips unknown or malformed data', () => {
		const parsed = parseDialList({
			version: 1,
			accountId: 'must-not-persist',
			entries: [
				{
					bbsId: ' alpha-bbs ',
					displayName: ' Alpha BBS ',
					favoritedAt: '2026-12-14T10:00:00Z',
					successfulConnectionAt: 'not-a-date',
					host: 'private.example',
					password: 'secret'
				},
				null,
				{ bbsId: '', displayName: 'Invalid', favoritedAt: '2026-12-14T10:00:00Z' },
				{ bbsId: 'unused', displayName: 'Unused', favoritedAt: null, successfulConnectionAt: null }
			]
		});

		expect(parsed).toEqual({
			version: 1,
			entries: [
				{
					bbsId: 'alpha-bbs',
					displayName: 'Alpha BBS',
					favoritedAt: '2026-12-14T10:00:00.000Z',
					successfulConnectionAt: null
				}
			]
		});
	});

	it('uses an empty list for unsupported schemas and malformed top-level values', () => {
		expect(parseDialList(null)).toEqual(createEmptyDialList());
		expect(parseDialList({ version: 2, entries: [] })).toEqual(createEmptyDialList());
		expect(parseDialList({ version: 1, entries: 'invalid' })).toEqual(createEmptyDialList());
	});

	it('merges duplicate records using their latest timestamps', () => {
		const parsed = parseDialList({
			version: 1,
			entries: [
				{ ...bbs, favoritedAt: '2026-12-10T10:00:00Z', successfulConnectionAt: null },
				{
					...bbs,
					displayName: 'Renamed Alpha',
					favoritedAt: '2026-12-12T10:00:00Z',
					successfulConnectionAt: '2026-12-11T10:00:00Z'
				}
			]
		});

		expect(parsed.entries).toEqual([
			{
				bbsId: 'alpha-bbs',
				displayName: 'Renamed Alpha',
				favoritedAt: '2026-12-12T10:00:00.000Z',
				successfulConnectionAt: '2026-12-11T10:00:00.000Z'
			}
		]);
	});

	it('keeps only the most recently active entries at the configured limit', () => {
		const entries = Array.from({ length: MAX_DIAL_LIST_ENTRIES + 2 }, (_, index) => ({
			bbsId: `bbs-${index}`,
			displayName: `BBS ${index}`,
			favoritedAt: new Date(Date.UTC(2026, 0, 1, 0, index)).toISOString(),
			successfulConnectionAt: null
		}));

		const parsed = parseDialList({ version: 1, entries });
		expect(parsed.entries).toHaveLength(MAX_DIAL_LIST_ENTRIES);
		expect(parsed.entries[0].bbsId).toBe(`bbs-${MAX_DIAL_LIST_ENTRIES + 1}`);
		expect(parsed.entries.at(-1)?.bbsId).toBe('bbs-2');
	});

	it('clears recent activity without deleting favorites and exposes ordered views', () => {
		let state = favoriteBbs(createEmptyDialList(), bbs, '2026-12-14T10:00:00Z');
		state = recordSuccessfulConnection(state, bbs, '2026-12-15T10:00:00Z');
		state = recordSuccessfulConnection(
			state,
			{ bbsId: 'beta-bbs', displayName: 'Beta BBS' },
			'2026-12-16T10:00:00Z'
		);

		expect(favoriteEntries(state).map((entry) => entry.bbsId)).toEqual(['alpha-bbs']);
		expect(recentEntries(state).map((entry) => entry.bbsId)).toEqual(['beta-bbs', 'alpha-bbs']);
		expect(clearRecentConnections(state).entries).toEqual([
			{
				bbsId: 'alpha-bbs', displayName: 'Alpha BBS',
				favoritedAt: '2026-12-14T10:00:00.000Z', successfulConnectionAt: null
			}
		]);
	});

	it('rejects invalid identities and timestamps at mutation boundaries', () => {
		expect(() => favoriteBbs(createEmptyDialList(), { bbsId: '', displayName: 'Alpha' }, new Date())).toThrow(
			TypeError
		);
		expect(() => favoriteBbs(createEmptyDialList(), { bbsId: 'bad/id', displayName: 'Alpha' }, new Date())).toThrow(
			TypeError
		);
		expect(() =>
			favoriteBbs(
				createEmptyDialList(),
				{ bbsId: 'x'.repeat(MAX_BBS_ID_LENGTH + 1), displayName: 'Alpha' },
				new Date()
			)
		).toThrow(TypeError);
		expect(() =>
			favoriteBbs(
				createEmptyDialList(),
				{ bbsId: 'alpha', displayName: 'x'.repeat(MAX_DISPLAY_NAME_LENGTH + 1) },
				new Date()
			)
		).toThrow(TypeError);
		expect(() => recordSuccessfulConnection(createEmptyDialList(), bbs, 'invalid')).toThrow(TypeError);
		expect(() => recordSuccessfulConnection(createEmptyDialList(), bbs, new Date('invalid'))).toThrow(TypeError);
	});
});
