<script>
	import BbsDetail from '#lib/components/BbsDetail.svelte';

	let { data } = $props();
</script>

<svelte:head>
	<title>{data.bbs.name} · BBS/∞</title>
	<meta name="description" content="{data.bbs.name}, {data.bbs.software} BBS in {data.bbs.location}. Connect from your browser." />
</svelte:head>

<BbsDetail bbs={data.bbs} />
