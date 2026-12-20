<script>
	import StatusBadge from '#lib/components/StatusBadge.svelte';
	import { formatAddress, formatListDate, webLink } from '#lib/domain/bbs-format.js';
	import { usePersonalDialList } from '#lib/state/personal-dial-list.svelte.js';

	/** @type {{ bbs: import('#lib/api/client.js').BbsDetail }} */
	let { bbs } = $props();
	const dialList = usePersonalDialList();
	let website = $derived(webLink(bbs.web));
	let favorite = $derived(dialList.isFavorite(bbs.id));
	let connectLabel = $derived(bbs.status.state === 'online' ? 'Connect in the browser' : 'Try a browser connection');
	const now = new Date();
</script>

<article class="mx-auto grid max-w-6xl gap-12 px-4 py-12 sm:px-6 md:grid-cols-[1.3fr_0.7fr] md:px-10 md:py-20">
	<div class="flex min-w-0 flex-col gap-10">
		<header class="flex flex-col gap-4">
			<a href="/" class="min-h-11 w-fit py-3 text-sm font-semibold underline underline-offset-4">Back to the directory</a>
			<h1 class="break-words font-display text-4xl font-semibold leading-[1.05] tracking-tight sm:text-5xl md:text-6xl">{bbs.name}</h1>
			<div class="flex flex-wrap items-center gap-4">
				<StatusBadge status={bbs.status} {now} />
				{#if bbs.isNew}<span class="text-xs font-semibold uppercase tracking-wider text-accent">New this edition</span>{/if}
			</div>
		</header>

		{#if bbs.description}
			<section aria-labelledby="about-heading" class="flex flex-col gap-4">
				<h2 id="about-heading" class="font-display text-3xl font-semibold">About this board</h2>
				<p class="whitespace-pre-line break-words leading-relaxed text-muted">{bbs.description}</p>
			</section>
		{/if}

		<section aria-labelledby="before-heading" class="border-y border-rule bg-panel px-5 py-6">
			<h2 id="before-heading" class="font-display text-2xl font-semibold">Before you connect</h2>
			<ul class="mt-4 grid gap-3 leading-relaxed text-muted">
				<li>This is an independent public BBS. It controls registration, content, and availability.</li>
				{#if bbs.login}<li>At the login prompt, new visitors can try <span class="font-mono font-semibold text-ink">{bbs.login}</span>.</li>{/if}
				<li>BBS/∞ relays terminal bytes and does not save what you type. Press <span class="font-mono font-semibold text-ink">Ctrl+]</span> to move keyboard focus out of the terminal.</li>
			</ul>
		</section>
	</div>

	<aside class="flex min-w-0 flex-col gap-4 md:sticky md:top-6 md:self-start">
		<a href="/bbs/{bbs.id}/connect" class="min-h-14 bg-accent px-6 py-4 text-center text-lg font-semibold text-white hover:bg-ink">{connectLabel}</a>
		<button type="button" onclick={() => dialList.toggleFavorite(bbs)} aria-pressed={favorite} class="min-h-11 border border-ink px-5 font-semibold hover:bg-panel">{favorite ? 'Remove from my dial list' : 'Save to my dial list'}</button>

		<dl class="grid grid-cols-[auto_minmax(0,1fr)] gap-x-5 gap-y-3 border border-rule bg-panel p-5">
			<dt class="font-semibold">Telnet</dt><dd class="break-all font-mono text-sm">{formatAddress(bbs.telnet)}</dd>
			<dt class="font-semibold">Location</dt><dd class="break-words">{bbs.location || 'Unknown'}</dd>
			<dt class="font-semibold">Software</dt><dd class="break-words">{bbs.software || 'Unknown'}</dd>
			{#if bbs.nodes}<dt class="font-semibold">Nodes</dt><dd>{bbs.nodes}</dd>{/if}
			{#if bbs.login}<dt class="font-semibold">New users</dt><dd>Log in as <span class="font-mono text-sm">{bbs.login}</span></dd>{/if}
			{#if website}
				<dt class="font-semibold">Website</dt>
				<dd class="break-all"><a href={website} rel="noopener noreferrer nofollow" target="_blank" class="underline underline-offset-4">{bbs.web} <span class="sr-only">(opens in a new tab)</span></a></dd>
			{/if}
			<dt class="font-semibold">Listed</dt><dd>Updated {formatListDate(bbs.lastUpdated)}</dd>
		</dl>

		<p class="text-sm leading-relaxed text-muted">Prefer your own client? Point SyncTERM or another telnet client at <span class="break-all font-mono">{bbs.telnet.host}</span> port {bbs.telnet.port}.</p>
	</aside>
</article>
