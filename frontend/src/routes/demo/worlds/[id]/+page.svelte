<script>
	import WorldDetail from '#lib/components/WorldDetail.svelte';

	let { data } = $props();
</script>

<svelte:head>
	<title>{data.world.title} · BBS/∞</title>
	<meta name="description" content={data.world.summary} />
</svelte:head>

<WorldDetail world={data.world} />
