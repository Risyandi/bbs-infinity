import { createServer } from 'node:net';
import { loadConfig } from '../src/config.js';
import { parseBbsDirectory } from '../src/domain/bbs.js';

/**
 * Config for tests: status checks off, so no test touches the internet.
 * @param {Record<string, string>} [env]
 */
export function testConfig(env = {}) {
  return loadConfig({ STATUS_CHECK_ENABLED: 'false', ...env });
}

/**
 * @param {Partial<import('../src/domain/bbs.js').BbsEntry>} overrides
 * @returns {import('../src/domain/bbs.js').BbsEntry}
 */
export function bbsEntry(overrides = {}) {
  return {
    id: 'test-bbs',
    name: 'Test BBS',
    isNew: false,
    lastUpdated: '2026-01-02',
    location: 'Portland, OR, USA',
    software: 'Mystic',
    nodes: '4',
    login: 'NEW',
    web: 'test.example',
    description: 'A test board.',
    telnet: { host: 'bbs.example.com', port: 23 },
    ssh: null,
    ...overrides,
  };
}

/** A small, valid directory with three entries. */
export function sampleDirectory() {
  return parseBbsDirectory({
    source: { files: ['full_Nov_26.txt'], edition: '2026-11', publisher: 'Test', url: 'https://example.com/' },
    entries: [
      bbsEntry({ id: 'alpha-bbs', name: 'Alpha BBS', software: 'Synchronet', location: 'Seattle, WA, USA' }),
      bbsEntry({ id: 'beta-bbs', name: 'Beta BBS', isNew: true, location: 'Madrid, Spain' }),
      bbsEntry({ id: 'gamma-bbs', name: 'Gamma BBS', telnet: { host: 'gamma.example.org', port: 2323 } }),
    ],
  });
}

/**
 * In-memory TerminalConnection for use-case and route tests.
 */
export function fakeConnection() {
  /** @type {Array<(bytes: Uint8Array) => void>} */
  const dataListeners = [];
  /** @type {Array<() => void>} */
  const closeListeners = [];
  const state = { written: /** @type {Uint8Array[]} */ ([]), closed: false, paused: false };
  return {
    state,
    /** Simulates output from the BBS. @param {string} text */
    emit(text) {
      for (const listener of dataListeners) listener(new TextEncoder().encode(text));
    },
    /** Simulates the BBS hanging up. */
    hangUp() {
      for (const listener of closeListeners) listener();
    },
    connection: {
      /** @param {Uint8Array} bytes */
      write: (bytes) => state.written.push(bytes),
      /** @param {(bytes: Uint8Array) => void} listener */
      onData: (listener) => dataListeners.push(listener),
      /** @param {() => void} listener */
      onClose: (listener) => closeListeners.push(listener),
      pause: () => {
        state.paused = true;
      },
      resume: () => {
        state.paused = false;
      },
      close: () => {
        state.closed = true;
      },
    },
  };
}

/**
 * Connector that hands out fake connections, or fails with a given code.
 * @param {{ failWith?: string }} [options]
 */
export function fakeConnector({ failWith } = {}) {
  /** @type {ReturnType<typeof fakeConnection>[]} */
  const opened = [];
  /** @type {import('../src/domain/bbs.js').Endpoint[]} */
  const endpoints = [];
  return {
    opened,
    endpoints,
    connector: {
      /** @param {import('../src/domain/bbs.js').Endpoint} endpoint */
      async connect(endpoint) {
        endpoints.push(endpoint);
        // A real connect never resolves in the same tick. Yielding also keeps the first
        // server frame out of the handshake chunk, which injectWS would otherwise drop.
        await new Promise((resolve) => setImmediate(resolve));
        if (failWith) throw Object.assign(new Error(failWith), { code: failWith });
        const fake = fakeConnection();
        opened.push(fake);
        return fake.connection;
      },
    },
  };
}

/**
 * Local TCP server that acts like a telnet BBS: sends a greeting, then echoes input.
 * @param {Uint8Array} greeting
 * @returns {Promise<{ port: number, received: Buffer[], close: () => Promise<void> }>}
 */
export async function startFakeBbs(greeting) {
  /** @type {Buffer[]} */
  const received = [];
  /** @type {Set<import('node:net').Socket>} */
  const sockets = new Set();
  const server = createServer((socket) => {
    sockets.add(socket);
    socket.on('close', () => sockets.delete(socket));
    socket.on('error', () => {});
    socket.write(greeting);
    socket.on('data', (chunk) => {
      received.push(chunk);
      socket.write(chunk);
    });
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve(undefined)));
  const address = /** @type {import('node:net').AddressInfo} */ (server.address());
  return {
    port: address.port,
    received,
    close: () =>
      new Promise((resolve) => {
        for (const socket of sockets) socket.destroy();
        server.close(() => resolve());
      }),
  };
}
