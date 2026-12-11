<script lang="ts">
	import MudcrabLogo from './MudcrabLogo.svelte';

	let {
		href = '/',
		compact = false,
		collapsible = false,
		class: className = ''
	}: {
		href?: string;
		compact?: boolean;
		/** Hide the wordmark (kept for screen readers) on very narrow screens, e.g. in the header. */
		collapsible?: boolean;
		class?: string;
	} = $props();
</script>

<a
	{href}
	aria-label="Mudcrab home"
	class="inline-flex min-h-12 items-center gap-2.5 text-base-content no-underline transition-opacity duration-150 ease-out hover:opacity-85 {className}"
>
	<MudcrabLogo class={compact ? 'h-8 w-8 shrink-0' : 'h-9 w-9 shrink-0'} framed={false} />
	{#if !compact}
		<span
			class="font-display text-xl font-bold tracking-[-0.01em] {collapsible
				? 'max-[22.5rem]:sr-only'
				: ''}"
		>
			Mudcrab
		</span>
	{/if}
</a>
