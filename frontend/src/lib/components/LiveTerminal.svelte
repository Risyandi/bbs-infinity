<script>
	import '@xterm/xterm/css/xterm.css';
	import { onMount } from 'svelte';
	import { openTerminalSocket } from '#lib/api/terminal-socket.js';
	import { decodeCp437, encodeCp437 } from '#lib/domain/cp437.js';
	import {
		describeClose,
		initialSession,
		reduceSession,
		translateInput
	} from '#lib/domain/terminal-session.js';
	import { SCREEN, vgaTheme } from '#lib/domain/vga-theme.js';

	/** @type {{ bbs: { id: string, name: string } }} */
	let { bbs } = $props();

	/** The VGA font is 8x16, so one cell is half as wide as the font size. */
	const CELL_WIDTH_RATIO = 0.5;
	const FONT_MIN = 8;
	const FONT_MAX = 32;
	const FONT_FAMILY = '"IBM VGA", ui-monospace, monospace';

	/** @type {HTMLDivElement} */
	let screen;
	/** @type {HTMLDivElement} */
	let frame;
	/** @type {HTMLButtonElement | undefined} */
	let connectButton = $state();

	let session = $state(initialSession);
	/** @type {'cp437' | 'utf-8'} */
	let encoding = $state('cp437');
	/** @type {import('#lib/domain/terminal-session.js').BackspaceMode} */
	let backspace = $state('ctrl-h');

	/** @type {import('@xterm/xterm').Terminal | null} */
	let term = null;
	/** @type {ReturnType<typeof openTerminalSocket> | null} */
	let socket = null;
	let utf8 = new TextDecoder('utf-8');
	const encoder = new TextEncoder();

	let busy = $derived(session.phase === 'connecting' || session.phase === 'connected');
	let statusText = $derived(
		session.phase === 'connecting'
			? `Connecting to ${bbs.name}…`
			: session.phase === 'connected'
				? `Connected to ${bbs.name}. Press Ctrl+] to leave the terminal with the keyboard.`
				: session.phase === 'closed'
					? describeClose(session.closeCode)
					: 'Loading terminal…'
	);

	/** @param {import('#lib/domain/terminal-session.js').SessionEvent} event */
	function dispatch(event) {
		session = reduceSession(session, event);
	}

	function connect() {
		if (!term || busy) return;
		dispatch({ type: 'connect' });
		term.reset();
		utf8 = new TextDecoder('utf-8');
		const opened = openTerminalSocket(bbs.id, {
			onConnected: () => {
				dispatch({ type: 'connected' });
				term?.focus();
			},
			onData: (bytes) => {
				term?.write(encoding === 'cp437' ? decodeCp437(bytes) : utf8.decode(bytes, { stream: true }));
			},
			onClose: (code) => {
				if (socket === opened) socket = null;
				dispatch({ type: 'closed', code });
				term?.write(`\r\n\x1b[0;33m*** ${describeClose(code)}\x1b[0m\r\n`);
			}
		});
		socket = opened;
	}

	function disconnect() {
		socket?.close();
	}

	/** @param {string} data */
	function sendInput(data) {
		const text = translateInput(data, { backspace });
		socket?.send(encoding === 'cp437' ? encodeCp437(text) : encoder.encode(text));
	}

	/** Scales the font so 80 columns fill the frame width. */
	function fitFont() {
		if (!term) return;
		// Leave room for the frame padding and the scrollbar.
		const width = frame.clientWidth - 40;
		const size = Math.max(FONT_MIN, Math.min(FONT_MAX, Math.floor(width / (SCREEN.cols * CELL_WIDTH_RATIO))));
		if (term.options.fontSize !== size) term.options.fontSize = size;
	}

	onMount(() => {
		let disposed = false;
		/** @type {ResizeObserver | undefined} */
		let resizeObserver;

		(async () => {
			const [{ Terminal }] = await Promise.all([
				import('@xterm/xterm'),
				// Wait for the VGA font, so the terminal measures the right cell size.
				document.fonts.load(`16px ${FONT_FAMILY}`).catch(() => [])
			]);
			if (disposed) return;

			term = new Terminal({
				cols: SCREEN.cols,
				rows: SCREEN.rows,
				theme: vgaTheme,
				fontFamily: FONT_FAMILY,
				fontSize: 16,
				lineHeight: 1,
				cursorBlink: true,
				scrollback: 1000,
				customGlyphs: true
			});
			term.open(screen);
			term.onData(sendInput);
			// Ctrl+] is the classic telnet escape key. Here it moves focus out of the terminal.
			term.attachCustomKeyEventHandler((event) => {
				if (event.type === 'keydown' && event.ctrlKey && event.key === ']') {
					term?.blur();
					connectButton?.focus();
					return false;
				}
				return true;
			});

			fitFont();
			resizeObserver = new ResizeObserver(fitFont);
			resizeObserver.observe(frame);
			connect();
		})();

		return () => {
			disposed = true;
			resizeObserver?.disconnect();
			const current = socket;
			socket = null;
			current?.close();
			term?.dispose();
			term = null;
		};
	});
</script>

<div class="flex flex-col gap-3">
	<div class="flex flex-wrap items-center gap-x-6 gap-y-3 border border-rule bg-panel px-4 py-3 text-sm">
		{#if busy}
			<button
				bind:this={connectButton}
				type="button"
				onclick={disconnect}
				class="rounded-sm border border-ink px-4 py-2 font-semibold hover:bg-ink hover:text-paper"
			>
				Disconnect
			</button>
		{:else}
			<button
				bind:this={connectButton}
				type="button"
				onclick={connect}
				disabled={session.phase === 'idle'}
				class="rounded-sm bg-accent px-4 py-2 font-semibold text-white hover:bg-ink disabled:bg-muted"
			>
				{session.phase === 'closed' ? 'Reconnect' : 'Connect'}
			</button>
		{/if}

		<label class="flex items-center gap-2">
			Characters
			<select bind:value={encoding} class="border border-ink bg-paper px-2 py-1">
				<option value="cp437">CP437 (DOS, most boards)</option>
				<option value="utf-8">UTF-8</option>
			</select>
		</label>

		<label class="flex items-center gap-2">
			Backspace sends
			<select bind:value={backspace} class="border border-ink bg-paper px-2 py-1">
				<option value="ctrl-h">Ctrl-H</option>
				<option value="delete">DEL</option>
			</select>
		</label>

		<a href="/bbs/{bbs.id}" class="ml-auto font-semibold underline underline-offset-4">Back to listing</a>
	</div>

	<p role="status" aria-live="polite" class="min-h-6 text-sm {session.phase === 'closed' ? 'text-accent' : 'text-muted'}">
		{statusText}
	</p>

	<!-- Terminal output comes from a remote BBS. xterm renders it as text, never as HTML. -->
	<div bind:this={frame} class="w-full overflow-x-auto bg-black p-3 shadow-[8px_8px_0_0_var(--color-rule)]">
		<div
			bind:this={screen}
			role="application"
			aria-label="Terminal connected to {bbs.name}"
			class="mx-auto w-fit"
		></div>
	</div>
</div>
