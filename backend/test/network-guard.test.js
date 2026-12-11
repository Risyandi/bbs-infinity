import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isPublicAddress } from '../src/adapters/net/address-guard.js';
import { resolvePublicAddress } from '../src/adapters/net/resolve-public-address.js';

test('blocks private, loopback, link-local, CGNAT, and reserved addresses', () => {
  for (const address of [
    '127.0.0.1',
    '10.1.2.3',
    '172.16.0.1',
    '192.168.1.1',
    '169.254.169.254',
    '100.64.0.1',
    '0.0.0.0',
    '224.0.0.1',
    '255.255.255.255',
    '::1',
    '::',
    'fe80::1',
    'fd00::1',
    '::ffff:127.0.0.1',
    '::ffff:7f00:1',
    '0:0:0:0:0:ffff:a00:1',
    '64:ff9b::7f00:1',
    '2002:7f00:1::',
  ]) {
    assert.equal(isPublicAddress(address), false, address);
  }
});

test('allows public addresses and rejects non-addresses', () => {
  assert.equal(isPublicAddress('8.8.8.8'), true);
  assert.equal(isPublicAddress('67.205.168.255'), true);
  assert.equal(isPublicAddress('2606:4700:4700::1111'), true);
  assert.equal(isPublicAddress('::ffff:8.8.8.8'), true);
  assert.equal(isPublicAddress('example.com'), false);
});

test('resolvePublicAddress prefers a public IPv4 address', async () => {
  const lookup = async () => [
    { address: '2606:4700:4700::1111', family: 6 },
    { address: '10.0.0.5', family: 4 },
    { address: '1.1.1.1', family: 4 },
  ];
  assert.deepEqual(await resolvePublicAddress('bbs.example', { lookup }), { address: '1.1.1.1', family: 4 });
});

test('resolvePublicAddress refuses hosts that only resolve to private addresses', async () => {
  const lookup = async () => [{ address: '192.168.0.10', family: 4 }];
  await assert.rejects(resolvePublicAddress('internal.example', { lookup }), { code: 'ADDRESS_BLOCKED' });
  await assert.rejects(resolvePublicAddress('127.0.0.1'), { code: 'ADDRESS_BLOCKED' });
});

test('resolvePublicAddress reports lookup failures as HOST_UNREACHABLE', async () => {
  const lookup = async () => {
    throw Object.assign(new Error('getaddrinfo ENOTFOUND'), { code: 'ENOTFOUND' });
  };
  await assert.rejects(resolvePublicAddress('gone.example', { lookup }), { code: 'HOST_UNREACHABLE' });
});
