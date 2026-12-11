import { BlockList, isIP } from 'node:net';

/**
 * Address ranges the server must never connect to on a visitor's behalf:
 * private networks, loopback, link-local, carrier-grade NAT, documentation,
 * multicast, and other reserved ranges. Blocking them prevents SSRF through
 * a listing whose hostname points at an internal address.
 */
const BLOCKED_IPV4 = [
  ['0.0.0.0', 8],
  ['10.0.0.0', 8],
  ['100.64.0.0', 10],
  ['127.0.0.0', 8],
  ['169.254.0.0', 16],
  ['172.16.0.0', 12],
  ['192.0.0.0', 24],
  ['192.0.2.0', 24],
  ['192.88.99.0', 24],
  ['192.168.0.0', 16],
  ['198.18.0.0', 15],
  ['198.51.100.0', 24],
  ['203.0.113.0', 24],
  ['224.0.0.0', 4],
  ['240.0.0.0', 4],
];

const BLOCKED_IPV6 = [
  ['::', 128],
  ['::1', 128],
  ['64:ff9b::', 96], // NAT64 can reach any IPv4 address, including private ones.
  ['100::', 64],
  ['2001::', 32], // Teredo
  ['2001:db8::', 32],
  ['2002::', 16], // 6to4 can embed a private IPv4 address.
  ['fc00::', 7],
  ['fe80::', 10],
  ['ff00::', 8],
];

const blockList = new BlockList();
for (const [network, prefix] of BLOCKED_IPV4) blockList.addSubnet(network, Number(prefix), 'ipv4');
for (const [network, prefix] of BLOCKED_IPV6) blockList.addSubnet(network, Number(prefix), 'ipv6');

/**
 * @param {string} address An IP address literal.
 * @returns {boolean} True only for a valid, publicly routable address.
 */
export function isPublicAddress(address) {
  const family = isIP(address);
  if (family === 0) return false;
  if (family === 4) return !blockList.check(address, 'ipv4');
  // An IPv4-mapped IPv6 address (::ffff:a.b.c.d) is judged by its IPv4 part.
  // BlockList is not used for this range because it also matches plain IPv4 addresses.
  const mapped = toMappedIpv4(address);
  if (mapped !== null) return !blockList.check(mapped, 'ipv4');
  return !blockList.check(address, 'ipv6');
}

/**
 * @param {string} address IPv6 literal.
 * @returns {string | null} The embedded IPv4 address, or null when the address is not IPv4-mapped.
 */
function toMappedIpv4(address) {
  // The URL parser canonicalizes IPv6, so every spelling of ::ffff:a.b.c.d becomes [::ffff:xxxx:xxxx].
  const match = new URL(`http://[${address}]`).hostname.match(/^\[::ffff:([0-9a-f]{1,4}):([0-9a-f]{1,4})\]$/);
  if (!match) return null;
  const high = parseInt(match[1], 16);
  const low = parseInt(match[2], 16);
  return `${high >> 8}.${high & 0xff}.${low >> 8}.${low & 0xff}`;
}
