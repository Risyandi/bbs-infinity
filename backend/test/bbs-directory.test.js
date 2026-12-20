import assert from 'node:assert/strict';
import { test } from 'node:test';
import { loadBbsDirectoryFile } from '../src/adapters/persistence/json-bbs-directory.js';
import { createMemoryStatusStore } from '../src/adapters/persistence/memory-status-store.js';
import { countryOf, parseBbsDirectory } from '../src/domain/bbs.js';
import { buildServer } from '../src/server.js';
import { bbsEntry, sampleDirectory, testConfig } from './helpers.js';

const source = { files: ['a.txt'], edition: '2026-11', publisher: 'Test', url: 'https://example.com/' };

test('parseBbsDirectory keeps known fields and lowercases hosts', () => {
  const directory = parseBbsDirectory({
    source,
    entries: [{ ...bbsEntry({ telnet: { host: 'BBS.Example.COM', port: 23 } }), extra: 'dropped' }],
  });
  assert.equal(directory.entries[0].telnet.host, 'bbs.example.com');
  assert.equal('extra' in directory.entries[0], false);
  assert.ok(Object.isFrozen(directory.entries[0]));
});

test('parseBbsDirectory rejects bad hosts, ports, ids, and duplicates without echoing values', () => {
  assert.throws(
    () =>
      parseBbsDirectory({
        source,
        entries: [
          bbsEntry({ telnet: { host: 'evil host;rm -rf', port: 23 } }),
          bbsEntry({ id: 'ok-2', telnet: { host: 'ok.example', port: 70000 } }),
          bbsEntry({ id: 'Bad Id' }),
          bbsEntry({ id: 'dup' }),
          bbsEntry({ id: 'dup' }),
        ],
      }),
    (err) => {
      const message = /** @type {Error} */ (err).message;
      assert.match(message, /entries\[0\]\.telnet\.host/);
      assert.match(message, /entries\[1\]\.telnet\.port/);
      assert.match(message, /entries\[2\]\.id/);
      assert.match(message, /entries\[4\]\.id is a duplicate/);
      assert.doesNotMatch(message, /rm -rf/);
      return true;
    },
  );
});

test('countryOf reads the last part of the location', () => {
  assert.equal(countryOf(bbsEntry({ location: 'Rimini, Italy' })), 'Italy');
  assert.equal(countryOf(bbsEntry({ location: '' })), '');
});

test('the committed directory file loads and has every listed system', () => {
  const directory = loadBbsDirectoryFile();
  assert.equal(directory.entries.length, 1074);
  assert.equal(directory.source.edition, '2026-11');
});

/**
 * @param {import('../src/ports/status-store.js').StatusStore} [statuses]
 * @param {import('../src/domain/bbs.js').BbsDirectory} [bbsDirectory]
 */
function build(statuses, bbsDirectory = sampleDirectory()) {
  return buildServer({ config: testConfig(), bbsDirectory, statuses });
}

test('GET /api/bbs pages through entries with status', async (t) => {
  const app = build();
  t.after(() => app.close());
  const res = await app.inject({ url: '/api/bbs?pageSize=2&page=2' });
  assert.equal(res.statusCode, 200);
  const body = res.json();
  assert.equal(body.total, 3);
  assert.equal(body.page, 2);
  assert.deepEqual(body.items.map((/** @type {any} */ item) => item.id), ['gamma-bbs']);
  assert.deepEqual(body.items[0].status, { state: 'unknown', checkedAt: null });
  assert.equal('description' in body.items[0], false);
});

test('GET /api/bbs filters by text, software, country, new, and status', async (t) => {
  const statuses = createMemoryStatusStore();
  statuses.set('beta-bbs', { state: 'online', checkedAt: '2026-11-01T00:00:00.000Z' });
  const app = build(statuses);
  t.after(() => app.close());
  /** @param {string} query */
  const ids = async (query) =>
    (await app.inject({ url: `/api/bbs?${query}` })).json().items.map((/** @type {any} */ i) => i.id);

  assert.deepEqual(await ids('q=GAMMA.example'), ['gamma-bbs']);
  assert.deepEqual(await ids('software=synchronet'), ['alpha-bbs']);
  assert.deepEqual(await ids('country=spain'), ['beta-bbs']);
  assert.deepEqual(await ids('isNew=true'), ['beta-bbs']);
  assert.deepEqual(await ids('status=online'), ['beta-bbs']);
  assert.deepEqual(await ids('status=offline'), []);
  assert.deepEqual(await ids('status=unknown'), ['alpha-bbs', 'gamma-bbs']);
});

