<script>
	/** @type {{ worlds: Array<{ id: string, title: string, summary: string }> }} */
	let { worlds } = $props();
</script>

<ul class="grid gap-6 md:grid-cols-3">
	{#each worlds as world (world.id)}
		<li>
			<a
				href="/demo/worlds/{world.id}"
				class="group flex h-full flex-col gap-3 border border-rule bg-panel p-6 hover:border-ink"
			>
				<h3 class="font-display text-2xl font-medium group-hover:text-accent">{world.title}</h3>
				<p class="text-muted">{world.summary}</p>
				<span class="mt-auto pt-4 text-sm font-semibold underline underline-offset-4">Enter this world</span>
			</a>
		</li>
	{:else}
		<li class="text-muted">No demo worlds are available right now.</li>
	{/each}
</ul>
