<script>
	import { page } from '$app/state';
</script>

<svelte:head>
	<title>{page.status} · BBS/∞</title>
</svelte:head>

<section class="mx-auto flex max-w-2xl flex-col gap-6 px-6 py-24 md:px-10">
	<p class="font-mono text-sm text-muted">ERROR {page.status}</p>
	<h1 class="font-display text-4xl font-medium tracking-tight">{page.error?.message ?? 'Something went wrong.'}</h1>
	<a href="/" class="w-fit rounded-sm bg-accent px-6 py-3.5 font-semibold text-white hover:bg-ink">Back to the BBS</a>
</section>
