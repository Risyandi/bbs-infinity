/**
 * Telnet protocol codec (RFC 854 and option RFCs). Pure: bytes in, bytes out.
 *
 * - decode() strips telnet commands from server output and returns the reply
 *   bytes the client must send back.
 * - encode() frames keyboard input: 0xFF is doubled and CR becomes CR NUL
 *   unless binary mode is on.
 *
 * Negotiation policy, kept small on purpose:
 * - The server may enable BINARY, ECHO, and SGA (we answer DO).
 * - We enable BINARY, SGA, TTYPE, and NAWS when asked (we answer WILL).
 * - Everything else is refused once. State is tracked per option, so a
 *   repeated request gets no reply and negotiation cannot loop.
 */

export const IAC = 255;
const DONT = 254;
const DO = 253;
const WONT = 252;
const WILL = 251;
const SB = 250;
const SE = 240;
const CR = 13;
const NUL = 0;

export const OPTION = Object.freeze({ BINARY: 0, ECHO: 1, SGA: 3, TTYPE: 24, NAWS: 31 });
const TTYPE_IS = 0;
const TTYPE_SEND = 1;
const SERVER_MAY_ENABLE = new Set([OPTION.BINARY, OPTION.ECHO, OPTION.SGA]);
const CLIENT_WILL_ENABLE = new Set([OPTION.BINARY, OPTION.SGA, OPTION.TTYPE, OPTION.NAWS]);
const SUBNEGOTIATION_MAX = 64;
const EMPTY = new Uint8Array(0);

/**
 * @param {{ termType?: string, cols?: number, rows?: number }} [options]
 */
export function createTelnetCodec({ termType = 'ANSI', cols = 80, rows = 25 } = {}) {
  /** Options the server has enabled on its side. */
  const remote = new Set();
  /** Options we have enabled on our side. */
  const local = new Set();
  /** Options we already refused, so we refuse each only once. */
  const refused = new Set();

  /** @type {'data' | 'iac' | 'option' | 'sb' | 'sb-iac'} */
  let state = 'data';
  let command = 0;
  /** @type {number[]} */
  let subnegotiation = [];
  let lastWasCr = false;

  /**
   * @param {Uint8Array} chunk Bytes received from the server.
   * @returns {{ data: Uint8Array, replies: Uint8Array }}
   */
  function decode(chunk) {
    if (state === 'data' && !chunk.includes(IAC) && !chunk.includes(NUL)) {
      if (chunk.length > 0) lastWasCr = chunk[chunk.length - 1] === CR;
      return { data: chunk, replies: EMPTY };
    }

    /** @type {number[]} */
    const data = [];
    /** @type {number[]} */
    const replies = [];
    for (const byte of chunk) {
      switch (state) {
        case 'data':
          if (byte === IAC) {
            state = 'iac';
          } else {
            // CR NUL means a bare carriage return. Drop the NUL.
            if (!(byte === NUL && lastWasCr)) data.push(byte);
            lastWasCr = byte === CR;
          }
          break;
        case 'iac':
          if (byte === IAC) {
            data.push(IAC);
            lastWasCr = false;
            state = 'data';
          } else if (byte >= WILL && byte <= DONT) {
            command = byte;
            state = 'option';
          } else if (byte === SB) {
            subnegotiation = [];
            state = 'sb';
          } else {
            state = 'data'; // NOP, GA, and other commands carry no data.
          }
          break;
        case 'option':
          negotiate(command, byte, replies);
          state = 'data';
          break;
        case 'sb':
          if (byte === IAC) state = 'sb-iac';
          else if (subnegotiation.length < SUBNEGOTIATION_MAX) subnegotiation.push(byte);
          break;
        case 'sb-iac':
          if (byte === SE) {
            subnegotiate(subnegotiation, replies);
            state = 'data';
          } else if (byte === IAC) {
            if (subnegotiation.length < SUBNEGOTIATION_MAX) subnegotiation.push(IAC);
            state = 'sb';
          } else {
            state = 'data'; // Malformed subnegotiation. Drop it rather than swallow output.
          }
          break;
      }
    }
    return { data: Uint8Array.from(data), replies: Uint8Array.from(replies) };
  }

  /**
   * @param {Uint8Array} bytes Keyboard input.
   * @returns {Uint8Array}
   */
  function encode(bytes) {
    const binary = local.has(OPTION.BINARY);
    /** @type {number[]} */
    const out = [];
    for (const byte of bytes) {
      if (byte === IAC) out.push(IAC, IAC);
      else if (byte === CR && !binary) out.push(CR, NUL);
      else out.push(byte);
    }
    return Uint8Array.from(out);
  }

  /**
   * @param {number} verb
   * @param {number} option
   * @param {number[]} replies
   */
  function negotiate(verb, option, replies) {
    switch (verb) {
      case WILL:
        if (remote.has(option)) return;
        if (SERVER_MAY_ENABLE.has(option)) {
          remote.add(option);
          replies.push(IAC, DO, option);
        } else {
          refuseOnce(`remote:${option}`, DONT, option, replies);
        }
        return;
      case WONT:
        if (remote.delete(option)) replies.push(IAC, DONT, option);
        return;
      case DO:
        if (local.has(option)) return;
        if (CLIENT_WILL_ENABLE.has(option)) {
          local.add(option);
          replies.push(IAC, WILL, option);
          if (option === OPTION.NAWS) replies.push(...windowSize());
        } else {
          refuseOnce(`local:${option}`, WONT, option, replies);
        }
        return;
      case DONT:
        if (local.delete(option)) replies.push(IAC, WONT, option);
        return;
    }
  }

  /**
   * @param {string} key
   * @param {number} verb
   * @param {number} option
   * @param {number[]} replies
   */
  function refuseOnce(key, verb, option, replies) {
    if (refused.has(key)) return;
    refused.add(key);
    replies.push(IAC, verb, option);
  }

  /**
   * @param {number[]} bytes Subnegotiation payload without IAC SB and IAC SE.
   * @param {number[]} replies
   */
  function subnegotiate(bytes, replies) {
    if (bytes[0] === OPTION.TTYPE && bytes[1] === TTYPE_SEND && local.has(OPTION.TTYPE)) {
      const name = [...termType].map((char) => char.charCodeAt(0) & 0x7f);
      replies.push(IAC, SB, OPTION.TTYPE, TTYPE_IS, ...name, IAC, SE);
    }
  }

  /** @returns {number[]} IAC SB NAWS width height IAC SE, with 0xFF doubled. */
  function windowSize() {
    const values = [cols >> 8, cols & 0xff, rows >> 8, rows & 0xff].flatMap((b) => (b === IAC ? [IAC, IAC] : [b]));
    return [IAC, SB, OPTION.NAWS, ...values, IAC, SE];
  }

  return { decode, encode };
}
