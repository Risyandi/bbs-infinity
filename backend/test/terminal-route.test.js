import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CLOSE_CODES } from '../src/adapters/ws/terminal-route.js';
import { buildServer } from '../src/server.js';
import { fakeConnector, sampleDirectory, testConfig } from './helpers.js';

// These tests use a real listening server and Node's WebSocket client, so the
// handshake, the Origin check, and close codes run exactly as in a browser.
const ORIGIN = 'http://localhost:5173';

/** @param {{ failWith?: string }} [options] */
async function setup({ failWith } = {}) {
  const fake = fakeConnector({ failWith });
  const app = buildServer({ config: testConfig(), bbsDirectory: sampleDirectory(), connector: fake.connector });
  await app.listen({ port: 0, host: '127.0.0.1' });
  const { port } = /** @type {import('node:net').AddressInfo} */ (app.server.address());
  /** @param {string} id @param {string} [origin] */
  const open = (id, origin = ORIGIN) => connect(`ws://127.0.0.1:${port}/api/bbs/${id}/terminal`, origin);
  return { app, fake, open };
}

/**
 * Opens a client socket and collects what the server sends.
 * @param {string} url
 * @param {string} origin
 */
function connect(url, origin) {
  // Node's WebSocket accepts headers, which browsers set on their own.
  const ws = new WebSocket(url, /** @type {any} */ ({ headers: { origin } }));
  ws.binaryType = 'arraybuffer';
  /** @type {Array<string | ArrayBuffer>} */
  const messages = [];
  /** @type {Array<() => void>} */
  let waiters = [];
  ws.addEventListener('message', (event) => {
    messages.push(event.data);
    for (const wake of waiters) wake();
    waiters = [];
  });
  /** @type {Promise<number>} */
  const closed = new Promise((resolve) => ws.addEventListener('close', (event) => resolve(event.code)));
  const opened = new Promise((resolve) => ws.addEventListener('open', resolve));

  /** @param {(m: string | ArrayBuffer) => boolean} match */
  async function next(match) {
    for (;;) {
      const index = messages.findIndex(match);
      if (index >= 0) return messages.splice(index, 1)[0];
      await new Promise((resolve) => waiters.push(() => resolve(undefined)));
    }
  }

  return {
    ws,
    closed,
    opened,
    nextText: async () => JSON.parse(/** @type {string} */ (await next((m) => typeof m === 'string'))),
    nextBinary: async () => Buffer.from(/** @type {ArrayBuffer} */ (await next((m) => typeof m !== 'string'))),
  };
}

test('relays bytes both ways after a connected event', async (t) => {
  const { app, fake, open } = await setup();
  t.after(() => app.close());
  const client = await open('alpha-bbs');
  assert.deepEqual(await client.nextText(), { type: 'connected', bbs: { id: 'alpha-bbs', name: 'Alpha BBS' } });

  fake.opened[0].emit('Welcome');
  assert.equal(String(await client.nextBinary()), 'Welcome');

  client.ws.send(new TextEncoder().encode('hi'));
  client.ws.send('text frames are ignored');
  await new Promise((resolve) => setTimeout(resolve, 50));
  assert.deepEqual(fake.opened[0].state.written.map((b) => Buffer.from(b).toString()), ['hi']);
  client.ws.close();
  await client.closed;
});

test('rejects unknown origins with 4003 before connecting', async (t) => {
  const { app, fake, open } = await setup();
  t.after(() => app.close());
  assert.equal(await open('alpha-bbs', 'https://evil.example').closed, CLOSE_CODES.ORIGIN_REJECTED);
  assert.equal(fake.endpoints.length, 0);
});

test('closes with 4004 for an unknown BBS', async (t) => {
  const { app, open } = await setup();
  t.after(() => app.close());
  assert.equal(await open('no-such-bbs').closed, CLOSE_CODES.BBS_NOT_FOUND);
});

test('closes with the connector failure code', async (t) => {
  const { app, open } = await setup({ failWith: 'HOST_UNREACHABLE' });
  t.after(() => app.close());
  assert.equal(await open('alpha-bbs').closed, CLOSE_CODES.HOST_UNREACHABLE);
});

test('the fourth session from one IP gets 4001', async (t) => {
  const { app, open } = await setup();
  t.after(() => app.close());
  const clients = [open('alpha-bbs'), open('alpha-bbs'), open('alpha-bbs')];
  for (const client of clients) await client.nextText();
  assert.equal(await open('alpha-bbs').closed, CLOSE_CODES.TOO_MANY_SESSIONS);
  for (const client of clients) client.ws.close();
  await Promise.all(clients.map((client) => client.closed));
});

test('a remote hangup closes the browser socket with 4010', async (t) => {
  const { app, fake, open } = await setup();
  t.after(() => app.close());
  const client = open('alpha-bbs');
  await client.nextText();
  fake.opened[0].hangUp();
  assert.equal(await client.closed, CLOSE_CODES.REMOTE_CLOSED);
});

test('a browser disconnect closes the BBS connection', async (t) => {
  const { app, fake, open } = await setup();
  t.after(() => app.close());
  const client = open('alpha-bbs');
  await client.nextText();
  client.ws.close();
  await client.closed;
  await new Promise((resolve) => setTimeout(resolve, 50));
  assert.equal(fake.opened[0].state.closed, true);
});

test('oversized frames close the socket with 1009', async (t) => {
  const { app, fake, open } = await setup();
  t.after(() => app.close());
  const client = open('alpha-bbs');
  await client.nextText();
  client.ws.send(new Uint8Array(5000));
  assert.equal(await client.closed, 1009);
  await new Promise((resolve) => setTimeout(resolve, 50));
  assert.equal(fake.opened[0].state.closed, true);
});

test('server shutdown closes live sessions with 4011', async () => {
  const { app, fake, open } = await setup();
  const client = open('alpha-bbs');
  await client.nextText();
  await app.close();
  assert.equal(await client.closed, CLOSE_CODES.SERVER_SHUTDOWN);
  assert.equal(fake.opened[0].state.closed, true);
});
