<script lang="ts">
	import ArrowRight from '@lucide/svelte/icons/arrow-right';
	import ArrowUpRight from '@lucide/svelte/icons/arrow-up-right';
	import type { Snippet } from 'svelte';

	let {
		href,
		label,
		description,
		external = false,
		class: className = '',
		leading,
		trailing
	}: {
		href: string;
		label: string;
		description?: string;
		external?: boolean;
		class?: string;
		leading?: Snippet;
		trailing?: Snippet;
	} = $props();
</script>

<a
	{href}
	target={external ? '_blank' : undefined}
	rel={external ? 'noopener noreferrer' : undefined}
	class={[
		'select-row flex min-h-12 items-center justify-between gap-4 border-b border-base-300 px-4 py-3 text-base-content no-underline transition-colors hover:text-primary',
		className
	]}
>
	<span class="flex min-w-0 items-center gap-3">
		{#if leading}
			<span class="shrink-0 text-primary" aria-hidden="true">{@render leading()}</span>
		{/if}
		<span class="min-w-0">
			<span class="text-body block font-semibold">{label}</span>
			{#if description}
				<span class="text-caption block text-base-content/90">{description}</span>
			{/if}
		</span>
	</span>
	<span class="flex shrink-0 items-center gap-2 text-info">
		{#if trailing}
			{@render trailing()}
		{/if}
		{#if external}
			<span class="sr-only"> (opens in new tab)</span>
			<ArrowUpRight size={16} aria-hidden="true" />
		{:else}
			<ArrowRight size={16} aria-hidden="true" />
		{/if}
	</span>
</a>
