import { describe, expect, it } from 'vitest';
import { FONT_MAX_PX, FONT_MIN_PX, terminalFontSize } from './terminal-font.js';

describe('terminalFontSize', () => {
	it('clamps to the minimum when the container is too narrow', () => {
		expect(terminalFontSize(0, 80)).toBe(FONT_MIN_PX);
		expect(terminalFontSize(320, 80)).toBe(FONT_MIN_PX);
	});

	it('clamps to the maximum when the container is very wide', () => {
		expect(terminalFontSize(1400, 80)).toBe(FONT_MAX_PX);
		expect(terminalFontSize(5000, 80)).toBe(FONT_MAX_PX);
	});

	it('rounds down to a whole pixel size so the columns still fit', () => {
		// (1319 - 40) / 40 = 31.975, which floors to 31.
		expect(terminalFontSize(1319, 80)).toBe(31);
		// (1320 - 40) / 40 = 32 exactly.
		expect(terminalFontSize(1320, 80)).toBe(32);
	});

	it('returns the size where 80 columns fill the usable width', () => {
		// (1000 - 40) / 40 = 24.
		expect(terminalFontSize(1000, 80)).toBe(24);
	});

	it('uses the column count it is given', () => {
		// (840 - 40) / (40 * 0.5) = 40, clamped to 32.
		expect(terminalFontSize(840, 40)).toBe(FONT_MAX_PX);
		// (440 - 40) / (40 * 0.5) = 20.
		expect(terminalFontSize(440, 40)).toBe(20);
	});

	it('falls back to the minimum for a non-finite width', () => {
		expect(terminalFontSize(Number.NaN, 80)).toBe(FONT_MIN_PX);
		expect(terminalFontSize(Number.POSITIVE_INFINITY, 80)).toBe(FONT_MIN_PX);
	});
});
