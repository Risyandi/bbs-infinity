<script>
	import { goto } from '$app/navigation';
	import { createWorld } from '#lib/api/client.js';
	import { describeError } from '#lib/domain/messages.js';

	let intent = $state('');
	let pending = $state(false);
	let message = $state('');

	/** @param {SubmitEvent} event */
	async function submit(event) {
		event.preventDefault();
		pending = true;
		message = '';
		try {
			const world = await createWorld(fetch, intent);
			await goto(`/demo/worlds/${world.id}`);
		} catch (err) {
			const error = /** @type {{ code?: string }} */ (err);
			message = describeError({ code: error?.code ?? 'NETWORK_ERROR' });
			pending = false;
		}
	}
</script>

<form class="flex flex-col gap-4" onsubmit={submit}>
	<label for="intent" class="font-semibold">Your intent</label>
	<textarea
		id="intent"
		name="intent"
		rows="4"
		maxlength="500"
		required
		bind:value={intent}
		class="border border-ink bg-paper p-4 font-body text-lg placeholder:text-muted"
		placeholder="A long weekend in Kyoto with a budget for ramen"
	></textarea>

	<div class="flex flex-wrap items-center gap-4">
		<button
			type="submit"
			disabled={pending}
			class="rounded-sm bg-accent px-6 py-3.5 font-semibold text-white hover:bg-ink disabled:cursor-not-allowed disabled:bg-muted"
		>
			{pending ? 'Building your BBS...' : 'Build my BBS'}
		</button>
	</div>

	{#if message}
		<p role="alert" class="border border-accent p-4">{message}</p>
	{/if}
</form>
