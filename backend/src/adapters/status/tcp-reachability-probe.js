import { connect as netConnect } from 'node:net';
import { resolvePublicAddress } from '../net/resolve-public-address.js';

/**
 * Checks reachability with a plain TCP connect, then closes at once. It sends
 * no data, so the BBS sees only a short connection. Same address rules as the bridge.
 * @param {{
 *   timeoutMs: number,
 *   resolve?: (host: string) => Promise<{ address: string }>
 * }} options
 * @returns {import('../../ports/status-store.js').ReachabilityProbe}
 */
export function createTcpReachabilityProbe({ timeoutMs, resolve = (host) => resolvePublicAddress(host) }) {
  return {
    async isReachable(endpoint) {
      let address;
      try {
        ({ address } = await resolve(endpoint.host));
      } catch {
        return false;
      }
      return new Promise((done) => {
        const socket = netConnect({ host: address, port: endpoint.port });
        const finish = (/** @type {boolean} */ reachable) => {
          socket.destroy();
          done(reachable);
        };
        socket.setTimeout(timeoutMs, () => finish(false));
        socket.once('connect', () => finish(true));
        socket.once('error', () => finish(false));
      });
    },
  };
}
