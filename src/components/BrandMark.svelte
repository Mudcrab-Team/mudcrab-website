<script lang="ts">
	import MudcrabLogo from './MudcrabLogo.svelte';

	let {
		href = '/',
		compact = false,
		collapsible = false,
		monochrome = false,
		class: className = ''
	}: {
		href?: string;
		compact?: boolean;
		/** Hide the wordmark (kept for screen readers) on very narrow screens, e.g. in the header. */
		collapsible?: boolean;
		/** Render the crab emblem in crisp monochrome silver/currentColor. */
		monochrome?: boolean;
		class?: string;
	} = $props();
</script>

<a
	{href}
	aria-label="Mudcrab home"
	class="inline-flex min-h-12 items-center gap-3 text-base-content no-underline transition-opacity duration-150 ease-out hover:opacity-85 {className}"
>
	<MudcrabLogo
		class={compact ? 'h-8 w-8 shrink-0' : monochrome ? 'h-7 w-9 shrink-0' : 'h-9 w-9 shrink-0'}
		framed={false}
		{monochrome}
	/>
	{#if !compact}
		<span
			class="font-display {monochrome
				? 'text-[1.125rem] font-medium tracking-[0.22em] uppercase'
				: 'text-xl font-bold tracking-[-0.01em]'} {collapsible ? 'max-[22.5rem]:sr-only' : ''}"
		>
			Mudcrab
		</span>
	{/if}
</a>
