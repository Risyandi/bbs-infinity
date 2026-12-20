<script>
	import BbsRow from '#lib/components/BbsRow.svelte';
	import { PAGE_SIZE, pageCount, paginationWindow, toSearchParams } from '#lib/domain/bbs-format.js';

	/**
	 * @type {{
	 *   query: import('#lib/domain/bbs-format.js').DirectoryQuery,
	 *   results: import('#lib/api/client.js').BbsPage,
	 *   facets: import('#lib/api/client.js').BbsFacets
	 * }}
	 */
	let { query, results, facets } = $props();

	let pages = $derived(pageCount(results.total, PAGE_SIZE));
	let pageNumbers = $derived(paginationWindow(results.page, pages));
	const now = new Date();

	/** @param {number} target */
	function pageHref(target) {
		const params = toSearchParams({ ...query, page: target });
		return params.size > 0 ? `/?${params}` : '/';
	}

	let filtered = $derived(Boolean(
		query.q || query.software || query.country || query.isNew || query.status || query.sort !== 'directory'
	));
</script>

<section aria-labelledby="directory-heading" class="mx-auto max-w-6xl px-4 pb-24 sm:px-6 md:px-10">
	<div class="mb-5 flex flex-wrap items-baseline justify-between gap-3">
		<h2 id="directory-heading" class="font-display text-3xl font-semibold">All listed systems</h2>
		<p class="text-sm text-muted">Filters and sorting stay in the page URL.</p>
	</div>

	<form method="GET" action="/" class="grid gap-4 border border-rule bg-panel p-4 sm:p-5 lg:grid-cols-[1.7fr_1fr_1fr_1fr_1fr]">
		<div class="flex flex-col gap-2 lg:col-span-2">
			<label for="q" class="text-sm font-semibold">Search</label>
			<input id="q" name="q" type="search" maxlength="100" value={query.q} placeholder="Name, city, software, or host" class="min-h-11 border border-ink bg-paper px-3" />
		</div>
		<div class="flex flex-col gap-2">
			<label for="status" class="text-sm font-semibold">Reachability</label>
			<select id="status" name="status" class="min-h-11 border border-ink bg-paper px-3">
				<option value="" selected={query.status === ''}>Any status</option>
				<option value="online" selected={query.status === 'online'}>Online</option>
				<option value="offline" selected={query.status === 'offline'}>Offline</option>
				<option value="unknown" selected={query.status === 'unknown'}>Not checked</option>
			</select>
		</div>
		<div class="flex flex-col gap-2">
			<label for="software" class="text-sm font-semibold">Software</label>
			<select id="software" name="software" class="min-h-11 border border-ink bg-paper px-3">
				<option value="">Any software</option>
				{#each facets.software as option (option.value)}
					<option value={option.value} selected={option.value.toLowerCase() === query.software.toLowerCase()}>{option.value} ({option.count})</option>
				{/each}
			</select>
		</div>
		<div class="flex flex-col gap-2">
			<label for="country" class="text-sm font-semibold">Country</label>
			<select id="country" name="country" class="min-h-11 border border-ink bg-paper px-3">
				<option value="">Any country</option>
				{#each facets.countries as option (option.value)}
					<option value={option.value} selected={option.value.toLowerCase() === query.country.toLowerCase()}>{option.value} ({option.count})</option>
				{/each}
			</select>
		</div>
		<div class="flex flex-col gap-2 lg:col-span-2">
			<label for="sort" class="text-sm font-semibold">Order</label>
			<select id="sort" name="sort" class="min-h-11 border border-ink bg-paper px-3">
				<option value="directory" selected={query.sort === 'directory'}>Directory order</option>
				<option value="status" selected={query.sort === 'status'}>Online first</option>
				<option value="name" selected={query.sort === 'name'}>Name A to Z</option>
				<option value="updated" selected={query.sort === 'updated'}>Recently updated</option>
			</select>
		</div>
		<label class="flex min-h-11 items-center gap-3 lg:col-span-2 lg:self-end">
			<input type="checkbox" name="isNew" value="true" checked={query.isNew} class="size-5" />
			<span class="text-sm font-semibold">New this edition</span>
		</label>
		<div class="flex flex-wrap items-center gap-3 lg:col-span-5">
			<button type="submit" class="min-h-11 bg-accent px-6 font-semibold text-white hover:bg-ink">Apply filters</button>
			{#if filtered}<a href="/" class="min-h-11 px-3 py-3 font-semibold underline underline-offset-4">Clear filters</a>{/if}
		</div>
	</form>

	<p class="mt-8 text-muted" aria-live="polite">
		{results.total.toLocaleString('en-US')} {results.total === 1 ? 'system' : 'systems'}{filtered ? ' match' : ''}. Page {results.page} of {pages}.
	</p>

	{#if results.items.length > 0}
		<ul class="mt-4 flex flex-col divide-y divide-rule border-y border-rule">
			{#each results.items as bbs (bbs.id)}
				<BbsRow {bbs} {now} />
			{/each}
		</ul>
	{:else}
		<div class="mt-4 border border-rule p-6">
			<p class="font-semibold">No systems match these filters.</p>
			<p class="mt-2 text-muted">Try a shorter search, another status, or clear the filters.</p>
		</div>
	{/if}

	{#if pages > 1}
		<nav aria-label="Directory pages" class="mt-8 flex flex-wrap items-center justify-center gap-2">
			{#if results.page > 1}
				<a href={pageHref(1)} class="min-h-11 px-3 py-3 font-semibold underline underline-offset-4">First</a>
				<a href={pageHref(results.page - 1)} rel="prev" class="min-h-11 px-3 py-3 font-semibold underline underline-offset-4">Previous</a>
			{/if}
			{#each pageNumbers as pageNumber}
				{#if pageNumber === results.page}
					<span aria-current="page" class="flex min-h-11 min-w-11 items-center justify-center bg-ink px-3 font-semibold text-paper">{pageNumber}</span>
				{:else}
					<a href={pageHref(pageNumber)} aria-label="Page {pageNumber}" class="flex min-h-11 min-w-11 items-center justify-center border border-rule px-3 font-semibold hover:border-ink">{pageNumber}</a>
				{/if}
			{/each}
			{#if results.page < pages}
				<a href={pageHref(results.page + 1)} rel="next" class="min-h-11 px-3 py-3 font-semibold underline underline-offset-4">Next</a>
				<a href={pageHref(pages)} class="min-h-11 px-3 py-3 font-semibold underline underline-offset-4">Last</a>
			{/if}
		</nav>
	{/if}

	<div class="mt-12 border-t border-rule pt-5 text-sm leading-relaxed text-muted">
		<p>Listings come from <a href={facets.source.url} class="font-semibold underline underline-offset-4" rel="noopener noreferrer">{facets.source.publisher}</a>, edition {facets.source.edition}.</p>
		<p class="mt-2">Reachability is a TCP check performed every 45 minutes. Each independent BBS controls its own registration, content, and availability.</p>
	</div>
</section>
