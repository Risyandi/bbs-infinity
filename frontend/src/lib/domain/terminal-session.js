/**
 * Terminal connection state and keyboard rules for the live telnet terminal.
 * Pure: no framework or network imports.
 */

/**
 * @typedef {'idle' | 'connecting' | 'connected' | 'closed'} Phase
 * @typedef {{ phase: Phase, closeCode: number | null }} SessionState
 * @typedef {{ type: 'connect' } | { type: 'connected' } | { type: 'closed', code: number }} SessionEvent
 */

/** @type {SessionState} */
export const initialSession = Object.freeze({ phase: 'idle', closeCode: null });

/**
 * @param {SessionState} state
 * @param {SessionEvent} event
 * @returns {SessionState}
 */
export function reduceSession(state, event) {
	switch (event.type) {
		case 'connect':
			return state.phase === 'connecting' || state.phase === 'connected'
				? state
				: { phase: 'connecting', closeCode: null };
		case 'connected':
			return state.phase === 'connecting' ? { phase: 'connected', closeCode: null } : state;
		case 'closed':
			return state.phase === 'idle' || state.phase === 'closed'
				? state
				: { phase: 'closed', closeCode: event.code };
		default:
			return state;
	}
}

/**
 * Close codes sent by the backend bridge (backend/src/adapters/ws/terminal-route.js),
 * plus the standard socket close codes a visitor can meet.
 */
const CLOSE_MESSAGES = Object.freeze({
	1000: 'Disconnected.',
	1001: 'The server is restarting. Try again in a moment.',
	1005: 'Disconnected.',
	1006: 'The connection to the BBS bridge was lost. Check your network and try again.',
	1009: 'Too much data was sent at once. Paste smaller pieces of text.',
	1011: 'The BBS bridge hit an unexpected error. Try again.',
	4001: 'You have too many sessions open. Close one and try again.',
	4002: 'Too many connection attempts. Wait a minute and try again.',
	4003: 'This page is not allowed to open terminal sessions.',
	4004: 'This BBS is not in the directory.',
	4005: 'This BBS points to a private network address, so the bridge will not connect to it.',
	4006: 'The BBS did not answer in time. It may be offline.',
	4007: 'The BBS could not be reached. It may be offline or its address may have changed.',
	4008: 'Disconnected after 15 minutes without typing.',
	4009: 'The session reached its time limit.',
	4010: 'The BBS closed the connection.',
	4011: 'The server is shutting down. Try again in a moment.',
	4012: 'All terminal sessions are in use. Try again soon.'
});

/**
 * @param {number | null} code
 * @returns {string}
 */
export function describeClose(code) {
	if (code === null) return '';
	return CLOSE_MESSAGES[/** @type {keyof typeof CLOSE_MESSAGES} */ (code)] ?? `Disconnected (code ${code}).`;
}

/**
 * @typedef {'ctrl-h' | 'delete'} BackspaceMode
 */

/**
 * Adjusts keyboard input from the terminal widget before it is sent.
 * The widget sends DEL (0x7F) for Backspace. Many BBSes expect Ctrl-H (0x08).
 * @param {string} data
 * @param {{ backspace: BackspaceMode }} options
 * @returns {string}
 */
export function translateInput(data, { backspace }) {
	return backspace === 'ctrl-h' ? data.replaceAll('\x7f', '\x08') : data;
}

const TERMINAL_KEY_INPUT = Object.freeze({
	escape: '\x1b',
	tab: '\t',
	enter: '\r',
	backspace: '\x7f',
	up: '\x1b[A',
	down: '\x1b[B',
	right: '\x1b[C',
	left: '\x1b[D'
});

/**
 * Returns the byte-oriented text sequence for a mobile terminal key.
 * @param {keyof typeof TERMINAL_KEY_INPUT} key
 * @returns {string}
 */
export function terminalKeyInput(key) {
	return TERMINAL_KEY_INPUT[key];
}
