import { lookup as dnsLookup } from 'node:dns/promises';
import { isIP } from 'node:net';
import { isPublicAddress } from './address-guard.js';

/**
 * @typedef {{ address: string, family: number }} ResolvedAddress
 * @typedef {(host: string, options: { all: true }) => Promise<ResolvedAddress[]>} Lookup
 */

export class NetworkError extends Error {
  /**
   * @param {'ADDRESS_BLOCKED' | 'CONNECT_TIMEOUT' | 'HOST_UNREACHABLE'} code
   * @param {string} message
   */
  constructor(code, message) {
    super(message);
    this.name = 'NetworkError';
    this.code = code;
  }
}

/**
 * Resolves a hostname to one public IP address. Callers connect to the returned
 * address, not the hostname, so DNS cannot change the target after the check.
 * IPv4 is preferred because many listed systems have no working IPv6.
 * @param {string} host
 * @param {{ lookup?: Lookup, isAllowed?: (address: string) => boolean }} [options]
 * @returns {Promise<ResolvedAddress>}
 * @throws {NetworkError} ADDRESS_BLOCKED or HOST_UNREACHABLE.
 */
export async function resolvePublicAddress(host, { lookup = dnsLookup, isAllowed = isPublicAddress } = {}) {
  /** @type {ResolvedAddress[]} */
  let addresses;
  const family = isIP(host);
  if (family !== 0) {
    addresses = [{ address: host, family }];
  } else {
    try {
      addresses = await lookup(host, { all: true });
    } catch {
      throw new NetworkError('HOST_UNREACHABLE', 'The BBS hostname could not be resolved.');
    }
  }

  const allowed = addresses.filter((entry) => isAllowed(entry.address)).sort((a, b) => a.family - b.family);
  if (allowed.length === 0) {
    throw new NetworkError('ADDRESS_BLOCKED', 'The BBS address is not a public internet address.');
  }
  return allowed[0];
}
