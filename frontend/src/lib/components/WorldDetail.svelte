<script>
	import TerminalFrame from '#lib/components/TerminalFrame.svelte';

	/** @type {{ world: any }} */
	let { world } = $props();
</script>

<article class="mx-auto grid max-w-6xl gap-16 px-6 py-16 md:grid-cols-[1.2fr_0.8fr] md:px-10 md:py-24">
	<div class="flex flex-col gap-12">
		<header class="flex flex-col gap-4">
			<a href="/demo#worlds" class="text-sm font-semibold underline underline-offset-4">Back to demo worlds</a>
			<h1 class="font-display text-5xl font-medium leading-[1.05] tracking-tight md:text-6xl">{world.title}</h1>
			<p class="max-w-2xl text-lg leading-relaxed text-muted">{world.summary}</p>
		</header>

		<section aria-labelledby="boards-heading" class="flex flex-col gap-5">
			<h2 id="boards-heading" class="font-display text-3xl font-medium">Message boards</h2>
			<ul class="flex flex-col divide-y divide-rule border-y border-rule">
				{#each world.boards as board (board.id)}
					<li class="flex flex-col gap-1 py-5">
						<h3 class="font-semibold">{board.name}</h3>
						<p class="text-muted">{board.description}</p>
					</li>
				{/each}
			</ul>
		</section>

		<section aria-labelledby="users-heading" class="flex flex-col gap-5">
			<h2 id="users-heading" class="font-display text-3xl font-medium">Users</h2>
			<ul class="grid gap-4 sm:grid-cols-2">
				{#each world.users as user (user.id)}
					<li class="border border-rule bg-panel p-5">
						<p class="font-mono text-sm font-semibold">{user.handle}</p>
						<p class="mt-2 text-muted">{user.persona}</p>
					</li>
				{/each}
			</ul>
		</section>

		<section aria-labelledby="game-heading" class="flex flex-col gap-3">
			<h2 id="game-heading" class="font-display text-3xl font-medium">Door game: {world.game.title}</h2>
			<p class="text-muted">{world.game.description}</p>
		</section>
	</div>

	<aside class="md:sticky md:top-10 md:self-start">
		<TerminalFrame world={world} />
		<p class="mt-6 text-sm text-muted">
			Sysop {world.sysop.name} is online. Each world is a fixed preview built from demo data.
		</p>
	</aside>
</article>
