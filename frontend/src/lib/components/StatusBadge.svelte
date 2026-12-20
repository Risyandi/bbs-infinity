<script>
	import { describeStatus } from '#lib/domain/bbs-format.js';

	/** @type {{ status: import('#lib/api/client.js').BbsStatus, now: Date }} */
	let { status, now } = $props();

	// Shape and text carry the state too, so it does not depend on color alone.
	const DOT = {
		online: 'border border-ink bg-signal',
		offline: 'border border-muted bg-paper',
		unknown: 'border border-dashed border-muted bg-paper'
	};
</script>

<span class="flex items-center gap-2 text-sm text-muted" title={describeStatus(status, now)}>
	<span aria-hidden="true" class="inline-block size-2.5 rounded-full {DOT[status.state]}"></span>
	<span>{status.state === 'unknown' ? 'Unchecked' : status.state === 'online' ? 'Online' : 'Offline'}</span>
	<span class="sr-only">. {describeStatus(status, now)}</span>
</span>
