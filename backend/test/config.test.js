import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ConfigError, loadConfig } from '../src/config.js';

test('defaults are safe for local development', () => {
  const config = loadConfig({});
  assert.equal(config.port, 3000);
  assert.equal(config.host, '127.0.0.1');
  assert.equal(config.worldGenerator, 'template');
  assert.deepEqual(config.allowedOrigins, ['http://localhost:5173', 'http://127.0.0.1:5173']);
  assert.equal(config.terminal.maxSessionsPerIp, 3);
  assert.equal(config.terminal.maxSessionsTotal, 100);
  assert.equal(config.terminal.connectsPerMinute, 10);
  assert.equal(config.terminal.idleTimeoutMs, 15 * 60_000);
  assert.equal(config.status.intervalMs, 45 * 60_000);
  assert.ok(Object.isFrozen(config.terminal));
});

test('reads valid overrides', () => {
  const config = loadConfig({
    PORT: '8080',
    LOG_LEVEL: 'warn',
    TRUST_PROXY: 'true',
    ALLOWED_ORIGINS: 'https://bbs.example.com, https://www.example.com',
    WORLD_GENERATOR: 'unconfigured',
    STATUS_CHECK_ENABLED: 'false',
  });
  assert.equal(config.port, 8080);
  assert.equal(config.logLevel, 'warn');
  assert.equal(config.trustProxy, true);
  assert.deepEqual(config.allowedOrigins, ['https://bbs.example.com', 'https://www.example.com']);
  assert.equal(config.worldGenerator, 'unconfigured');
  assert.equal(config.status.enabled, false);
});

test('reports every invalid setting at once', () => {
  assert.throws(
    () => loadConfig({ PORT: 'abc', WORLD_GENERATOR: 'gpt', ALLOWED_ORIGINS: 'example.com', TRUST_PROXY: 'yes' }),
    (err) => {
      assert.ok(err instanceof ConfigError);
      assert.equal(err.problems.length, 4);
      assert.match(err.message, /PORT/);
      assert.match(err.message, /WORLD_GENERATOR/);
      return true;
    },
  );
});

test('rejects out-of-range limits', () => {
  assert.throws(() => loadConfig({ TERMINAL_MAX_SESSIONS_PER_IP: '0' }), /TERMINAL_MAX_SESSIONS_PER_IP/);
  assert.throws(() => loadConfig({ PORT: '70000' }), /PORT/);
});
