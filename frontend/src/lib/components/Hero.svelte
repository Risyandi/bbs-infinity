<script>
	import TerminalFrame from '#lib/components/TerminalFrame.svelte';

	/** @type {{ featured: any }} */
	let { featured } = $props();
</script>

<section class="mx-auto grid max-w-6xl items-center gap-16 px-6 pb-24 pt-20 md:grid-cols-[1.1fr_0.9fr] md:px-10 md:pt-28">
	<div class="flex flex-col gap-8">
		<h1 class="font-display text-5xl font-medium leading-[1.02] tracking-tight md:text-7xl">
			Type anything from today. Get a BBS from 1996.
		</h1>
		<p class="max-w-xl text-lg leading-relaxed text-muted">
			BBS/∞ turns a trip plan, a topic, or a URL into boards, in-character users, a sysop you can
			question, files, and a door game. Explore three demo worlds with no install and no login.
		</p>
		<div class="flex flex-wrap gap-4">
			<a
				href="#worlds"
				class="rounded-sm bg-accent px-6 py-3.5 font-semibold text-white hover:bg-ink"
			>
				Explore demo worlds
			</a>
			<a
				href="#how"
				class="rounded-sm border border-ink px-6 py-3.5 font-semibold hover:bg-panel"
			>
				How it works
			</a>
		</div>
	</div>

	{#if featured}
		<TerminalFrame world={featured} />
	{/if}
</section>