test('GET /api/bbs sorts stably before pagination', async (t) => {
  const directory = parseBbsDirectory({
    source,
    entries: [
      bbsEntry({ id: 'zulu', name: 'Zulu', lastUpdated: '2026-01-01' }),
      bbsEntry({ id: 'alpha-first', name: 'Alpha', lastUpdated: '2026-03-01' }),
      bbsEntry({ id: 'bravo', name: 'Bravo', lastUpdated: null }),
      bbsEntry({ id: 'alpha-second', name: 'alpha', lastUpdated: '2026-03-01' }),
    ],
  });
  const statuses = createMemoryStatusStore();
  statuses.set('zulu', { state: 'offline', checkedAt: '2026-03-02T00:00:00.000Z' });
  statuses.set('alpha-first', { state: 'online', checkedAt: '2026-03-02T00:00:00.000Z' });
  statuses.set('alpha-second', { state: 'online', checkedAt: '2026-03-02T00:00:00.000Z' });
  const app = build(statuses, directory);
  t.after(() => app.close());

  /** @param {string} query */
  const ids = async (query) => {
    const response = await app.inject({ url: `/api/bbs?${query}` });
    assert.equal(response.statusCode, 200, query);
    return response.json().items.map((/** @type {any} */ item) => item.id);
  };

  assert.deepEqual(await ids('sort=directory'), ['zulu', 'alpha-first', 'bravo', 'alpha-second']);
  assert.deepEqual(await ids('sort=name'), ['alpha-first', 'alpha-second', 'bravo', 'zulu']);
  assert.deepEqual(await ids('sort=updated'), ['alpha-first', 'alpha-second', 'zulu', 'bravo']);
  assert.deepEqual(await ids('sort=status'), ['alpha-first', 'alpha-second', 'bravo', 'zulu']);
  assert.deepEqual(await ids('status=online&sort=name&pageSize=1&page=2'), ['alpha-second']);
});

test('GET /api/bbs rejects invalid queries', async (t) => {
  const app = build();
  t.after(() => app.close());
  for (const query of ['pageSize=1000', 'page=0', 'status=maybe', 'sort=maybe', `q=${'x'.repeat(101)}`]) {
    const res = await app.inject({ url: `/api/bbs?${query}` });
    assert.equal(res.statusCode, 400, query);
    assert.equal(res.json().error.code, 'VALIDATION_ERROR');
  }
});

test('GET /api/bbs/:id returns details, 404 for unknown, 400 for bad ids', async (t) => {
  const app = build();
  t.after(() => app.close());
  const res = await app.inject({ url: '/api/bbs/alpha-bbs' });
  assert.equal(res.statusCode, 200);
  assert.equal(res.json().description, 'A test board.');
  assert.equal('ssh' in res.json(), false);

  const missing = await app.inject({ url: '/api/bbs/nope' });
  assert.equal(missing.statusCode, 404);
  assert.equal(missing.json().error.code, 'BBS_NOT_FOUND');

  assert.equal((await app.inject({ url: '/api/bbs/Bad_Id' })).statusCode, 400);
});

test('GET /api/bbs/facets counts software and countries', async (t) => {
  const app = build();
  t.after(() => app.close());
  const body = (await app.inject({ url: '/api/bbs/facets' })).json();
  assert.equal(body.total, 3);
  assert.equal(body.source.edition, '2026-11');
  assert.deepEqual(body.software[0], { value: 'Mystic', count: 2 });
  assert.deepEqual(body.countries, [
    { value: 'USA', count: 2 },
    { value: 'Spain', count: 1 },
  ]);
});
