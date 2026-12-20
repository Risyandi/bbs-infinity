<script>
	import '@xterm/xterm/css/xterm.css';
	import { onMount } from 'svelte';
	import { openTerminalSocket } from '#lib/api/terminal-socket.js';
	import { decodeCp437, encodeCp437 } from '#lib/domain/cp437.js';
	import {
		describeClose,
		initialSession,
		reduceSession,
		terminalKeyInput,
		translateInput
	} from '#lib/domain/terminal-session.js';
	import { SCREEN, vgaTheme } from '#lib/domain/vga-theme.js';
	import { terminalFontSize } from '#lib/domain/terminal-font.js';
	import { usePersonalDialList } from '#lib/state/personal-dial-list.svelte.js';

	/** @type {{ bbs: { id: string, name: string, login?: string } }} */
	let { bbs } = $props();
	const dialList = usePersonalDialList();

	const FONT_FAMILY = '"IBM VGA", ui-monospace, monospace';

	/** @type {HTMLDivElement} */ let screen;
	/** @type {HTMLDivElement} */ let container;
	/** @type {HTMLButtonElement | undefined} */ let connectButton = $state();

	let session = $state(initialSession);
	let initializationError = $state('');
	let initializing = $state(true);
	/** @type {'cp437' | 'utf-8'} */ let encoding = $state('cp437');
	/** @type {import('#lib/domain/terminal-session.js').BackspaceMode} */ let backspace = $state('ctrl-h');

	/** @type {import('@xterm/xterm').Terminal | null} */ let term = $state(null);
	/** @type {ReturnType<typeof openTerminalSocket> | null} */ let socket = null;
	let utf8 = new TextDecoder('utf-8');
	const encoder = new TextEncoder();
	/** @type {() => Promise<void>} */ let initializeTerminal = async () => {};

	let busy = $derived(session.phase === 'connecting' || session.phase === 'connected');
	let statusText = $derived(
		initializationError
			? initializationError
			: initializing
				? 'Loading terminal controls.'
				: session.phase === 'connecting'
					? `Connecting to ${bbs.name}.`
					: session.phase === 'connected'
						? `Connected to ${bbs.name}. Press Ctrl+] to leave the terminal with the keyboard.`
						: session.phase === 'closed'
							? describeClose(session.closeCode)
							: 'Terminal ready.'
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
				dialList.recordConnection(bbs);
				term?.focus();
			},
			onData: (bytes) => term?.write(encoding === 'cp437' ? decodeCp437(bytes) : utf8.decode(bytes, { stream: true })),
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
		term?.focus();
	}

	/** @param {'escape' | 'tab' | 'enter' | 'backspace' | 'up' | 'down' | 'left' | 'right'} key */
	function sendTerminalKey(key) {
		sendInput(terminalKeyInput(key));
	}

	/** Sizes the font to the container and keeps the screen height in step with the 25 rows. */
	function fitFont() {
		if (!term || !container) return;
		const size = terminalFontSize(container.clientWidth, SCREEN.cols);
		if (term.options.fontSize !== size) term.options.fontSize = size;
		// With lineHeight 1, one cell is one font-size tall, so the screen height is fixed per size.
		screen.style.height = `${SCREEN.rows * size}px`;
	}

	/** Runs at most one fit per animation frame, however many resize events arrive. */
	let fitFrame = 0;
	function scheduleFit() {
		if (fitFrame) return;
		fitFrame = requestAnimationFrame(() => {
			fitFrame = 0;
			fitFont();
		});
	}

	onMount(() => {
		let disposed = false;
		/** @type {ResizeObserver | undefined} */ let resizeObserver;

		initializeTerminal = async () => {
			if (term || disposed) return;
			initializing = true;
			initializationError = '';
			try {
				const [{ Terminal }] = await Promise.all([
					import('@xterm/xterm'),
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
					customGlyphs: true,
					screenReaderMode: true,
					minimumContrastRatio: 4.5
				});
				term.open(screen);
				term.onData(sendInput);
				term.attachCustomKeyEventHandler((event) => {
					if (event.type === 'keydown' && event.ctrlKey && event.key === ']') {
						term?.blur();
						connectButton?.focus();
						return false;
					}
					return true;
				});
				fitFont();
				resizeObserver = new ResizeObserver(scheduleFit);
				resizeObserver.observe(container);
				initializing = false;
				connect();
			} catch {
				term?.dispose();
				term = null;
				initializing = false;
				initializationError = 'The terminal controls could not load. Check your browser connection and try again.';
			}
		};

		initializeTerminal();
		return () => {
			disposed = true;
			resizeObserver?.disconnect();
			cancelAnimationFrame(fitFrame);
			const current = socket;
			socket = null;
			current?.close();
			term?.dispose();
			term = null;
		};
	});
