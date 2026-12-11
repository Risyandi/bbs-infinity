<script>
	import StatusBadge from '#lib/components/StatusBadge.svelte';
	import { formatAddress, formatListDate, webLink } from '#lib/domain/bbs-format.js';

	/** @type {{ bbs: import('#lib/api/client.js').BbsDetail }} */
	let { bbs } = $props();

	let website = $derived(webLink(bbs.web));
	const now = new Date();
</script>

<article class="mx-auto grid max-w-6xl gap-16 px-6 py-16 md:grid-cols-[1.3fr_0.7fr] md:px-10 md:py-20">
	<div class="flex flex-col gap-10">
		<header class="flex flex-col gap-4">
			<a href="/" class="text-sm font-semibold underline underline-offset-4">Back to the directory</a>
			<h1 class="font-display text-5xl font-medium leading-[1.05] tracking-tight md:text-6xl">{bbs.name}</h1>
			<div class="flex flex-wrap items-center gap-4">
				<StatusBadge status={bbs.status} {now} />
				{#if bbs.isNew}<span class="text-xs font-semibold uppercase tracking-widest text-accent">New this month</span>{/if}
			</div>
		</header>

		{#if bbs.description}
			<section aria-labelledby="about-heading" class="flex flex-col gap-4">
				<h2 id="about-heading" class="font-display text-3xl font-medium">About this board</h2>
				<!-- Listing text is data: Svelte escapes it, and it is never rendered as HTML. -->
				<p class="whitespace-pre-line break-words leading-relaxed text-muted">{bbs.description}</p>
			</section>
		{/if}
	</div>

	<aside class="flex flex-col gap-6 md:sticky md:top-10 md:self-start">
		<a
			href="/bbs/{bbs.id}/connect"
			class="rounded-sm bg-accent px-6 py-4 text-center text-lg font-semibold text-white hover:bg-ink"
		>
			Connect in the browser
		</a>

		<dl class="grid grid-cols-[auto_1fr] gap-x-6 gap-y-3 border border-rule bg-panel p-5">
			<dt class="font-semibold">Telnet</dt>
			<dd class="break-all font-mono text-sm">{formatAddress(bbs.telnet)}</dd>
			<dt class="font-semibold">Location</dt>
			<dd>{bbs.location || 'Unknown'}</dd>
			<dt class="font-semibold">Software</dt>
			<dd>{bbs.software || 'Unknown'}</dd>
			{#if bbs.nodes}
				<dt class="font-semibold">Nodes</dt>
				<dd>{bbs.nodes}</dd>
			{/if}
			{#if bbs.login}
				<dt class="font-semibold">New users</dt>
				<dd>Log in as <span class="font-mono text-sm">{bbs.login}</span></dd>
			{/if}
			{#if website}
				<dt class="font-semibold">Website</dt>
				<dd class="break-all">
					<a href={website} rel="noopener noreferrer nofollow" target="_blank" class="underline underline-offset-4">
						{bbs.web}
					</a>
				</dd>
			{/if}
			<dt class="font-semibold">Listed</dt>
			<dd>Updated {formatListDate(bbs.lastUpdated)}</dd>
		</dl>

		<p class="text-sm text-muted">
			Prefer your own client? Point SyncTERM or any telnet client at
			<span class="font-mono">{bbs.telnet.host}</span> port {bbs.telnet.port}.
		</p>
	</aside>
</article>
