<script>
	import BbsRow from '#lib/components/BbsRow.svelte';
	import { PAGE_SIZE, pageCount, toSearchParams } from '#lib/domain/bbs-format.js';

	/**
	 * @type {{
	 *   query: import('#lib/domain/bbs-format.js').DirectoryQuery,
	 *   results: import('#lib/api/client.js').BbsPage,
	 *   facets: import('#lib/api/client.js').BbsFacets
	 * }}
	 */
	let { query, results, facets } = $props();

	let pages = $derived(pageCount(results.total, PAGE_SIZE));
	const now = new Date();

	/** @param {number} target */
	function pageHref(target) {
		const params = toSearchParams({ ...query, page: target });
		return params.size > 0 ? `/?${params}` : '/';
	}

	let filtered = $derived(Boolean(query.q || query.software || query.country || query.isNew || query.status));
</script>

<section aria-labelledby="directory-heading" class="mx-auto max-w-6xl px-6 pb-24 md:px-10">
	<h2 id="directory-heading" class="sr-only">BBS directory</h2>

	<!-- A plain GET form: filters become URL parameters, and it works without JavaScript. -->
	<form method="GET" action="/" class="grid gap-4 border border-rule bg-panel p-5 md:grid-cols-[2fr_1fr_1fr_auto]">
		<div class="flex flex-col gap-2">
			<label for="q" class="text-sm font-semibold">Search</label>
			<input
				id="q"
				name="q"
				type="search"
				maxlength="100"
				value={query.q}
				placeholder="Name, city, software, or host"
				class="border border-ink bg-paper px-3 py-2.5"
			/>
		</div>
		<div class="flex flex-col gap-2">
			<label for="software" class="text-sm font-semibold">Software</label>
			<select id="software" name="software" class="border border-ink bg-paper px-3 py-2.5">
				<option value="">Any</option>
				{#each facets.software as option (option.value)}
					<option value={option.value} selected={option.value.toLowerCase() === query.software.toLowerCase()}>
						{option.value} ({option.count})
					</option>
				{/each}
			</select>
		</div>
		<div class="flex flex-col gap-2">
			<label for="country" class="text-sm font-semibold">Country</label>
			<select id="country" name="country" class="border border-ink bg-paper px-3 py-2.5">
				<option value="">Any</option>
				{#each facets.countries as option (option.value)}
					<option value={option.value} selected={option.value.toLowerCase() === query.country.toLowerCase()}>
						{option.value} ({option.count})
					</option>
				{/each}
			</select>
		</div>
		<div class="flex flex-col justify-end gap-3">
			<label class="flex items-center gap-2 text-sm">
				<input type="checkbox" name="status" value="online" checked={query.status === 'online'} />
				Online only
			</label>
			<label class="flex items-center gap-2 text-sm">
				<input type="checkbox" name="isNew" value="true" checked={query.isNew} />
				New this month
			</label>
		</div>
		<div class="flex flex-wrap items-center gap-4 md:col-span-4">
			<button type="submit" class="rounded-sm bg-accent px-6 py-3 font-semibold text-white hover:bg-ink">
				Search
			</button>
			{#if filtered}
				<a href="/" class="text-sm font-semibold underline underline-offset-4">Clear filters</a>
			{/if}
		</div>
	</form>

	<p class="mt-8 text-muted" aria-live="polite">
		{results.total.toLocaleString('en-US')}
		{results.total === 1 ? 'system' : 'systems'}{filtered ? ' match' : ''}. Page {results.page} of {pages}.
	</p>

	{#if results.items.length > 0}
		<ul class="mt-4 flex flex-col divide-y divide-rule border-y border-rule">
			{#each results.items as bbs (bbs.id)}
				<BbsRow {bbs} {now} />
			{/each}
		</ul>
	{:else}
		<p class="mt-4 border border-rule p-6">No systems match these filters. Try a shorter search.</p>
	{/if}

	{#if pages > 1}
		<nav aria-label="Pages" class="mt-8 flex items-center justify-between gap-4">
			{#if results.page > 1}
				<a href={pageHref(results.page - 1)} rel="prev" class="font-semibold underline underline-offset-4">
					Previous page
				</a>
			{:else}
				<span></span>
			{/if}
			{#if results.page < pages}
				<a href={pageHref(results.page + 1)} rel="next" class="font-semibold underline underline-offset-4">
					Next page
				</a>
			{/if}
		</nav>
	{/if}

	<p class="mt-12 text-sm text-muted">
		Listings: <a href={facets.source.url} class="underline underline-offset-4" rel="noopener noreferrer"
			>{facets.source.publisher}</a
		>, {facets.source.edition} edition. Online status comes from a TCP check every 45 minutes.
	</p>
</section>
