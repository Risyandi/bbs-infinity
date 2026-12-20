<script>
	import { directoryDiscoveryLinks } from '#lib/domain/directory-discovery.js';

	/** @type {{ facets: import('#lib/api/client.js').BbsFacets }} */
	let { facets } = $props();
	let links = $derived(directoryDiscoveryLinks(facets));
</script>

<section aria-labelledby="discovery-heading" class="mx-auto max-w-6xl px-4 pb-10 sm:px-6 md:px-10">
	<div class="grid gap-5 border-y border-rule py-6 md:grid-cols-[0.7fr_1.3fr]">
		<div>
			<h2 id="discovery-heading" class="font-display text-2xl font-semibold">Choose a route</h2>
			<p class="mt-2 text-sm leading-relaxed text-muted">Start with a reachable system or browse a familiar BBS software family.</p>
		</div>
		<ul class="grid gap-x-6 sm:grid-cols-2">
			{#each links as link (link.href)}
				<li class="border-b border-rule">
					<a href={link.href} class="group flex min-h-16 items-center justify-between gap-3 py-3">
						<span class="font-semibold underline decoration-transparent underline-offset-4 group-hover:decoration-current">{link.label}</span>
						<span class="max-w-56 text-right text-xs text-muted">{link.detail}</span>
					</a>
				</li>
			{/each}
		</ul>
	</div>
</section>