</script>

<div bind:this={container} class="flex flex-col gap-3">
	<details class="border border-rule bg-panel px-4 py-3">
		<summary class="min-h-11 cursor-pointer py-3 font-semibold">Terminal help and privacy</summary>
		<div class="grid gap-2 pb-2 text-sm leading-relaxed text-muted">
			<p>This terminal connects to an independent public BBS. The remote system controls registration and content.</p>
			{#if bbs.login}<p>New visitors can try <span class="font-mono font-semibold text-ink">{bbs.login}</span> at its login prompt.</p>{/if}
			<p>BBS/∞ does not save what you type or what the BBS sends. Press <span class="font-mono font-semibold text-ink">Ctrl+]</span> to move focus out of the terminal.</p>
		</div>
	</details>

	<div class="flex flex-wrap items-center gap-3 border border-rule bg-panel px-4 py-3 text-sm">
		{#if initializationError}
			<button type="button" onclick={() => initializeTerminal()} class="min-h-11 bg-accent px-4 font-semibold text-white hover:bg-ink">Retry terminal</button>
		{:else if busy}
			<button bind:this={connectButton} type="button" onclick={disconnect} class="min-h-11 border border-ink px-4 font-semibold hover:bg-ink hover:text-paper">Disconnect</button>
		{:else}
			<button bind:this={connectButton} type="button" onclick={connect} disabled={initializing || !term} class="min-h-11 bg-accent px-4 font-semibold text-white hover:bg-ink disabled:cursor-not-allowed disabled:bg-muted">{session.phase === 'closed' ? 'Reconnect' : 'Connect'}</button>
		{/if}

		<label class="flex min-h-11 items-center gap-2">Characters
			<select bind:value={encoding} class="min-h-11 border border-ink bg-paper px-2">
				<option value="cp437">CP437 (most DOS boards)</option><option value="utf-8">UTF-8</option>
			</select>
		</label>
		<label class="flex min-h-11 items-center gap-2">Backspace sends
			<select bind:value={backspace} class="min-h-11 border border-ink bg-paper px-2">
				<option value="ctrl-h">Ctrl-H</option><option value="delete">DEL</option>
			</select>
		</label>
		<a href="/bbs/{bbs.id}" class="min-h-11 py-3 font-semibold underline underline-offset-4 lg:ml-auto">Back to listing</a>
	</div>

	<p role={initializationError ? 'alert' : 'status'} aria-live="polite" class="min-h-6 text-sm {initializationError || session.phase === 'closed' ? 'text-accent' : 'text-muted'}">{statusText}</p>

	<div class="w-full overflow-x-auto overflow-y-hidden bg-screen p-3 shadow-[6px_6px_0_0_var(--color-rule)]">
		<div bind:this={screen} role="application" aria-label="Terminal connected to {bbs.name}" class="mx-auto h-[25rem] w-fit"></div>
	</div>

	<div aria-label="Mobile terminal keys" class="grid grid-cols-4 gap-2 md:hidden">
		<button type="button" onclick={() => sendTerminalKey('escape')} disabled={session.phase !== 'connected'} class="min-h-11 border border-ink font-mono font-semibold disabled:opacity-50">Esc</button>
		<button type="button" onclick={() => sendTerminalKey('tab')} disabled={session.phase !== 'connected'} class="min-h-11 border border-ink font-mono font-semibold disabled:opacity-50">Tab</button>
		<button type="button" onclick={() => sendTerminalKey('up')} disabled={session.phase !== 'connected'} class="min-h-11 border border-ink font-semibold disabled:opacity-50" aria-label="Up arrow">↑</button>
		<button type="button" onclick={() => sendTerminalKey('backspace')} disabled={session.phase !== 'connected'} class="min-h-11 border border-ink font-semibold disabled:opacity-50">Backspace</button>
		<button type="button" onclick={() => sendTerminalKey('left')} disabled={session.phase !== 'connected'} class="min-h-11 border border-ink font-semibold disabled:opacity-50" aria-label="Left arrow">←</button>
		<button type="button" onclick={() => sendTerminalKey('down')} disabled={session.phase !== 'connected'} class="min-h-11 border border-ink font-semibold disabled:opacity-50" aria-label="Down arrow">↓</button>
		<button type="button" onclick={() => sendTerminalKey('right')} disabled={session.phase !== 'connected'} class="min-h-11 border border-ink font-semibold disabled:opacity-50" aria-label="Right arrow">→</button>
		<button type="button" onclick={() => sendTerminalKey('enter')} disabled={session.phase !== 'connected'} class="min-h-11 bg-accent font-semibold text-white disabled:opacity-50">Enter</button>
	</div>
</div>
