<script>
	import StatusBadge from '#lib/components/StatusBadge.svelte';
	import { formatAddress } from '#lib/domain/bbs-format.js';

	/** @type {{ bbs: import('#lib/api/client.js').BbsSummary, now: Date }} */
	let { bbs, now } = $props();
</script>

<li class="grid gap-3 py-5 md:grid-cols-[2fr_1.2fr_1fr_auto] md:items-center">
	<div class="flex flex-col gap-1">
		<a href="/bbs/{bbs.id}" class="font-display text-xl font-medium hover:text-accent">
			{bbs.name}
			{#if bbs.isNew}<span class="ml-2 align-middle text-xs font-semibold uppercase tracking-widest text-accent">New</span>{/if}
		</a>
		<span class="font-mono text-sm text-muted">{formatAddress(bbs.telnet)}</span>
	</div>
	<span class="text-muted">{bbs.location}</span>
	<span class="text-muted">{bbs.software || 'Unknown software'}</span>
	<div class="flex items-center gap-4 md:justify-end">
		<StatusBadge status={bbs.status} {now} />
		<a
			href="/bbs/{bbs.id}/connect"
			class="rounded-sm border border-ink px-4 py-2 text-sm font-semibold hover:bg-ink hover:text-paper"
			aria-label="Connect to {bbs.name}"
		>
			Connect
		</a>
	</div>
</li>
