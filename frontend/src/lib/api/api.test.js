import { describe, expect, it, vi } from 'vitest';
import { ApiError, getBbs, listBbs } from './client.js';
import { openTerminalSocket, terminalSocketUrl } from './terminal-socket.js';

/** @param {unknown} body @param {number} [status] */
function fakeFetch(body, status = 200) {
	return vi.fn(async () => new Response(JSON.stringify(body), { status }));
}

describe('directory client', () => {
	it('sends only non-empty filters', async () => {
		const fetchFn = fakeFetch({ items: [], total: 0, page: 1, pageSize: 25 });
		await listBbs(/** @type {any} */ (fetchFn), { q: 'mystic', software: '', isNew: false, status: 'online', page: 2 });
		expect(fetchFn).toHaveBeenCalledWith('/api/bbs?q=mystic&status=online&page=2', undefined);
	});

	it('encodes ids and raises ApiError with the backend code', async () => {
		const fetchFn = fakeFetch({ error: { code: 'BBS_NOT_FOUND', message: 'No BBS' } }, 404);
		await expect(getBbs(/** @type {any} */ (fetchFn), 'a/b')).rejects.toMatchObject({
			status: 404,
			code: 'BBS_NOT_FOUND'
		});
		expect(fetchFn).toHaveBeenCalledWith('/api/bbs/a%2Fb', undefined);
	});

	it('reports network failures as NETWORK_ERROR', async () => {
		const fetchFn = vi.fn(async () => {
			throw new TypeError('offline');
		});
		const error = await listBbs(/** @type {any} */ (fetchFn), {}).catch((err) => err);
		expect(error).toBeInstanceOf(ApiError);
		expect(error.code).toBe('NETWORK_ERROR');
	});
});

/** Minimal stand-in for the browser WebSocket. */
class FakeWebSocket {
	static CONNECTING = 0;
	static OPEN = 1;
	/** @type {FakeWebSocket[]} */
	static instances = [];

	/** @param {string} url */
	constructor(url) {
		this.url = url;
		this.readyState = FakeWebSocket.CONNECTING;
		this.binaryType = 'blob';
		/** @type {unknown[]} */
		this.sent = [];
		/** @type {number | null} */
		this.closedWith = null;
		/** @type {((event: { data: unknown }) => void) | null} */
		this.onmessage = null;
		/** @type {((event: { code: number }) => void) | null} */
		this.onclose = null;
		FakeWebSocket.instances.push(this);
	}
	/** @param {unknown} data */
	send(data) {
		this.sent.push(data);
	}
	/** @param {number} code */
	close(code) {
		this.closedWith = code;
	}
}

describe('terminal socket', () => {
	it('builds ws and wss URLs for the current page', () => {
		expect(terminalSocketUrl({ protocol: 'http:', host: 'localhost:5173' }, 'alpha-bbs')).toBe(
			'ws://localhost:5173/api/bbs/alpha-bbs/terminal'
		);
		expect(terminalSocketUrl({ protocol: 'https:', host: 'bbs.example' }, 'a b')).toBe(
			'wss://bbs.example/api/bbs/a%20b/terminal'
		);
	});

	it('routes control events, binary output, and close codes', () => {
		const onConnected = vi.fn();
		const onData = vi.fn();
		const onClose = vi.fn();
		const socket = openTerminalSocket(
			'alpha-bbs',
			{ onConnected, onData, onClose },
			{ WebSocketImpl: /** @type {any} */ (FakeWebSocket), location: { protocol: 'http:', host: 'h' } }
		);
		const ws = /** @type {FakeWebSocket} */ (FakeWebSocket.instances.at(-1));
		expect(ws.binaryType).toBe('arraybuffer');

		socket.send(new Uint8Array([65]));
		// Nothing is sent before the socket opens.
		expect(ws.sent).toEqual([]);

		ws.readyState = FakeWebSocket.OPEN;
		ws.onmessage?.({ data: '{"type":"connected"}' });
		ws.onmessage?.({ data: 'not json' });
		ws.onmessage?.({ data: new Uint8Array([72, 105]).buffer });
		socket.send(new Uint8Array([65]));
		socket.close();
		ws.onclose?.({ code: 4010 });

		expect(onConnected).toHaveBeenCalledTimes(1);
		expect([...onData.mock.calls[0][0]]).toEqual([72, 105]);
		expect(ws.sent).toHaveLength(1);
		expect(ws.closedWith).toBe(1000);
		expect(onClose).toHaveBeenCalledWith(4010);
	});
});
