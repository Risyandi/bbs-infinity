import assert from 'node:assert/strict';
import { test } from 'node:test';
import Fastify from 'fastify';
import { registerHealthRoutes } from '../src/adapters/http/health-route.js';
import { buildServer } from '../src/server.js';
import { sampleDirectory, testConfig } from './helpers.js';

/** @param {Record<string, string>} [env] */
function build(env) {
  return buildServer({ config: testConfig(env), bbsDirectory: sampleDirectory() });
}

test('GET /health answers ok', async (t) => {
  const app = build();
  t.after(() => app.close());
  const res = await app.inject({ url: '/health' });
  assert.equal(res.statusCode, 200);
  assert.deepEqual(res.json(), { status: 'ok' });
});

test('GET /ready answers ready, and 503 while shutting down', async (t) => {
  const app = build();
  t.after(() => app.close());
  const res = await app.inject({ url: '/ready' });
  assert.equal(res.statusCode, 200);
  assert.deepEqual(res.json(), { status: 'ready' });

  let ready = false;
  const probe = Fastify();
  t.after(() => probe.close());
  registerHealthRoutes(probe, { isReady: () => ready });
  const down = await probe.inject({ url: '/ready' });
  assert.equal(down.statusCode, 503);
  assert.deepEqual(down.json(), { status: 'shutting_down' });
  ready = true;
  assert.equal((await probe.inject({ url: '/ready' })).statusCode, 200);
});

test('unknown routes use the standard error shape', async (t) => {
  const app = build();
  t.after(() => app.close());
  const res = await app.inject({ url: '/nope' });
  assert.equal(res.statusCode, 404);
  assert.deepEqual(res.json(), { error: { code: 'NOT_FOUND', message: 'No route matches this request.' } });
});

test('oversized bodies get 413 PAYLOAD_TOO_LARGE', async (t) => {
  const app = build();
  t.after(() => app.close());
  const res = await app.inject({
    method: 'POST',
    url: '/api/worlds',
    headers: { 'content-type': 'application/json' },
    payload: JSON.stringify({ intent: 'x'.repeat(20_000) }),
  });
  assert.equal(res.statusCode, 413);
  assert.equal(res.json().error.code, 'PAYLOAD_TOO_LARGE');
});

test('responses carry security headers', async (t) => {
  const app = build();
  t.after(() => app.close());
  const res = await app.inject({ url: '/api/worlds' });
  assert.equal(res.statusCode, 200);
  assert.equal(res.headers['x-content-type-options'], 'nosniff');
  assert.match(String(res.headers['content-security-policy']), /default-src 'none'/);
});

test('the rate limit answers 429 RATE_LIMITED', async (t) => {
  const app = build({ RATE_LIMIT_PER_MINUTE: '2' });
  t.after(() => app.close());
  await app.inject({ url: '/api/worlds' });
  await app.inject({ url: '/api/worlds' });
  const res = await app.inject({ url: '/api/worlds' });
  assert.equal(res.statusCode, 429);
  assert.equal(res.json().error.code, 'RATE_LIMITED');
});

test('health probes are not rate limited', async (t) => {
  const app = build({ RATE_LIMIT_PER_MINUTE: '1' });
  t.after(() => app.close());
  for (let i = 0; i < 3; i += 1) {
    assert.equal((await app.inject({ url: '/health' })).statusCode, 200);
  }
});

test('the default world generator follows config, so creation works', async (t) => {
  const app = build();
  t.after(() => app.close());
  const res = await app.inject({ method: 'POST', url: '/api/worlds', payload: { intent: 'A weekend in Kyoto' } });
  assert.equal(res.statusCode, 201);

  const off = build({ WORLD_GENERATOR: 'unconfigured' });
  t.after(() => off.close());
  const refused = await off.inject({ method: 'POST', url: '/api/worlds', payload: { intent: 'A weekend in Kyoto' } });
  assert.equal(refused.statusCode, 503);
  assert.equal(refused.json().error.code, 'GENERATOR_UNAVAILABLE');
});
