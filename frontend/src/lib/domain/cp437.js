/**
 * IBM code page 437, the character set of DOS-era BBSes.
 * Pure: no framework or network imports.
 *
 * Bytes 0x00-0x1F stay control characters, so ANSI escapes, CR, LF, and
 * backspace still work. Bytes 0x7F-0xFF map to their CP437 glyphs, such as
 * box drawing and shading.
 */

const HIGH_HALF =
	'⌂' +
	'ÇüéâäàåçêëèïîìÄÅ' +
	'ÉæÆôöòûùÿÖÜ¢£¥₧ƒ' +
	'áíóúñÑªº¿⌐¬½¼¡«»' +
	'░▒▓│┤╡╢╖╕╣║╗╝╜╛┐' +
	'└┴┬├─┼╞╟╚╔╩╦╠═╬╧' +
	'╨╤╥╙╘╒╓╫╪┘┌█▄▌▐▀' +
	'αßΓπΣσµτΦΘΩδ∞φε∩' +
	'≡±≥≤⌠⌡÷≈°∙·√ⁿ²■\u00a0';

/** Character for each byte value 0-255. */
const TABLE = Array.from({ length: 256 }, (_, byte) =>
	byte < 0x7f ? String.fromCharCode(byte) : HIGH_HALF[byte - 0x7f]
);

/** Byte for each CP437 glyph above 0x7E. */
const REVERSE = new Map(TABLE.slice(0x7f).map((char, offset) => [char, 0x7f + offset]));

const QUESTION_MARK = 0x3f;
const CHUNK = 8192;

/**
 * @param {Uint8Array} bytes
 * @returns {string}
 */
export function decodeCp437(bytes) {
	let out = '';
	for (let start = 0; start < bytes.length; start += CHUNK) {
		const end = Math.min(start + CHUNK, bytes.length);
		const chars = new Array(end - start);
		for (let i = start; i < end; i += 1) chars[i - start] = TABLE[bytes[i]];
		out += chars.join('');
	}
	return out;
}

/**
 * Encodes typed text. Characters with no CP437 form become "?".
 * @param {string} text
 * @returns {Uint8Array<ArrayBuffer>}
 */
export function encodeCp437(text) {
	const bytes = [];
	for (const char of text) {
		const code = char.codePointAt(0) ?? QUESTION_MARK;
		bytes.push(code < 0x7f ? code : (REVERSE.get(char) ?? QUESTION_MARK));
	}
	return Uint8Array.from(bytes);
}
