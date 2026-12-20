<script>
	import BbsDirectory from '#lib/components/BbsDirectory.svelte';
	import DirectoryDiscovery from '#lib/components/DirectoryDiscovery.svelte';
	import PersonalDialList from '#lib/components/PersonalDialList.svelte';
	import { describeError } from '#lib/domain/messages.js';

	let { data } = $props();
</script>

<svelte:head>
	<title>BBS/∞ · Telnet BBS directory with a browser terminal</title>
	<meta
		name="description"
		content="Browse every system in the Telnet BBS Guide and dial in from your browser. No client to install."
	/>
</svelte:head>

<section class="mx-auto max-w-6xl px-6 pb-10 pt-16 md:px-10 md:pt-20">
	<h1 class="font-display text-5xl font-medium leading-[1.02] tracking-tight md:text-6xl">
		Dial in to a live BBS from your browser.
	</h1>
	<p class="mt-6 max-w-2xl text-lg leading-relaxed text-muted">
		{#if data.facets}
			{data.facets.total.toLocaleString('en-US')} systems from the Telnet BBS Guide. Pick one, press Connect,
			and you get its real login screen in an 80×25 terminal.
		{:else}
			Every system from the Telnet BBS Guide. Pick one, press Connect, and you get its real login screen.
		{/if}
	</p>
</section>

{#if data.error || !data.results || !data.facets}
	<section class="mx-auto max-w-6xl px-6 pb-20 md:px-10">
		<p role="alert" class="border border-accent p-4">{describeError(data.error ?? {})}</p>
	</section>
{:else}
	<DirectoryDiscovery facets={data.facets} />
	<PersonalDialList />
	<BbsDirectory query={data.query} results={data.results} facets={data.facets} />
{/if}
