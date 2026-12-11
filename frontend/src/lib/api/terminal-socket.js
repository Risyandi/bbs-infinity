/**
 * WebSocket client for the backend telnet bridge. This and client.js are the
 * only modules that talk to the backend.
 *
 * Protocol (see backend/src/adapters/ws/terminal-route.js):
 * - Binary frames carry raw terminal bytes in both directions.
 * - The server sends one text frame, {"type":"connected"}, when the BBS answers.
 * - The session ends with a close code that describes why.
 */

/**
 * @param {{ protocol: string, host: string }} location
 * @param {string} bbsId
 * @returns {string}
 */
export function terminalSocketUrl(location, bbsId) {
	const scheme = location.protocol === 'https:' ? 'wss' : 'ws';
	return `${scheme}://${location.host}/api/bbs/${encodeURIComponent(bbsId)}/terminal`;
}

/**
 * @typedef {Object} TerminalSocketHandlers
 * @property {() => void} onConnected The BBS answered.
 * @property {(bytes: Uint8Array) => void} onData Output from the BBS.
 * @property {(code: number) => void} onClose Called once.
 */

/**
 * @param {string} bbsId
 * @param {TerminalSocketHandlers} handlers
 * @param {{ WebSocketImpl?: typeof WebSocket, location?: { protocol: string, host: string } }} [env]
 *   Injected in tests. Defaults to the browser's WebSocket and location.
 * @returns {{ send: (bytes: Uint8Array<ArrayBuffer>) => void, close: () => void }}
 */
export function openTerminalSocket(bbsId, handlers, env = {}) {
	const WebSocketImpl = env.WebSocketImpl ?? WebSocket;
	const socket = new WebSocketImpl(terminalSocketUrl(env.location ?? window.location, bbsId));
	socket.binaryType = 'arraybuffer';

	socket.onmessage = (event) => {
		if (typeof event.data === 'string') {
			if (parseControl(event.data)?.type === 'connected') handlers.onConnected();
			return;
		}
		handlers.onData(new Uint8Array(event.data));
	};
	socket.onclose = (event) => handlers.onClose(event.code);

	return {
		send(bytes) {
			if (socket.readyState === WebSocketImpl.OPEN) socket.send(bytes);
		},
		close() {
			if (socket.readyState === WebSocketImpl.CONNECTING || socket.readyState === WebSocketImpl.OPEN) {
				socket.close(1000);
			}
		}
	};
}

/**
 * @param {string} text
 * @returns {{ type?: string } | null}
 */
function parseControl(text) {
	try {
		return JSON.parse(text);
	} catch {
		return null;
	}
}
