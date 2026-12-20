<script>
	import './layout.css';
	import favicon from '#lib/assets/favicon.svg';
	import { navigating } from '$app/state';
	import { onMount } from 'svelte';
	import Header from '#lib/components/Header.svelte';
	import { providePersonalDialList } from '#lib/state/personal-dial-list.svelte.js';

	/** @type {{children: import('svelte').Snippet}} */
	let { children } = $props();

	const dialList = providePersonalDialList();
	onMount(() => dialList.initialize(window.localStorage));
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
</svelte:head>

<a href="#main" class="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:bg-ink focus:px-4 focus:py-2 focus:text-paper">Skip to content</a>

<Header />

{#if navigating.to}
	<div role="status" aria-live="polite" class="border-b border-rule bg-signal px-4 py-2 text-center text-sm font-semibold text-ink">
		Loading {navigating.to.url.pathname === '/' ? 'directory results' : 'page'}.
	</div>
{/if}

<main id="main">
	{@render children()}
</main>
