<script>
	import { page } from '$app/state';

	let onDemo = $derived(page.url.pathname.startsWith('/demo'));
</script>

<header class="border-b border-rule">
	<div class="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-6 px-6 py-6 md:px-10">
		<a href="/" class="font-display text-2xl font-semibold tracking-tight">BBS/∞</a>

		<nav aria-label="Main" class="flex items-center gap-6 text-[15px]">
			<a href="/" class="underline underline-offset-4 hover:text-accent" aria-current={onDemo ? undefined : 'page'}>
				Directory
			</a>
			<a href="/demo#how" class="underline underline-offset-4 hover:text-accent">How the demo works</a>
			<a
				href="/demo#worlds"
				class="rounded-sm bg-accent px-4 py-2 font-semibold text-white hover:bg-ink"
				aria-current={onDemo ? 'page' : undefined}
			>
				Open demo
			</a>
		</nav>
	</div>
</header>
