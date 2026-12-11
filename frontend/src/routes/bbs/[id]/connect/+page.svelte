<script>
	import LiveTerminal from '#lib/components/LiveTerminal.svelte';
	import { formatAddress } from '#lib/domain/bbs-format.js';

	let { data } = $props();
</script>

<svelte:head>
	<title>Connected to {data.bbs.name} · BBS/∞</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<section class="mx-auto max-w-6xl px-4 py-8 md:px-10">
	<div class="mb-4 flex flex-wrap items-baseline justify-between gap-4">
		<h1 class="font-display text-3xl font-medium tracking-tight">{data.bbs.name}</h1>
		<span class="font-mono text-sm text-muted">telnet {formatAddress(data.bbs.telnet)}</span>
	</div>
	<LiveTerminal bbs={data.bbs} />
</section>
