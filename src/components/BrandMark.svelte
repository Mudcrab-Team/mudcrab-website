<script lang="ts">
	import MudcrabEmblem from './MudcrabEmblem.svelte';

	let {
		name = 'Mudcrab',
		subtitle,
		compact = false,
		href = '/',
		class: className = ''
	}: {
		name?: string;
		subtitle?: string;
		compact?: boolean;
		href?: string;
		class?: string;
	} = $props();
</script>

<a class="brand-mark {className}" class:compact {href} aria-label={compact ? name : undefined}>
	<span class="brand-symbol" aria-hidden="true">
		<MudcrabEmblem size={compact ? '2rem' : '1.75rem'} />
	</span>
	{#if !compact}
		<span class="brand-copy">
			<strong>{name}</strong>
			{#if subtitle}<span>{subtitle}</span>{/if}
		</span>
	{/if}
</a>

<style>
	.brand-mark {
		display: inline-flex;
		align-items: center;
		gap: 0.8rem;
		width: fit-content;
		color: var(--color-text);
		text-decoration: none;
	}
	.brand-mark:focus-visible {
		outline: none;
		box-shadow: var(--focus-ring);
	}
	.brand-symbol {
		display: inline-flex;
		flex: 0 0 auto;
		align-items: center;
		justify-content: center;
		color: var(--color-accent);
		transition:
			color var(--duration-normal) var(--ease-standard),
			filter var(--duration-normal) var(--ease-standard);
	}
	.brand-mark:hover .brand-symbol {
		color: var(--color-accent-hover);
		filter: drop-shadow(0 0 6px color-mix(in srgb, var(--color-accent) 25%, transparent));
	}
	@media (prefers-reduced-motion: reduce) {
		.brand-symbol {
			transition: none;
		}
	}
	.brand-copy {
		display: grid;
		gap: 0.1rem;
		line-height: 1.15;
	}
	.brand-copy strong {
		font: 600 1.0625rem var(--font-display);
		letter-spacing: 0.04em;
	}
	.brand-copy span {
		color: var(--color-text-subtle);
		font-family: var(--font-mono);
		font-size: var(--text-xs);
		letter-spacing: 0.02em;
	}
</style>
