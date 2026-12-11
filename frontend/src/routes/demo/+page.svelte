<script>
	import Hero from '#lib/components/Hero.svelte';
	import WorldList from '#lib/components/WorldList.svelte';
	import IntentForm from '#lib/components/IntentForm.svelte';
	import { describeError } from '#lib/domain/messages.js';

	let { data } = $props();
</script>

<svelte:head>
	<title>BBS/∞ · Type anything from today, get a BBS from 1996</title>
	<meta
		name="description"
		content="BBS/∞ builds a playable bulletin board from a trip plan, a topic, or a URL. Explore three demo worlds with no install."
	/>
</svelte:head>

<Hero featured={data.featured} />

<section id="worlds" class="mx-auto max-w-6xl border-t border-rule px-6 py-20 md:px-10">
	<div class="mb-10 flex flex-col gap-2">
		<p class="text-sm font-semibold uppercase tracking-widest text-muted">Demo Mode</p>
		<h2 class="font-display text-4xl font-medium tracking-tight">Three worlds, no login</h2>
	</div>

	{#if data.error}
		<p role="alert" class="border border-accent p-4 text-ink">{describeError(data.error)}</p>
	{:else}
		<WorldList worlds={data.worlds} />
	{/if}
</section>

<section id="how" class="mx-auto max-w-6xl border-t border-rule px-6 py-20 md:px-10">
	<h2 class="mb-10 font-display text-4xl font-medium tracking-tight">How a world is built</h2>
	<ol class="grid gap-10 md:grid-cols-3">
		<li class="flex flex-col gap-3">
			<span class="font-mono text-sm text-muted">01</span>
			<h3 class="font-display text-2xl font-medium">Give an intent</h3>
			<p class="text-muted">A trip plan, a topic, or a URL. One sentence is enough.</p>
		</li>
		<li class="flex flex-col gap-3">
			<span class="font-mono text-sm text-muted">02</span>
			<h3 class="font-display text-2xl font-medium">Get structured state</h3>
			<p class="text-muted">The model returns boards, users, a sysop, and a game as validated data.</p>
		</li>
		<li class="flex flex-col gap-3">
			<span class="font-mono text-sm text-muted">03</span>
			<h3 class="font-display text-2xl font-medium">Dial in</h3>
			<p class="text-muted">A local renderer turns that data into the boards you can read and post to.</p>
		</li>
	</ol>
</section>

<section id="intent" class="mx-auto max-w-6xl border-t border-rule px-6 py-20 md:px-10">
	<div class="grid gap-12 md:grid-cols-2">
		<div>
			<h2 class="font-display text-4xl font-medium tracking-tight">Build your own</h2>
			<p class="mt-4 text-lg text-muted">Describe a trip, a topic, or a page. The BBS is built from your words.</p>
		</div>
		<IntentForm />
	</div>
</section>
