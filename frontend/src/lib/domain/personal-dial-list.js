export const DIAL_LIST_SCHEMA_VERSION = 1;
export const MAX_DIAL_LIST_ENTRIES = 250;
export const MAX_BBS_ID_LENGTH = 80;
export const MAX_DISPLAY_NAME_LENGTH = 200;
const BBS_ID_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/**
 * @typedef {Object} DialListEntry
 * @property {string} bbsId
 * @property {string} displayName
 * @property {string | null} favoritedAt
 * @property {string | null} successfulConnectionAt
 *
 * @typedef {Object} DialListState
 * @property {1} version
 * @property {DialListEntry[]} entries
 */

/** @returns {DialListState} */
export function createEmptyDialList() {
	return { version: DIAL_LIST_SCHEMA_VERSION, entries: [] };
}

/**
 * Recovers the valid portion of persisted data. Unsupported versions and invalid
 * top-level values become an empty list.
 * @param {unknown} value
 * @returns {DialListState}
 */
export function parseDialList(value) {
	if (!isRecord(value) || value.version !== DIAL_LIST_SCHEMA_VERSION || !Array.isArray(value.entries)) {
		return createEmptyDialList();
	}

	/** @type {Map<string, DialListEntry>} */
	const entriesById = new Map();
	for (const candidate of value.entries) {
		const entry = parseEntry(candidate);
		if (!entry) continue;
		const current = entriesById.get(entry.bbsId);
		entriesById.set(entry.bbsId, current ? mergeEntries(current, entry) : entry);
	}

	return {
		version: DIAL_LIST_SCHEMA_VERSION,
		entries: limitEntries([...entriesById.values()])
	};
}

/**
 * @param {DialListState} state
 * @param {{ bbsId: string, displayName: string }} bbs
 * @param {string | Date} at
 * @returns {DialListState}
 */
export function favoriteBbs(state, bbs, at) {
	return updateEntry(state, bbs, { favoritedAt: requireTimestamp(at) });
}

/**
 * @param {DialListState} state
 * @param {string} bbsId
 * @returns {DialListState}
 */
export function unfavoriteBbs(state, bbsId) {
	const validState = parseDialList(state);
	const entries = validState.entries.flatMap((entry) => {
		if (entry.bbsId !== bbsId) return [entry];
		if (entry.successfulConnectionAt === null) return [];
		return [{ ...entry, favoritedAt: null }];
	});
	return { version: DIAL_LIST_SCHEMA_VERSION, entries };
}

/**
 * @param {DialListState} state
 * @param {{ bbsId: string, displayName: string }} bbs
 * @param {string | Date} at
 * @returns {DialListState}
 */
export function recordSuccessfulConnection(state, bbs, at) {
	return updateEntry(state, bbs, { successfulConnectionAt: requireTimestamp(at) });
}

/** @param {DialListState} state @returns {DialListState} */
export function clearRecentConnections(state) {
	const validState = parseDialList(state);
	return {
		version: DIAL_LIST_SCHEMA_VERSION,
		entries: validState.entries.flatMap((entry) =>
			entry.favoritedAt === null ? [] : [{ ...entry, successfulConnectionAt: null }]
		)
	};
}

/** @param {DialListState} state @returns {DialListEntry[]} */
export function favoriteEntries(state) {
	return parseDialList(state).entries
		.filter((entry) => entry.favoritedAt !== null)
		.toSorted((a, b) => (b.favoritedAt ?? '').localeCompare(a.favoritedAt ?? ''));
}

/** @param {DialListState} state @param {number} [limit] @returns {DialListEntry[]} */
export function recentEntries(state, limit = 20) {
	return parseDialList(state).entries
		.filter((entry) => entry.successfulConnectionAt !== null)
		.toSorted((a, b) => (b.successfulConnectionAt ?? '').localeCompare(a.successfulConnectionAt ?? ''))
		.slice(0, limit);
}

