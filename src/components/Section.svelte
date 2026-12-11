<script lang="ts">
	import type { Snippet } from 'svelte';
	import { headingIdFor } from '#lib/primitives.ts';
	import SectionHeader from './SectionHeader.svelte';

	let {
		id,
		heading,
		eyebrow,
		lead,
		align = 'left',
		wrap = true,
		class: className = '',
		action,
		children
	}: {
		id?: string;
		heading: string;
		eyebrow?: string;
		lead?: string;
		align?: 'left' | 'center';
		wrap?: boolean;
		class?: string;
		action?: Snippet;
		children: Snippet;
	} = $props();

	const headingId = $derived(headingIdFor(id));
</script>

<section
	{id}
	aria-labelledby={headingId}
	class={['section-y scroll-mt-4', wrap && 'wrap', className]}
>
	<SectionHeader {eyebrow} title={heading} id={headingId} description={lead} {align} {action} />
	{@render children()}
</section>
