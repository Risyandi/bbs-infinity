import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createTelnetCodec, OPTION } from '../src/adapters/telnet/telnet-codec.js';

const IAC = 255;
const DONT = 254;
const DO = 253;
const WONT = 252;
const WILL = 251;
const SB = 250;
const SE = 240;

/** @param {number[]} bytes */
const u8 = (bytes) => Uint8Array.from(bytes);
/** @param {Uint8Array} bytes */
const list = (bytes) => [...bytes];

test('plain data passes through unchanged', () => {
  const codec = createTelnetCodec();
  const chunk = new TextEncoder().encode('Welcome!\r\n');
  const { data, replies } = codec.decode(chunk);
  assert.deepEqual(list(data), list(chunk));
  assert.equal(replies.length, 0);
});

test('accepts server ECHO, SGA, and BINARY, and refuses other server options once', () => {
  const codec = createTelnetCodec();
  const { data, replies } = codec.decode(
    u8([IAC, WILL, OPTION.ECHO, IAC, WILL, OPTION.SGA, IAC, WILL, OPTION.BINARY, IAC, WILL, 42, IAC, WILL, 42]),
  );
  assert.equal(data.length, 0);
  assert.deepEqual(list(replies), [IAC, DO, OPTION.ECHO, IAC, DO, OPTION.SGA, IAC, DO, OPTION.BINARY, IAC, DONT, 42]);
});

test('does not answer a repeated request, so negotiation cannot loop', () => {
  const codec = createTelnetCodec();
  codec.decode(u8([IAC, WILL, OPTION.ECHO]));
  assert.equal(codec.decode(u8([IAC, WILL, OPTION.ECHO])).replies.length, 0);
  assert.deepEqual(list(codec.decode(u8([IAC, WONT, OPTION.ECHO])).replies), [IAC, DONT, OPTION.ECHO]);
  assert.equal(codec.decode(u8([IAC, WONT, OPTION.ECHO])).replies.length, 0);
});

test('answers DO NAWS with WILL NAWS and an 80x25 window size', () => {
  const codec = createTelnetCodec({ cols: 80, rows: 25 });
  const { replies } = codec.decode(u8([IAC, DO, OPTION.NAWS]));
  assert.deepEqual(list(replies), [IAC, WILL, OPTION.NAWS, IAC, SB, OPTION.NAWS, 0, 80, 0, 25, IAC, SE]);
});

test('answers TTYPE SEND with TTYPE IS ANSI', () => {
  const codec = createTelnetCodec({ termType: 'ANSI' });
  assert.deepEqual(list(codec.decode(u8([IAC, DO, OPTION.TTYPE])).replies), [IAC, WILL, OPTION.TTYPE]);
  const { replies } = codec.decode(u8([IAC, SB, OPTION.TTYPE, 1, IAC, SE]));
  assert.deepEqual(list(replies), [IAC, SB, OPTION.TTYPE, 0, 65, 78, 83, 73, IAC, SE]);
});

test('refuses unsupported client options and honours DONT', () => {
  const codec = createTelnetCodec();
  assert.deepEqual(list(codec.decode(u8([IAC, DO, OPTION.ECHO])).replies), [IAC, WONT, OPTION.ECHO]);
  codec.decode(u8([IAC, DO, OPTION.SGA]));
  assert.deepEqual(list(codec.decode(u8([IAC, DONT, OPTION.SGA])).replies), [IAC, WONT, OPTION.SGA]);
});

test('handles commands split across chunks', () => {
  const codec = createTelnetCodec();
  const first = codec.decode(u8([65, IAC]));
  const second = codec.decode(u8([DO]));
  const third = codec.decode(u8([OPTION.NAWS, 66]));
  assert.deepEqual(list(first.data), [65]);
  assert.equal(second.data.length + second.replies.length, 0);
  assert.deepEqual(list(third.data), [66]);
  assert.deepEqual(list(third.replies.slice(0, 3)), [IAC, WILL, OPTION.NAWS]);
});

test('decodes IAC IAC as a literal 0xFF byte, strips NOP and GA, and drops NUL after CR', () => {
  const codec = createTelnetCodec();
  const { data } = codec.decode(u8([1, IAC, IAC, 2, IAC, 241, IAC, 249, 13, 0, 3]));
  assert.deepEqual(list(data), [1, 255, 2, 13, 3]);
});

test('a malformed or oversized subnegotiation does not swallow later output', () => {
  const codec = createTelnetCodec();
  assert.deepEqual(list(codec.decode(u8([IAC, SB, 99, 1, 2, IAC, 1, 72, 73])).data), [72, 73]);
  const long = [IAC, SB, 99, ...new Array(500).fill(7), IAC, SE, 72];
  assert.deepEqual(list(codec.decode(u8(long)).data), [72]);
});

test('encode doubles 0xFF and sends CR as CR NUL until binary mode is on', () => {
  const codec = createTelnetCodec();
  assert.deepEqual(list(codec.encode(u8([13, 255, 65]))), [13, 0, 255, 255, 65]);
  codec.decode(u8([IAC, DO, OPTION.BINARY]));
  assert.deepEqual(list(codec.encode(u8([13, 65]))), [13, 65]);
});
