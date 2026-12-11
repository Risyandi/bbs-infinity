import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createBbsDirectoryReader } from '../src/adapters/persistence/json-bbs-directory.js';
import { createTerminalSessions } from '../src/application/terminal-sessions.js';
import { fakeConnector, sampleDirectory } from './helpers.js';

const limits = {
  maxSessionsPerIp: 2,
  maxSessionsTotal: 3,
  connectsPerMinute: 5,
  connectTimeoutMs: 1000,
  idleTimeoutMs: 60_000,
  maxSessionMs: 600_000,
};

/** Manual clock: timers fire only when the test advances time. */
function manualTimers() {
  let now = 0;
  /** @type {Map<number, { at: number, fn: () => void }>} */
  const pending = new Map();
  let nextId = 1;
  return {
    timers: {
      now: () => now,
      /** @param {() => void} fn @param {number} ms */
      setTimeout: (fn, ms) => {
        const id = nextId++;
        pending.set(id, { at: now + ms, fn });
        return id;
      },
      /** @param {number} id */
      clearTimeout: (id) => pending.delete(id),
    },
    /** @param {number} ms */
    advance(ms) {
      const target = now + ms;
      for (;;) {
        const due = [...pending.entries()].filter(([, t]) => t.at <= target).sort((a, b) => a[1].at - b[1].at)[0];
        if (!due) break;
        pending.delete(due[0]);
        now = due[1].at;
        due[1].fn();
      }
      now = target;
    },
  };
}

/** @param {{ failWith?: string, limits?: Partial<typeof limits> }} [options] */
function setup({ failWith, limits: overrides } = {}) {
  const clock = manualTimers();
  const fake = fakeConnector({ failWith });
  const sessions = createTerminalSessions({
    directory: createBbsDirectoryReader(sampleDirectory()),
    connector: fake.connector,
    limits: { ...limits, ...overrides },
    timers: clock.timers,
  });
  return { sessions, fake, clock };
}

test('connects to the listed endpoint for the id, never a client-supplied host', async () => {
  const { sessions, fake } = setup();
  const session = await sessions.open('gamma-bbs', '1.2.3.4');
  assert.deepEqual(fake.endpoints, [{ host: 'gamma.example.org', port: 2323 }]);
  assert.deepEqual(session.bbs, { id: 'gamma-bbs', name: 'Gamma BBS' });
});

test('unknown ids are refused with BBS_NOT_FOUND', async () => {
  const { sessions } = setup();
  await assert.rejects(sessions.open('nope', '1.2.3.4'), { code: 'BBS_NOT_FOUND' });
});

test('relays data both ways, and delivers output that arrived before a listener', async () => {
  const { sessions, fake } = setup();
  const session = await sessions.open('alpha-bbs', '1.2.3.4');
  fake.opened[0].emit('early');
  /** @type {string[]} */
  const seen = [];
  session.onData((bytes) => seen.push(new TextDecoder().decode(bytes)));
  fake.opened[0].emit('late');
  session.write(new TextEncoder().encode('hi'));
  assert.deepEqual(seen, ['early', 'late']);
  assert.equal(new TextDecoder().decode(fake.opened[0].state.written[0]), 'hi');
});

test('limits sessions per IP and in total, and frees slots when sessions end', async () => {
  const { sessions } = setup();
  const first = await sessions.open('alpha-bbs', '1.1.1.1');
  await sessions.open('alpha-bbs', '1.1.1.1');
  await assert.rejects(sessions.open('alpha-bbs', '1.1.1.1'), { code: 'TOO_MANY_SESSIONS' });
  await sessions.open('alpha-bbs', '2.2.2.2');
  await assert.rejects(sessions.open('alpha-bbs', '3.3.3.3'), { code: 'SERVER_BUSY' });

  first.close();
  assert.equal(sessions.activeCount(), 2);
  await sessions.open('alpha-bbs', '1.1.1.1');
});

test('limits connection attempts per IP per minute', async () => {
  const { sessions, clock } = setup({ limits: { connectsPerMinute: 2, maxSessionsPerIp: 10 } });
  await sessions.open('alpha-bbs', '1.1.1.1');
  await sessions.open('alpha-bbs', '1.1.1.1');
  await assert.rejects(sessions.open('alpha-bbs', '1.1.1.1'), { code: 'RATE_LIMITED' });
  await sessions.open('alpha-bbs', '2.2.2.2');
  clock.advance(60_000);
  await sessions.open('alpha-bbs', '1.1.1.1');
});

test('connector failures release the slot and keep their code', async () => {
  const { sessions } = setup({ failWith: 'CONNECT_TIMEOUT' });
  await assert.rejects(sessions.open('alpha-bbs', '1.1.1.1'), { code: 'CONNECT_TIMEOUT' });
  assert.equal(sessions.activeCount(), 0);
});

test('ends idle sessions, and keyboard input keeps a session alive', async () => {
  const { sessions, fake, clock } = setup();
  const session = await sessions.open('alpha-bbs', '1.1.1.1');
  /** @type {string[]} */
  const reasons = [];
  session.onEnd((reason) => reasons.push(reason));

  clock.advance(50_000);
  session.write(new Uint8Array([65]));
  clock.advance(50_000);
  fake.opened[0].emit('output does not count as activity');
  assert.deepEqual(reasons, []);
  clock.advance(10_000);
  assert.deepEqual(reasons, ['IDLE_TIMEOUT']);
  assert.equal(fake.opened[0].state.closed, true);
  assert.equal(sessions.activeCount(), 0);
});

test('ends sessions at the maximum duration', async () => {
  const { sessions, clock } = setup({ limits: { idleTimeoutMs: 10_000_000 } });
  const session = await sessions.open('alpha-bbs', '1.1.1.1');
  /** @type {string[]} */
  const reasons = [];
  session.onEnd((reason) => reasons.push(reason));
  clock.advance(600_000);
  assert.deepEqual(reasons, ['SESSION_LIMIT']);
});

test('reports a remote hangup once and ignores later closes', async () => {
  const { sessions, fake } = setup();
  const session = await sessions.open('alpha-bbs', '1.1.1.1');
  /** @type {string[]} */
  const reasons = [];
  session.onEnd((reason) => reasons.push(reason));
  fake.opened[0].hangUp();
  session.close();
  assert.deepEqual(reasons, ['REMOTE_CLOSED']);
  assert.equal(sessions.activeCount(), 0);
});

test('closeAll ends every session and refuses new ones', async () => {
  const { sessions } = setup();
  const session = await sessions.open('alpha-bbs', '1.1.1.1');
  /** @type {string[]} */
  const reasons = [];
  session.onEnd((reason) => reasons.push(reason));
  sessions.closeAll('SERVER_SHUTDOWN');
  assert.deepEqual(reasons, ['SERVER_SHUTDOWN']);
  await assert.rejects(sessions.open('alpha-bbs', '1.1.1.1'), { code: 'SERVER_SHUTDOWN' });
});
