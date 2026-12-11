import { connect as netConnect } from 'node:net';
import { NetworkError, resolvePublicAddress } from '../net/resolve-public-address.js';
import { createTelnetCodec } from './telnet-codec.js';

const KEEPALIVE_MS = 60_000;

/**
 * @typedef {import('../../ports/terminal-connector.js').TerminalConnector} TerminalConnector
 * @typedef {import('../../ports/terminal-connector.js').TerminalConnection} TerminalConnection
 */

/**
 * Telnet over TCP with `node:net`. Telnet commands are handled here, so callers
 * only see clean output bytes.
 * @param {{
 *   resolve?: (host: string) => Promise<{ address: string }>,
 *   terminal?: { termType: string, cols: number, rows: number }
 * }} [options] `resolve` decides which addresses are allowed. Tests inject one for localhost.
 * @returns {TerminalConnector}
 */
export function createNetTelnetConnector({
  resolve = (host) => resolvePublicAddress(host),
  terminal = { termType: 'ANSI', cols: 80, rows: 25 },
} = {}) {
  return {
    connect(endpoint, { timeoutMs }) {
      return new Promise((resolvePromise, reject) => {
        /** @type {import('node:net').Socket | null} */
        let socket = null;
        let settled = false;

        /** @param {NetworkError} error */
        const fail = (error) => {
          if (settled) return;
          settled = true;
          clearTimeout(timer);
          socket?.destroy();
          reject(error);
        };
        const timer = setTimeout(
          () => fail(new NetworkError('CONNECT_TIMEOUT', 'The BBS did not answer in time.')),
          timeoutMs,
        );

        resolve(endpoint.host).then(
          ({ address }) => {
            if (settled) return;
            const tcp = netConnect({ host: address, port: endpoint.port });
            socket = tcp;
            const onError = () => fail(new NetworkError('HOST_UNREACHABLE', 'The BBS refused or dropped the connection.'));
            tcp.once('error', onError);
            tcp.once('connect', () => {
              if (settled) return;
              settled = true;
              clearTimeout(timer);
              tcp.removeListener('error', onError);
              resolvePromise(wrapSocket(tcp, createTelnetCodec(terminal)));
            });
          },
          (err) => fail(err instanceof NetworkError ? err : new NetworkError('HOST_UNREACHABLE', 'Lookup failed.')),
        );
      });
    },
  };
}

/**
 * @param {import('node:net').Socket} socket A connected socket.
 * @param {ReturnType<typeof createTelnetCodec>} codec
 * @returns {TerminalConnection}
 */
function wrapSocket(socket, codec) {
  socket.setNoDelay(true);
  socket.setKeepAlive(true, KEEPALIVE_MS);
  // Errors are followed by 'close', which is what callers act on.
  socket.on('error', () => {});

  return {
    write(bytes) {
      if (!socket.destroyed) socket.write(codec.encode(bytes));
    },
    onData(listener) {
      // Reading starts only once a listener exists, so no output is lost.
      socket.on('data', (chunk) => {
        const { data, replies } = codec.decode(chunk);
        if (replies.length > 0 && !socket.destroyed) socket.write(replies);
        if (data.length > 0) listener(data);
      });
    },
    onClose(listener) {
      socket.once('close', () => listener());
    },
    pause: () => socket.pause(),
    resume: () => socket.resume(),
    close: () => socket.destroy(),
  };
}
