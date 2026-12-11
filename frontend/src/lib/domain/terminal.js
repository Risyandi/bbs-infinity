/**
 * Builds the plain-text lines for the BBS terminal preview.
 * Pure function: no framework or network imports.
 * @param {{
 *   title: string,
 *   boards: Array<{ name: string }>,
 *   game: { title: string },
 *   sysop: { name: string, greeting: string }
 * }} world
 * @returns {string[]}
 */
export function terminalLines(world) {
	const boardLines = world.boards.map((board, index) => `[${index + 1}] ${board.name}`);
	const gameLine = `[${world.boards.length + 1}] ${world.game.title} (door game)`;

	return [
		`BBS/∞  ${world.title}`,
		'',
		...boardLines,
		gameLine,
		'',
		`${world.sysop.name}: ${world.sysop.greeting}`,
		'',
		'> _'
	];
}
