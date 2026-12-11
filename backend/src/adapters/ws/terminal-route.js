import { bbsIdParams } from '../http/bbs-schemas.js';

/**
 * WebSocket close codes sent to the browser, one per reason a session can
 * fail to open or end. The frontend maps the same codes to messages.
 */
export const CLOSE_CODES = Object.freeze({
  TOO_MANY_SESSIONS: 4001,
  RATE_LIMITED: 4002,
  ORIGIN_REJECTED: 4003,
  BBS_NOT_FOUND: 4004,
  ADDRESS_BLOCKED: 4005,
  CONNECT_TIMEOUT: 4006,
  HOST_UNREACHABLE: 4007,
  IDLE_TIMEOUT: 4008,
  SESSION_LIMIT: 4009,
  REMOTE_CLOSED: 4010,
  SERVER_SHUTDOWN: 4011,
  SERVER_BUSY: 4012,
});
const INTERNAL_ERROR = 1011;

/** Pause the BBS socket when this much output waits for a slow browser. */
const HIGH_WATER_BYTES = 1024 * 1024;
const LOW_WATER_BYTES = 256 * 1024;

/**
 * @typedef {import('../../application/terminal-sessions.js').TerminalSession} TerminalSession
 * @typedef {{ open: (bbsId: string, clientIp: string) => Promise<TerminalSession> }} SessionOpener
 */

/**
 * Registers GET /api/bbs/:id/terminal as a WebSocket endpoint.
 * Protocol: binary frames carry raw terminal bytes both ways. The server sends one
 * text frame, {"type":"connected"}, when the BBS answers. A session ends with a
 * close code from CLOSE_CODES. Text frames from the browser are ignored.
 * @param {import('fastify').FastifyInstance} app
 * @param {{ sessions: SessionOpener, allowedOrigins: readonly string[] }} options
 */
export function registerTerminalRoute(app, { sessions, allowedOrigins }) {
  const origins = new Set(allowedOrigins);

  app.get(
    '/api/bbs/:id/terminal',
    // Attempts are limited per IP by the session use case, which can answer
    // with a close code. A plain HTTP 429 would only show as a failed handshake.
    { websocket: true, schema: { params: bbsIdParams }, config: { rateLimit: false } },
    async (socket, request) => {
      const closeWith = (/** @type {string} */ reason) => {
        if (socket.readyState === socket.OPEN || socket.readyState === socket.CONNECTING) {
          socket.close(CLOSE_CODES[/** @type {keyof typeof CLOSE_CODES} */ (reason)] ?? INTERNAL_ERROR, reason);
        }
      };

      // CORS does not apply to WebSockets, so the origin is checked here.
      if (!origins.has(request.headers.origin ?? '')) {
        request.log.info({ origin: request.headers.origin }, 'terminal origin rejected');
        closeWith('ORIGIN_REJECTED');
        return;
      }

      let clientGone = false;
      socket.once('close', () => {
        clientGone = true;
      });

      const { id } = /** @type {{ id: string }} */ (request.params);
      /** @type {TerminalSession} */
      let session;
      try {
        session = await sessions.open(id, request.ip ?? 'unknown');
      } catch (err) {
        const code = /** @type {{ code?: string }} */ (err)?.code ?? 'INTERNAL_ERROR';
        if (!(code in CLOSE_CODES)) request.log.error(err);
        else request.log.info({ bbs: id, reason: code }, 'terminal session refused');
        closeWith(code);
        return;
      }

      if (clientGone) {
        session.close('CLIENT_CLOSED');
        return;
      }

      request.log.info({ bbs: id }, 'terminal session opened');
      socket.send(JSON.stringify({ type: 'connected', bbs: session.bbs }));
      pipeSession(socket, session);
      session.onEnd((reason) => {
        request.log.info({ bbs: id, reason }, 'terminal session ended');
        closeWith(reason);
      });
      socket.once('close', () => session.close('CLIENT_CLOSED'));
    },
  );
}

/**
 * Moves bytes between the browser and the BBS, pausing the BBS when the browser falls behind.
 * @param {import('ws').WebSocket} socket
 * @param {TerminalSession} session
 */
function pipeSession(socket, session) {
  let paused = false;

  session.onData((bytes) => {
    if (socket.readyState !== socket.OPEN) return;
    socket.send(bytes, { binary: true }, () => {
      if (paused && socket.bufferedAmount < LOW_WATER_BYTES) {
        paused = false;
        session.resume();
      }
    });
    if (!paused && socket.bufferedAmount > HIGH_WATER_BYTES) {
      paused = true;
      session.pause();
    }
  });

  socket.on('message', (data, isBinary) => {
    if (!isBinary) return;
    const buffers = Array.isArray(data) ? data : [Buffer.from(/** @type {ArrayBuffer | Buffer} */ (data))];
    for (const buffer of buffers) session.write(new Uint8Array(buffer.buffer, buffer.byteOffset, buffer.byteLength));
  });
}
