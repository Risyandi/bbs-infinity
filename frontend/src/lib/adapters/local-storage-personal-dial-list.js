import { createEmptyDialList, parseDialList } from '../domain/personal-dial-list.js';

export const PERSONAL_DIAL_LIST_STORAGE_KEY = 'bbs-infinity.personal-dial-list';

/**
 * @typedef {Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>} KeyValueStorage
 */

/**
 * Creates the browser persistence adapter. Storage is injected so the boundary
 * remains testable and does not access window during server rendering.
 * @param {KeyValueStorage} storage
 * @param {string} [key]
 * @returns {import('../ports/personal-dial-list-store.js').PersonalDialListStore}
 */
export function createLocalStoragePersonalDialListStore(
	storage,
	key = PERSONAL_DIAL_LIST_STORAGE_KEY
) {
	return {
		load() {
			try {
				const stored = storage.getItem(key);
				return stored === null ? createEmptyDialList() : parseDialList(JSON.parse(stored));
			} catch {
				return createEmptyDialList();
			}
		},
		save(state) {
			try {
				storage.setItem(key, JSON.stringify(parseDialList(state)));
				return true;
			} catch {
				return false;
			}
		},
		clear() {
			try {
				storage.removeItem(key);
				return true;
			} catch {
				return false;
			}
		}
	};
}
