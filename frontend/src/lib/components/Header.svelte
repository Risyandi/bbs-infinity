<script>
	import { page } from '$app/state';

	let menuOpen = $state(false);
	/** @type {HTMLButtonElement} */
	let menuButton;
	let onDemo = $derived(page.url.pathname.startsWith('/demo'));
	let inDirectory = $derived(!onDemo);

	function closeMenu() {
		menuOpen = false;
	}

	/** @param {KeyboardEvent} event */
	function handleKeydown(event) {
		if (event.key === 'Escape' && menuOpen) {
			menuOpen = false;
			menuButton?.focus();
		}
	}
</script>

<svelte:window onkeydown={handleKeydown} />

<header class="border-b border-rule bg-paper">
	<div class="mx-auto max-w-6xl px-4 py-4 sm:px-6 md:px-10">
		<div class="flex items-center justify-between gap-4">
			<a href="/" class="font-display text-2xl font-semibold tracking-tight">BBS/∞</a>
			<button
				bind:this={menuButton}
				type="button"
				class="min-h-11 border border-ink px-4 font-semibold sm:hidden"
				aria-expanded={menuOpen}
				aria-controls="mobile-navigation"
				onclick={() => (menuOpen = !menuOpen)}
			>
				Menu
			</button>
			<nav id="main-navigation" aria-label="Main" class="hidden items-center gap-2 text-[15px] sm:flex">
				<a href="/" class="min-h-11 px-3 py-3 font-semibold underline underline-offset-4 hover:text-accent" aria-current={inDirectory ? 'page' : undefined}>Directory</a>
				<a href="/#my-dial-list" class="min-h-11 px-3 py-3 font-semibold underline underline-offset-4 hover:text-accent">My dial list</a>
				<a href="/demo" class="min-h-11 bg-accent px-4 py-3 font-semibold text-white hover:bg-ink" aria-current={onDemo ? 'page' : undefined}>Open demo</a>
			</nav>
		</div>

		{#if menuOpen}
			<nav id="mobile-navigation" aria-label="Mobile" class="mt-4 grid border-t border-rule pt-3 sm:hidden">
				<a href="/" onclick={closeMenu} class="min-h-11 py-3 font-semibold underline underline-offset-4" aria-current={inDirectory ? 'page' : undefined}>Directory</a>
				<a href="/#my-dial-list" onclick={closeMenu} class="min-h-11 py-3 font-semibold underline underline-offset-4">My dial list</a>
				<a href="/demo" onclick={closeMenu} class="min-h-11 py-3 font-semibold underline underline-offset-4" aria-current={onDemo ? 'page' : undefined}>Open demo</a>
			</nav>
		{/if}
	</div>
</header>
