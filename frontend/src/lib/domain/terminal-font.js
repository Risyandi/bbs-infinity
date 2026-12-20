/**
 * Font sizing for the live terminal. Pure rules, no DOM access.
 * The IBM VGA font draws each cell about half as wide as its font size.
 */

export const CELL_WIDTH_RATIO = 0.5;
export const FONT_MIN_PX = 8;
export const FONT_MAX_PX = 32;
/** Horizontal space the terminal frame reserves around the screen, in CSS px. */
export const FRAME_PADDING_PX = 40;

/**
 * Returns the largest whole font size, clamped to the supported range, that fits
 * `cols` terminal cells into `containerWidth` CSS px.
 *
 * @param {number} containerWidth Width of the element that holds the terminal, in CSS px.
 * @param {number} cols Number of terminal columns to fit.
 * @returns {number} Font size in CSS px, from FONT_MIN_PX to FONT_MAX_PX.
 */
export function terminalFontSize(containerWidth, cols) {
	if (!Number.isFinite(containerWidth)) return FONT_MIN_PX;
	const usable = containerWidth - FRAME_PADDING_PX;
	const fit = Math.floor(usable / (cols * CELL_WIDTH_RATIO));
	return Math.min(FONT_MAX_PX, Math.max(FONT_MIN_PX, fit));
}
