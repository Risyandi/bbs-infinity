import { getContext, setContext } from 'svelte';
import { createLocalStoragePersonalDialListStore } from '../adapters/local-storage-personal-dial-list.js';
import {
	clearRecentConnections,
	createEmptyDialList,
	favoriteBbs,
	favoriteEntries,
	recentEntries,
	recordSuccessfulConnection,
	unfavoriteBbs
} from '../domain/personal-dial-list.js';

const CONTEXT_KEY = Symbol('personal-dial-list');

export function providePersonalDialList() {
	let state = $state(createEmptyDialList());
	let ready = $state(false);
	let persistent = $state(true);
	/** @type {import('../ports/personal-dial-list-store.js').PersonalDialListStore | null} */
	let store = null;

	/** @param {import('../domain/personal-dial-list.js').DialListState} next */
	function persist(next) {
		state = next;
		if (store && !store.save(state)) persistent = false;
	}

	const service = {
		get ready() { return ready; },
		get persistent() { return persistent; },
		get favorites() { return favoriteEntries(state); },
		get recent() { return recentEntries(state); },
		/** @param {string} id */
		isFavorite(id) { return state.entries.some((entry) => entry.bbsId === id && entry.favoritedAt !== null); },
		/** @param {{ id: string, name: string }} bbs */
		toggleFavorite(bbs) {
			persist(this.isFavorite(bbs.id)
				? unfavoriteBbs(state, bbs.id)
				: favoriteBbs(state, { bbsId: bbs.id, displayName: bbs.name }, new Date()));
		},
		/** @param {{ id: string, name: string }} bbs */
		recordConnection(bbs) {
			persist(recordSuccessfulConnection(state, { bbsId: bbs.id, displayName: bbs.name }, new Date()));
		},
		clearRecent() { persist(clearRecentConnections(state)); },
		/** @param {Storage} storage */
		initialize(storage) {
			store = createLocalStoragePersonalDialListStore(storage);
			state = store.load();
			persistent = store.save(state);
			ready = true;
		}
	};

	setContext(CONTEXT_KEY, service);
	return service;
}

export function usePersonalDialList() {
	return getContext(CONTEXT_KEY);
}
