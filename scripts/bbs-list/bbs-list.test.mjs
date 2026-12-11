import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { buildDirectory, uniqueSlug } from './build-directory.mjs';
import { cleanDescription, parseAddress, parseDate, parseFullList } from './parse-full-list.mjs';
import { parseSyncterm } from './parse-syncterm.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const SEP = '-'.repeat(74);

/** Fixture in the same layout as full_Nov_26.txt, with CRLF line endings. */
const FULL_FIXTURE = [
  '              The BBS Corner TELNET BBS GUIDE - November 2026',
  '                          Telnet: sbbs.dmine.net:24',
  '* = NEW listing since last edition',
  SEP,
  '',
  '   0XDECAFBAD BBS',
  '   Last Updated: March 22, 2025 ',
  '',
  '   Telnet: bbs.decafbad.com:6523',
  '      SSH: ',
  '      WEB: ',
  '    Email: ',
  ' Location: Seattle, WA, USA',
  '  Dial-Up: ',
  ' Software: Synchronet          Total Nodes:       Login: NEW',
  '',
  SEP,
  '',
  ' * 4 WHEEL HAM BBS',
  '   Last Updated: June 8, 2018 ',
  '',
  '   Telnet: BBS.4wheelham.com',
  '      SSH: new:secret@bbs.4wheelham.com:2222',
  '      WEB: 4wheelham.com',
  '    Email: ',
  ' Location: Rimini, , Italy',
  '  Dial-Up: ',
  ' Software: Mystic BBS          Total Nodes: -     Login: Desired Handle',
  '',
  'Line one &amp; more.\u00a0',
  '',
  '',
  '',
  '   Telnet: in.description:99',
  '&nbsp;',
  SEP,
  '',
  '   20 FOR BEERS BBS',
  '   Last Updated: Someday',
  '   Telnet: 20forbeers.com:1337',
  '      SSH: :1338',
  ' Location: Portland, OR, USA',
  ' Software: Mystic              Total Nodes: 19    Login: ',
  SEP,
  ' ',
  'Added in the past 30 days: 1',
  'TOTAL SYSTEMS LISTED     : 3',
  ' ',
  '[END OF LIST]',
].join('\r\n');

test('parseFullList reads records, skips the header, and checks the footer', () => {
  const result = parseFullList(FULL_FIXTURE);
  assert.equal(result.records.length, 3);
  assert.equal(result.declaredTotal, 3);
  assert.equal(result.edition, '2026-11');
  assert.deepEqual(result.warnings, []);

  const [first, second, third] = result.records;
  assert.deepEqual(first, {
    name: '0XDECAFBAD BBS',
    isNew: false,
    lastUpdated: '2025-03-22',
    telnet: { host: 'bbs.decafbad.com', port: 6523 },
    ssh: null,
    web: '',
    location: 'Seattle, WA, USA',
    software: 'Synchronet',
    nodes: '',
    login: 'NEW',
    description: '',
  });

  assert.equal(second.name, '4 WHEEL HAM BBS');
  assert.equal(second.isNew, true);
  assert.deepEqual(second.telnet, { host: 'bbs.4wheelham.com', port: 23 }, 'port defaults to 23');
  assert.deepEqual(second.ssh, { host: 'bbs.4wheelham.com', port: 2222, user: 'new' }, 'password is dropped');
  assert.equal(second.location, 'Rimini, Italy');
  assert.equal(second.software, 'Mystic BBS');
  assert.equal(second.nodes, '-');
  assert.equal(second.login, 'Desired Handle');
  assert.equal(second.description, 'Line one & more.\n\n   Telnet: in.description:99');

  assert.equal(third.lastUpdated, null);
  assert.deepEqual(third.ssh, { host: '20forbeers.com', port: 1338 }, '":port" reuses the telnet host');
});

test('address, date, and description helpers', () => {
  assert.deepEqual(parseAddress('host.example:2323', 23), { host: 'host.example', port: 2323 });
  assert.equal(parseAddress('bad host', 23), null);
  assert.equal(parseAddress('host:99999', 23), null);
  assert.equal(parseDate('December 1, 1998'), '1998-12-01');
  assert.equal(parseDate('Smarch 1, 1998'), null);
  assert.equal(cleanDescription(['a&#33;', '&lt;b&gt;', '&unknown;']), 'a!\n<b>\n&unknown;');
});

test('parseSyncterm reads sections, skips the defaults block, and tolerates padding', () => {
  const entries = parseSyncterm(
    [
      '\tPort           =23',
      '\tConnectionType =Telnet',
      '[0xDECAFBAD BBS]',
      '        Address        =bbs.decafbad.com',
      '        Port           =6523',
      '        ConnectionType =Telnet',
      '        NoStatus       =true',
      '        NoStatus       =true',
      '[20 For Beers BBS (SSH)]',
      '        Address        =20forbeers.com',
      '        Port           =1338',
      '        ConnectionType =SSH',
    ].join('\r\n'),
  );
  assert.deepEqual(entries, [
    { name: '0xDECAFBAD BBS', host: 'bbs.decafbad.com', port: 6523, connectionType: 'Telnet' },
    { name: '20 For Beers BBS (SSH)', host: '20forbeers.com', port: 1338, connectionType: 'SSH' },
  ]);
});

test('buildDirectory takes original-case names from SyncTERM and makes unique slugs', () => {
  const { records } = parseFullList(FULL_FIXTURE);
  const { directory, warnings } = buildDirectory({
    records,
    syncterm: [
      { name: '0xDECAFBAD BBS', host: 'bbs.decafbad.com', port: 6523, connectionType: 'Telnet' },
      { name: '4 Wheel Ham BBS', host: 'bbs.4wheelham.com', port: 23, connectionType: 'Telnet' },
    ],
    source: { files: ['f'], edition: '2026-11', publisher: 'p', url: 'u' },
  });
  const entries = /** @type {any[]} */ (directory.entries);
  assert.deepEqual(entries.map((e) => [e.id, e.name]), [
    ['0xdecafbad-bbs', '0xDECAFBAD BBS'],
    ['4-wheel-ham-bbs', '4 Wheel Ham BBS'],
    ['20-for-beers-bbs', '20 FOR BEERS BBS'],
  ]);
  assert.deepEqual(warnings, ['20 FOR BEERS BBS: no SyncTERM match, kept the uppercase name']);

  const used = new Set();
  assert.equal(uniqueSlug('Café BBS!', used), 'cafe-bbs');
  assert.equal(uniqueSlug('Cafe BBS', used), 'cafe-bbs-2');
  assert.equal(uniqueSlug('***', used), 'bbs');
});

test('the real November 2026 list parses to its declared 1,074 systems', () => {
  const text = readFileSync(join(root, 'bulletin-board-system', 'full_Nov_26.txt'), 'utf8');
  const result = parseFullList(text);
  assert.equal(result.declaredTotal, 1074);
  assert.equal(result.records.length, 1074);
  // The header names the guide's own BBS twice. Only its real listing counts.
  const dmine = result.records.filter((r) => r.telnet.host === 'sbbs.dmine.net' && r.telnet.port === 24);
  assert.equal(dmine.length, 1);
});
