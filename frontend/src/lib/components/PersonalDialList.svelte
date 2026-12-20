<script>
	import { usePersonalDialList } from '#lib/state/personal-dial-list.svelte.js';

	const dialList = usePersonalDialList();
</script>

<section id="my-dial-list" aria-labelledby="dial-list-heading" class="mx-auto max-w-6xl scroll-mt-6 px-4 pb-10 sm:px-6 md:px-10">
	<div class="border-y border-ink bg-panel px-4 py-5 sm:px-6">
		<div class="flex flex-wrap items-baseline justify-between gap-3">
			<div>
				<h2 id="dial-list-heading" class="font-display text-2xl font-semibold">My dial list</h2>
				<p class="mt-1 text-sm text-muted">Favorites and successful connections stay in this browser only.</p>
			</div>
			{#if dialList.ready && dialList.recent.length > 0}
				<button type="button" onclick={() => dialList.clearRecent()} class="min-h-11 px-3 font-semibold underline underline-offset-4">Clear recent history</button>
			{/if}
		</div>

		{#if !dialList.ready}
			<p role="status" class="mt-4 text-muted">Loading saved systems from this browser.</p>
		{:else}
			{#if !dialList.persistent}
				<p role="status" class="mt-4 border border-ink bg-signal p-3 text-ink">
					Browser storage is unavailable. Changes will last only until this page closes.
				</p>
			{/if}

			{#if dialList.favorites.length === 0 && dialList.recent.length === 0}
				<p class="mt-4 text-muted">No saved systems yet. Mark a favorite or connect successfully to build this list.</p>
			{:else}
				<div class="mt-5 grid gap-6 lg:grid-cols-2">
					<div>
						<h3 class="font-semibold">Favorites</h3>
						{#if dialList.favorites.length === 0}
							<p class="mt-2 text-sm text-muted">No favorites saved.</p>
						{:else}
							<ul class="mt-2 divide-y divide-rule border-y border-rule">
								{#each dialList.favorites as entry (entry.bbsId)}
									<li class="flex flex-wrap items-center justify-between gap-2 py-2">
										<a href="/bbs/{entry.bbsId}" class="min-h-11 py-3 font-semibold underline underline-offset-4">{entry.displayName}</a>
										<div class="flex gap-2">
											<a href="/bbs/{entry.bbsId}/connect" class="min-h-11 border border-ink px-3 py-3 font-semibold hover:bg-ink hover:text-paper">Connect</a>
											<button type="button" onclick={() => dialList.toggleFavorite({ id: entry.bbsId, name: entry.displayName })} class="min-h-11 px-3 font-semibold underline underline-offset-4">Remove</button>
										</div>
									</li>
								{/each}
							</ul>
						{/if}
					</div>

					<div>
						<h3 class="font-semibold">Recently connected</h3>
						{#if dialList.recent.length === 0}
							<p class="mt-2 text-sm text-muted">No successful connections recorded.</p>
						{:else}
							<ul class="mt-2 divide-y divide-rule border-y border-rule">
								{#each dialList.recent as entry (entry.bbsId)}
									<li class="flex flex-wrap items-center justify-between gap-2 py-2">
										<a href="/bbs/{entry.bbsId}" class="min-h-11 py-3 font-semibold underline underline-offset-4">{entry.displayName}</a>
										<a href="/bbs/{entry.bbsId}/connect" class="min-h-11 border border-ink px-3 py-3 font-semibold hover:bg-ink hover:text-paper">Reconnect</a>
									</li>
								{/each}
							</ul>
						{/if}
					</div>
				</div>
			{/if}
		{/if}
	</div>
</section>
