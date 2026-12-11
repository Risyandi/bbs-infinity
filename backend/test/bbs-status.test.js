import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createBbsDirectoryReader } from '../src/adapters/persistence/json-bbs-directory.js';
import { createMemoryStatusStore } from '../src/adapters/persistence/memory-status-store.js';
import { createIntervalScheduler } from '../src/adapters/status/interval-scheduler.js';
import { createTcpReachabilityProbe } from '../src/adapters/status/tcp-reachability-probe.js';
import { createCheckBbsStatus } from '../src/application/check-bbs-status.js';
import { buildServer } from '../src/server.js';
import { sampleDirectory, startFakeBbs, testConfig } from './helpers.js';

const fixedNow = () => new Date('2026-11-05T10:00:00.000Z');

test('a sweep records online and offline, with at most `concurrency` checks at once', async () => {
  let running = 0;
  let peak = 0;
  const probe = {
    /** @param {{ host: string }} endpoint */
    async isReachable(endpoint) {
      running += 1;
      peak = Math.max(peak, running);
      await new Promise((resolve) => setTimeout(resolve, 10));
      running -= 1;
      return endpoint.host !== 'gamma.example.org';
    },
  };
  const statuses = createMemoryStatusStore();
  const check = createCheckBbsStatus({
    directory: createBbsDirectoryReader(sampleDirectory()),
    probe,
    statuses,
    concurrency: 2,
    now: fixedNow,
  });

  assert.deepEqual(await check(), { checked: 3, online: 2 });
  assert.equal(peak, 2);
  assert.deepEqual(statuses.get('gamma-bbs'), { state: 'offline', checkedAt: '2026-11-05T10:00:00.000Z' });
  assert.equal(statuses.get('alpha-bbs')?.state, 'online');
});

test('an aborted sweep starts no new checks', async () => {
  const controller = new AbortController();
  let calls = 0;
  const check = createCheckBbsStatus({
    directory: createBbsDirectoryReader(sampleDirectory()),
    probe: {
      async isReachable() {
        calls += 1;
        controller.abort();
        return true;
      },
    },
    statuses: createMemoryStatusStore(),
    concurrency: 1,
  });
  assert.deepEqual(await check({ signal: controller.signal }), { checked: 1, online: 1 });
  assert.equal(calls, 1);
});

test('status from the sweep shows in the API and the online filter', async (t) => {
  const statuses = createMemoryStatusStore();
  const app = buildServer({ config: testConfig(), bbsDirectory: sampleDirectory(), statuses });
  t.after(() => app.close());
  statuses.set('alpha-bbs', { state: 'online', checkedAt: '2026-11-05T10:00:00.000Z' });

  const body = (await app.inject({ url: '/api/bbs?status=online' })).json();
  assert.equal(body.total, 1);
  assert.deepEqual(body.items[0].status, { state: 'online', checkedAt: '2026-11-05T10:00:00.000Z' });
});

test('the scheduler runs, repeats, and stops on server close', async () => {
  let runs = 0;
  const probe = {
    async isReachable() {
      runs += 1;
      return true;
    },
  };
  const app = buildServer({
    config: testConfig({ STATUS_CHECK_ENABLED: 'true', STATUS_CHECK_CONCURRENCY: '1' }),
    bbsDirectory: sampleDirectory(),
    probe,
  });
  // The first sweep is jittered up to 30 s, so test the scheduler directly for timing.
  await app.ready();
  await app.close();

  let ticks = 0;
  const scheduler = createIntervalScheduler({
    intervalMs: 5,
    task: async () => {
      ticks += 1;
    },
  });
  scheduler.start();
  await new Promise((resolve) => setTimeout(resolve, 40));
  scheduler.stop();
  const atStop = ticks;
  await new Promise((resolve) => setTimeout(resolve, 30));
  assert.ok(atStop >= 2, `expected repeated runs, got ${atStop}`);
  assert.equal(ticks, atStop);
  assert.equal(runs, 0, 'server close stopped the sweep before its jittered start');
});

test('the scheduler reports task errors and keeps running', async () => {
  /** @type {unknown[]} */
  const errors = [];
  let ticks = 0;
  const scheduler = createIntervalScheduler({
    intervalMs: 5,
    task: async () => {
      ticks += 1;
      throw new Error('boom');
    },
    onError: (err) => errors.push(err),
  });
  scheduler.start();
  await new Promise((resolve) => setTimeout(resolve, 30));
  scheduler.stop();
  assert.ok(ticks >= 2);
  assert.equal(errors.length, ticks);
});

test('the TCP probe reports reachable and unreachable services', async (t) => {
  const bbs = await startFakeBbs(new Uint8Array());
  t.after(() => bbs.close());
  const probe = createTcpReachabilityProbe({ timeoutMs: 500, resolve: async () => ({ address: '127.0.0.1' }) });
  assert.equal(await probe.isReachable({ host: 'bbs.test', port: bbs.port }), true);

  const blocked = createTcpReachabilityProbe({ timeoutMs: 500 });
  assert.equal(await blocked.isReachable({ host: '127.0.0.1', port: bbs.port }), false, 'loopback is blocked');
});
