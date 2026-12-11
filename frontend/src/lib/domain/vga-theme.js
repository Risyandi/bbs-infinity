/**
 * The 16-color CGA/VGA palette that ANSI BBS art was drawn for.
 * Pure data, in the shape the terminal widget expects.
 */
export const vgaTheme = Object.freeze({
	background: '#000000',
	foreground: '#aaaaaa',
	cursor: '#aaaaaa',
	cursorAccent: '#000000',
	selectionBackground: '#5555ff80',
	black: '#000000',
	red: '#aa0000',
	green: '#00aa00',
	yellow: '#aa5500',
	blue: '#0000aa',
	magenta: '#aa00aa',
	cyan: '#00aaaa',
	white: '#aaaaaa',
	brightBlack: '#555555',
	brightRed: '#ff5555',
	brightGreen: '#55ff55',
	brightYellow: '#ffff55',
	brightBlue: '#5555ff',
	brightMagenta: '#ff55ff',
	brightCyan: '#55ffff',
	brightWhite: '#ffffff'
});

/** Classic BBS screen size. */
export const SCREEN = Object.freeze({ cols: 80, rows: 25 });