/**
 * @param {DialListState} state
 * @param {{ bbsId: string, displayName: string }} bbs
 * @param {Partial<Pick<DialListEntry, 'favoritedAt' | 'successfulConnectionAt'>>} change
 * @returns {DialListState}
 */
function updateEntry(state, bbs, change) {
	const identity = parseIdentity(bbs);
	if (!identity) throw new TypeError('A valid BBS id and display name are required.');

	const validState = parseDialList(state);
	const existing = validState.entries.find((entry) => entry.bbsId === identity.bbsId);
	const updated = {
		bbsId: identity.bbsId,
		displayName: identity.displayName,
		favoritedAt: existing?.favoritedAt ?? null,
		successfulConnectionAt: existing?.successfulConnectionAt ?? null,
		...change
	};
	const entries = validState.entries.filter((entry) => entry.bbsId !== identity.bbsId);
	entries.push(updated);
	return { version: DIAL_LIST_SCHEMA_VERSION, entries: limitEntries(entries) };
}

/** @param {unknown} value @returns {DialListEntry | null} */
function parseEntry(value) {
	if (!isRecord(value)) return null;
	const identity = parseIdentity(value);
	if (!identity) return null;
	const favoritedAt = parseTimestamp(value.favoritedAt);
	const successfulConnectionAt = parseTimestamp(value.successfulConnectionAt);
	if (favoritedAt === null && successfulConnectionAt === null) return null;
	return { ...identity, favoritedAt, successfulConnectionAt };
}

/** @param {unknown} value @returns {{ bbsId: string, displayName: string } | null} */
function parseIdentity(value) {
	if (!isRecord(value) || typeof value.bbsId !== 'string' || typeof value.displayName !== 'string') return null;
	const bbsId = value.bbsId.trim();
	const displayName = value.displayName.trim();
	if (
		bbsId.length === 0 ||
		bbsId.length > MAX_BBS_ID_LENGTH ||
		!BBS_ID_PATTERN.test(bbsId) ||
		displayName.length === 0 ||
		displayName.length > MAX_DISPLAY_NAME_LENGTH
	) {
		return null;
	}
	return { bbsId, displayName };
}

/** @param {unknown} value @returns {string | null} */
function parseTimestamp(value) {
	if (typeof value !== 'string' || value.length > 40) return null;
	const milliseconds = Date.parse(value);
	return Number.isFinite(milliseconds) ? new Date(milliseconds).toISOString() : null;
}

/** @param {string | Date} value @returns {string} */
function requireTimestamp(value) {
	const timestamp =
		value instanceof Date
			? Number.isFinite(value.getTime())
				? value.toISOString()
				: null
			: parseTimestamp(value);
	if (timestamp === null) throw new TypeError('A valid timestamp is required.');
	return timestamp;
}

/** @param {DialListEntry} first @param {DialListEntry} second @returns {DialListEntry} */
function mergeEntries(first, second) {
	return {
		bbsId: first.bbsId,
		displayName: second.displayName,
		favoritedAt: latestTimestamp(first.favoritedAt, second.favoritedAt),
		successfulConnectionAt: latestTimestamp(first.successfulConnectionAt, second.successfulConnectionAt)
	};
}

/** @param {string | null} first @param {string | null} second @returns {string | null} */
function latestTimestamp(first, second) {
	if (first === null) return second;
	if (second === null) return first;
	return first > second ? first : second;
}

/** @param {DialListEntry[]} entries @returns {DialListEntry[]} */
function limitEntries(entries) {
	return entries
		.toSorted((first, second) => activityTimestamp(second).localeCompare(activityTimestamp(first)))
		.slice(0, MAX_DIAL_LIST_ENTRIES);
}

/** @param {DialListEntry} entry @returns {string} */
function activityTimestamp(entry) {
	return latestTimestamp(entry.favoritedAt, entry.successfulConnectionAt) ?? '';
}

/** @param {unknown} value @returns {value is Record<string, any>} */
function isRecord(value) {
	return typeof value === 'object' && value !== null && !Array.isArray(value);
}
