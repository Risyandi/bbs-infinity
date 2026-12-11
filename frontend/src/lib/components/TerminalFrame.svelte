<script>
	import { terminalLines } from '#lib/domain/terminal.js';

	/** @type {{ world: any }} */
	let { world } = $props();

	let lines = $derived(terminalLines(world));
</script>

<figure class="m-0 overflow-hidden rounded-sm bg-screen text-screen-text shadow-[8px_8px_0_0_var(--color-rule)]">
	<figcaption class="border-b border-white/15 px-5 py-3 text-sm text-screen-text/80">
		Preview: {world.title}
	</figcaption>
	<pre class="m-0 overflow-x-auto whitespace-pre-wrap p-5 font-mono text-[15px] leading-relaxed">{lines.join('\n')}</pre>
</figure>
