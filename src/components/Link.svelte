<script lang="ts">
	import ArrowRight from '@lucide/svelte/icons/arrow-right';
	import ArrowUpRight from '@lucide/svelte/icons/arrow-up-right';
	import type { Snippet } from 'svelte';

	type Variant = 'default' | 'muted' | 'inline';

	let {
		href,
		variant = 'default',
		external = false,
		arrow = false,
		underline = true,
		class: className = '',
		children
	}: {
		href: string;
		variant?: Variant;
		external?: boolean;
		arrow?: boolean;
		underline?: boolean;
		class?: string;
		children: Snippet;
	} = $props();
</script>

<a
	class={[`link ${variant} ${className}`, { 'no-underline': !underline }]}
	{href}
	target={external ? '_blank' : undefined}
	rel={external ? 'noopener noreferrer' : undefined}
>
	<span>{@render children()}</span>
	{#if external}
		<span class="sr-only"> (opens in new tab)</span>
		<ArrowUpRight class="link-icon" size={15} strokeWidth={1.75} aria-hidden="true" />
	{:else if arrow}
		<ArrowRight class="link-icon" size={15} strokeWidth={1.75} aria-hidden="true" />
	{/if}
</a>

<style>
	.link {
		display: inline-flex;
		align-items: center;
		gap: 0.45rem;
		width: fit-content;
		color: var(--color-link);
		font-size: var(--text-body);
		line-height: 1.4;
		text-underline-offset: 0.25em;
		transition:
			color var(--duration-normal) var(--ease-standard),
			gap var(--duration-normal) var(--ease-standard);
	}

	.default {
		min-height: 3rem;
	}

	@media (hover: hover) {
		.link:hover {
			color: var(--color-interactive-hover);
		}
	}

	@media (hover: hover) {
		.link:hover :global(.link-icon) {
			transform: translateX(2px);
		}
	}

	.link-icon {
		flex: 0 0 auto;
		transition: transform var(--duration-normal) var(--ease-standard);
	}

	.muted {
		color: var(--color-text-muted);
	}

	@media (hover: hover) {
		.muted:hover {
			color: var(--color-text);
		}
	}

	.inline {
		display: inline;
		width: auto;
		color: var(--color-link);
		font-weight: 500;
	}

	.inline :global(.link-icon) {
		display: inline;
		vertical-align: -0.15em;
		margin-left: 0.2em;
	}

	@media (hover: hover) {
		.inline:hover {
			color: var(--color-interactive-hover);
		}
	}

	.no-underline {
		text-decoration: none;
	}

	@media (hover: hover) {
		.no-underline:hover {
			text-decoration: underline;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.link,
		.link-icon {
			transition: none;
		}
	}
</style>
