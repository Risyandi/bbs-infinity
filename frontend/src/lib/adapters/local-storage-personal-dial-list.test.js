import { describe, expect, it } from 'vitest';
import { favoriteBbs, createEmptyDialList } from '../domain/personal-dial-list.js';
import {
	PERSONAL_DIAL_LIST_STORAGE_KEY,
	createLocalStoragePersonalDialListStore
} from './local-storage-personal-dial-list.js';

function createFakeStorage() {
	/** @type {Map<string, string>} */
	const values = new Map();
	return {
		/** @param {string} key */
		getItem(key) {
			return values.get(key) ?? null;
		},
		/** @param {string} key @param {string} value */
		setItem(key, value) {
			values.set(key, value);
		},
		/** @param {string} key */
		removeItem(key) {
			values.delete(key);
		},
		values
	};
}

describe('localStorage personal dial-list adapter', () => {
	it('saves and loads the versioned domain state through injected storage', () => {
		const storage = createFakeStorage();
		const store = createLocalStoragePersonalDialListStore(storage);
		const state = favoriteBbs(
			createEmptyDialList(),
			{ bbsId: 'alpha-bbs', displayName: 'Alpha BBS' },
			'2026-12-14T10:00:00Z'
		);

		expect(store.save(state)).toBe(true);
		expect(store.load()).toEqual(state);
		expect(JSON.parse(storage.values.get(PERSONAL_DIAL_LIST_STORAGE_KEY) ?? '')).toEqual(state);
	});

	it('stores only allowlisted fields', () => {
		const storage = createFakeStorage();
		const store = createLocalStoragePersonalDialListStore(storage);
		const unsafeState = {
			version: 1,
			userId: 'account-1',
			entries: [
				{
					bbsId: 'alpha-bbs',
					displayName: 'Alpha BBS',
					favoritedAt: '2026-12-14T10:00:00Z',
					successfulConnectionAt: null,
					host: 'example.com',
					credentials: 'do-not-store'
				}
			]
		};

		expect(store.save(/** @type {any} */ (unsafeState))).toBe(true);
		expect(JSON.parse(storage.values.get(PERSONAL_DIAL_LIST_STORAGE_KEY) ?? '')).toEqual({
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

	it('returns an empty list for malformed JSON and unsupported schemas', () => {
		const storage = createFakeStorage();
		const store = createLocalStoragePersonalDialListStore(storage);
		storage.values.set(PERSONAL_DIAL_LIST_STORAGE_KEY, '{not json');
		expect(store.load()).toEqual(createEmptyDialList());

		storage.values.set(PERSONAL_DIAL_LIST_STORAGE_KEY, JSON.stringify({ version: 99, entries: [] }));
		expect(store.load()).toEqual(createEmptyDialList());
	});

	it('handles read, write, and removal exceptions without throwing', () => {
		const failure = new DOMException('Blocked', 'SecurityError');
		const storage = {
			getItem() {
				throw failure;
			},
			setItem() {
				throw failure;
			},
			removeItem() {
				throw failure;
			}
		};
		const store = createLocalStoragePersonalDialListStore(storage);

		expect(store.load()).toEqual(createEmptyDialList());
		expect(store.save(createEmptyDialList())).toBe(false);
		expect(store.clear()).toBe(false);
	});

	it('clears the configured key without affecting other storage entries', () => {
		const storage = createFakeStorage();
		storage.values.set(PERSONAL_DIAL_LIST_STORAGE_KEY, '{}');
		storage.values.set('other', 'keep');
		const store = createLocalStoragePersonalDialListStore(storage);

		expect(store.clear()).toBe(true);
		expect(storage.values.has(PERSONAL_DIAL_LIST_STORAGE_KEY)).toBe(false);
		expect(storage.values.get('other')).toBe('keep');
	});
});
