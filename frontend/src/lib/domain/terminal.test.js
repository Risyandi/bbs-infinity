import { describe, expect, it } from 'vitest';
import { decodeCp437, encodeCp437 } from './cp437.js';
import { describeClose, initialSession, reduceSession, terminalKeyInput, translateInput } from './terminal-session.js';
import { terminalLines } from './terminal.js';
import { describeError } from './messages.js';

describe('decodeCp437', () => {
	it('maps box drawing, shading, and accented bytes to their glyphs', () => {
		expect(decodeCp437(Uint8Array.from([0xc9, 0xcd, 0xbb, 0xb0, 0xb1, 0xb2, 0xdb, 0x80, 0xe1, 0xff]))).toBe(
			'╔═╗░▒▓█Çß\u00a0'
		);
	});

	it('keeps control bytes, so ANSI escapes still work', () => {
		const ansi = Uint8Array.from([0x1b, 0x5b, 0x33, 0x31, 0x6d, 0x41, 0x0d, 0x0a, 0x08, 0x07]);
		expect(decodeCp437(ansi)).toBe('\x1b[31mA\r\n\b\x07');
	});

	it('maps DEL to the house glyph', () => {
		expect(decodeCp437(Uint8Array.from([0x7f]))).toBe('⌂');
	});

	it('decodes large buffers', () => {
		expect(decodeCp437(new Uint8Array(20_000).fill(0xdb))).toHaveLength(20_000);
	});
});

describe('encodeCp437', () => {
	it('round-trips every byte from 0x7F up', () => {
		const bytes = Uint8Array.from({ length: 129 }, (_, i) => 0x7f + i);
		expect([...encodeCp437(decodeCp437(bytes))]).toEqual([...bytes]);
	});

	it('passes ASCII through and replaces unknown characters with ?', () => {
		expect([...encodeCp437('Hi\r')]).toEqual([0x48, 0x69, 0x0d]);
		expect([...encodeCp437('€😀')]).toEqual([0x3f, 0x3f]);
	});
});

describe('reduceSession', () => {
	it('moves idle → connecting → connected → closed', () => {
		let state = reduceSession(initialSession, { type: 'connect' });
		expect(state.phase).toBe('connecting');
		state = reduceSession(state, { type: 'connected' });
		expect(state.phase).toBe('connected');
		state = reduceSession(state, { type: 'closed', code: 4010 });
		expect(state).toEqual({ phase: 'closed', closeCode: 4010 });
	});

	it('ignores events that do not fit the current phase', () => {
		expect(reduceSession(initialSession, { type: 'connected' })).toBe(initialSession);
		expect(reduceSession(initialSession, { type: 'closed', code: 1000 })).toBe(initialSession);
		const connected = { phase: /** @type {const} */ ('connected'), closeCode: null };
		expect(reduceSession(connected, { type: 'connect' })).toBe(connected);
	});

	it('can reconnect after closing', () => {
		const closed = { phase: /** @type {const} */ ('closed'), closeCode: 4008 };
		expect(reduceSession(closed, { type: 'connect' })).toEqual({ phase: 'connecting', closeCode: null });
	});
});

describe('describeClose', () => {
	it('explains bridge close codes', () => {
		expect(describeClose(4006)).toMatch(/did not answer/);
		expect(describeClose(4001)).toMatch(/too many sessions/);
		expect(describeClose(1006)).toMatch(/lost/);
		expect(describeClose(4999)).toBe('Disconnected (code 4999).');
		expect(describeClose(null)).toBe('');
	});
});

describe('translateInput', () => {
	it('translates mobile terminal keys into ANSI input', () => {
		expect(terminalKeyInput('escape')).toBe('\x1b');
		expect(terminalKeyInput('tab')).toBe('\t');
		expect(terminalKeyInput('enter')).toBe('\r');
		expect(terminalKeyInput('backspace')).toBe('\x7f');
		expect(terminalKeyInput('up')).toBe('\x1b[A');
		expect(terminalKeyInput('down')).toBe('\x1b[B');
		expect(terminalKeyInput('left')).toBe('\x1b[D');
		expect(terminalKeyInput('right')).toBe('\x1b[C');
	});

	it('sends Ctrl-H for Backspace unless DEL is chosen', () => {
		expect(translateInput('a\x7fb', { backspace: 'ctrl-h' })).toBe('a\x08b');
		expect(translateInput('a\x7fb', { backspace: 'delete' })).toBe('a\x7fb');
		expect(translateInput('\x1b[A', { backspace: 'ctrl-h' })).toBe('\x1b[A');
	});
});

describe('existing demo helpers', () => {
	it('terminalLines lists boards, the door game, and the sysop greeting', () => {
		const lines = terminalLines({
			title: 'Kyoto',
			boards: [{ name: 'Ramen' }],
			game: { title: 'Temple Run' },
			sysop: { name: 'Hiro', greeting: 'Welcome' }
		});
		expect(lines).toContain('[1] Ramen');
		expect(lines).toContain('[2] Temple Run (door game)');
		expect(lines.at(-1)).toBe('> _');
	});

	it('describeError covers directory codes and has a default', () => {
		expect(describeError({ code: 'BBS_NOT_FOUND' })).toMatch(/not in the directory/);
		expect(describeError({ code: 'SOMETHING_ELSE' })).toBe('Something went wrong. Try again.');
	});
});
