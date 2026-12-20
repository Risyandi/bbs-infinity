<script>
	import StatusBadge from '#lib/components/StatusBadge.svelte';
	import { formatAddress } from '#lib/domain/bbs-format.js';
	import { usePersonalDialList } from '#lib/state/personal-dial-list.svelte.js';

	/** @type {{ bbs: import('#lib/api/client.js').BbsSummary, now: Date }} */
	let { bbs, now } = $props();
	const dialList = usePersonalDialList();
	let favorite = $derived(dialList.isFavorite(bbs.id));
	let connectLabel = $derived(bbs.status.state === 'online' ? 'Connect' : 'Try connection');
</script>

<li class="grid gap-3 py-5 md:grid-cols-[2fr_1.15fr_0.9fr_auto] md:items-center">
	<div class="min-w-0">
		<div class="mb-2 flex flex-wrap items-center gap-3 md:hidden">
			<StatusBadge status={bbs.status} {now} />
			{#if bbs.isNew}<span class="text-xs font-semibold uppercase tracking-wider text-accent">New</span>{/if}
		</div>
		<a href="/bbs/{bbs.id}" class="font-display text-xl font-semibold hover:text-accent">{bbs.name}</a>
		{#if bbs.isNew}<span class="ml-2 hidden align-middle text-xs font-semibold uppercase tracking-wider text-accent md:inline">New</span>{/if}
		<span class="mt-1 block break-all font-mono text-sm text-muted">{formatAddress(bbs.telnet)}</span>
	</div>
	<div class="min-w-0 text-muted">
		<span class="block break-words">{bbs.location || 'Location not listed'}</span>
		<span class="mt-1 block text-sm md:hidden">{bbs.software || 'Unknown software'}</span>
	</div>
	<span class="hidden break-words text-muted md:block">{bbs.software || 'Unknown software'}</span>
	<div class="flex flex-wrap items-center gap-2 md:justify-end">
		<div class="mr-2 hidden md:block"><StatusBadge status={bbs.status} {now} /></div>
		<button
			type="button"
			onclick={() => dialList.toggleFavorite(bbs)}
			aria-pressed={favorite}
			aria-label={favorite ? `Remove ${bbs.name} from favorites` : `Add ${bbs.name} to favorites`}
			class="min-h-11 border border-ink px-3 font-semibold hover:bg-panel"
		>
			{favorite ? 'Saved' : 'Save'}
		</button>
		<a href="/bbs/{bbs.id}/connect" class="min-h-11 bg-accent px-4 py-3 text-sm font-semibold text-white hover:bg-ink" aria-label="{connectLabel} to {bbs.name}">{connectLabel}</a>
	</div>
</li>
