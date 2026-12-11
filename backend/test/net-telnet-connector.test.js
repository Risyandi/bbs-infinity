import assert from 'node:assert/strict';
import { createServer } from 'node:net';
import { test } from 'node:test';
import { NetworkError } from '../src/adapters/net/resolve-public-address.js';
import { createNetTelnetConnector } from '../src/adapters/telnet/net-telnet-connector.js';
import { startFakeBbs } from './helpers.js';

const IAC = 255;
const DO = 253;
const WILL = 251;
const NAWS = 31;
const ECHO = 1;

// Tests connect to 127.0.0.1, which the production guard blocks. Inject a resolver that allows it.
const localResolve = async () => ({ address: '127.0.0.1' });

test('strips telnet commands, answers negotiation, and frames input', async (t) => {
  const greeting = Uint8Array.from([IAC, WILL, ECHO, IAC, DO, NAWS, ...new TextEncoder().encode('Login: ')]);
  const bbs = await startFakeBbs(greeting);
  t.after(() => bbs.close());

  const connector = createNetTelnetConnector({ resolve: localResolve });
  const connection = await connector.connect({ host: 'bbs.test', port: bbs.port }, { timeoutMs: 2000 });
  t.after(() => connection.close());

  /** @type {Buffer[]} */
  const output = [];
  const gotGreeting = new Promise((resolve) => {
    connection.onData((bytes) => {
      output.push(Buffer.from(bytes));
      if (Buffer.concat(output).includes('Login: ')) resolve(undefined);
    });
  });
  await gotGreeting;
  assert.equal(Buffer.concat(output).toString('latin1').startsWith('Login: '), true);

  connection.write(new TextEncoder().encode('guest\r'));
  await new Promise((resolve) => setTimeout(resolve, 100));
  const received = Buffer.concat(bbs.received);
  // Negotiation replies: DO ECHO, then WILL NAWS with the window size.
  assert.deepEqual([...received.subarray(0, 6)], [IAC, DO, ECHO, IAC, WILL, NAWS]);
  assert.ok(received.includes(Buffer.from('guest\r\0')), 'CR is sent as CR NUL');
});

test('reports the remote side closing', async (t) => {
  const server = createServer((socket) => socket.end('bye'));
  await new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve(undefined)));
  t.after(() => server.close());
  const port = /** @type {import('node:net').AddressInfo} */ (server.address()).port;

  const connection = await createNetTelnetConnector({ resolve: localResolve }).connect(
    { host: 'bbs.test', port },
    { timeoutMs: 2000 },
  );
  const closed = new Promise((resolve) => connection.onClose(() => resolve(true)));
  connection.onData(() => {});
  assert.equal(await closed, true);
});

test('maps refused connections to HOST_UNREACHABLE', async () => {
  const server = createServer();
  await new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve(undefined)));
  const port = /** @type {import('node:net').AddressInfo} */ (server.address()).port;
  await new Promise((resolve) => server.close(() => resolve(undefined)));

  await assert.rejects(
    createNetTelnetConnector({ resolve: localResolve }).connect({ host: 'bbs.test', port }, { timeoutMs: 2000 }),
    { code: 'HOST_UNREACHABLE' },
  );
});

test('passes resolver refusals through and enforces the connect timeout', async () => {
  const blocked = createNetTelnetConnector({
    resolve: async () => {
      throw new NetworkError('ADDRESS_BLOCKED', 'blocked');
    },
  });
  await assert.rejects(blocked.connect({ host: 'x.test', port: 23 }, { timeoutMs: 1000 }), { code: 'ADDRESS_BLOCKED' });

  const slow = createNetTelnetConnector({ resolve: () => new Promise(() => {}) });
  await assert.rejects(slow.connect({ host: 'x.test', port: 23 }, { timeoutMs: 50 }), { code: 'CONNECT_TIMEOUT' });
});

test('the default connector refuses loopback targets', async () => {
  await assert.rejects(
    createNetTelnetConnector().connect({ host: '127.0.0.1', port: 23 }, { timeoutMs: 1000 }),
    { code: 'ADDRESS_BLOCKED' },
  );
});
