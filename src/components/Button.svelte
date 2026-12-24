<script lang="ts">
	import type { Snippet } from 'svelte';

	type Variant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'button';
	type Size = 'sm' | 'md' | 'lg';

	let {
		variant = 'secondary',
		size = 'md',
		type = 'button',
		href,
		target,
		disabled = false,
		loading = false,
		iconOnly = false,
		ref = $bindable<HTMLElement | null>(null),
		label,
		onclick,
		class: className = '',
		children,
		leading,
		trailing,
		...rest
	}: {
		variant?: Variant;
		size?: Size;
		type?: 'button' | 'submit' | 'reset';
		href?: string;
		target?: string;
		disabled?: boolean;
		loading?: boolean;
		iconOnly?: boolean;
		ref?: HTMLElement | null;
		label?: string;
		// oxlint-disable-next-line no-unused-vars
		onclick?: (event: MouseEvent) => void;
		class?: string;
		children?: Snippet;
		leading?: Snippet;
		trailing?: Snippet;
		[key: string]: unknown;
	} = $props();

	const rawLabel = $derived(label ?? (rest['aria-label'] as string | undefined));
	const ariaLabel = $derived(
		rawLabel && href && target === '_blank' && !/opens in new tab/i.test(rawLabel)
			? `${rawLabel} (opens in new tab)`
			: rawLabel
	);
</script>

{#snippet content()}
	{#if loading}
		<span class="spinner" aria-hidden="true"></span>
	{:else if leading}
		<span class="icon" aria-hidden="true">{@render leading()}</span>
	{/if}
	{#if children}{@render children()}{/if}
	{#if href && target === '_blank' && !label && !rest['aria-label']}
		<span class="sr-only"> (opens in new tab)</span>
	{/if}
	{#if !loading && trailing}
		<span class="icon" aria-hidden="true">{@render trailing()}</span>
	{/if}
{/snippet}

{#if href}
	<a
		bind:this={ref}
		{...rest}
		class={[
			`button ${variant} ${size} ${className}`,
			{ 'icon-only': iconOnly || variant === 'button' }
		]}
		{href}
		{target}
		rel={target === '_blank' ? 'noopener noreferrer' : undefined}
		aria-label={ariaLabel}
		aria-busy={loading}
		{onclick}
	>
		{@render content()}
	</a>
{:else}
	<button
		bind:this={ref}
		{...rest}
		class={[
			`button ${variant} ${size} ${className}`,
			{ 'icon-only': iconOnly || variant === 'button' }
		]}
		{type}
		disabled={disabled || loading}
		aria-label={label ?? (rest['aria-label'] as string | undefined)}
		aria-busy={loading}
		{onclick}
	>
		{@render content()}
	</button>
{/if}

<style>
	.button {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 0.6rem;
		min-height: 3rem;
		padding: 0.65rem 1.25rem;
		border: 1px solid var(--color-border-strong);
		border-radius: var(--radius-sm);
		background: transparent;
		color: var(--color-text);
		font-size: var(--text-body);
		font-weight: 600;
		letter-spacing: 0.1em;
		line-height: 1;
		white-space: nowrap;
		text-decoration: none;
		text-transform: uppercase;
		cursor: pointer;
		transition:
			background var(--duration-fast) var(--ease-standard),
			border-color var(--duration-fast) var(--ease-standard),
			color var(--duration-fast) var(--ease-standard),
			transform var(--duration-fast) var(--ease-standard),
			box-shadow var(--duration-fast) var(--ease-standard);
	}

	@media (hover: hover) {
		.button:hover:not(:disabled) {
			border-color: var(--color-interactive);
			background: var(--color-surface-hover);
			box-shadow: var(--shadow-sm);
			transform: translateY(-1.5px);
		}
	}

	.button:active:not(:disabled) {
		box-shadow: none;
		transform: translateY(0) scale(0.96);
	}

	.primary {
		border-color: var(--color-primary);
		background: var(--color-primary);
		color: var(--color-primary-content);
	}

	@media (hover: hover) {
		.primary:hover:not(:disabled) {
			border-color: var(--color-primary);
			background: color-mix(in oklab, var(--color-primary) 88%, white);
		}
	}

	.ghost {
		border-color: transparent;
		color: var(--color-interactive);
	}

	@media (hover: hover) {
		.ghost:hover:not(:disabled) {
			border-color: var(--color-border);
		}
	}

	.danger {
		border-color: color-mix(in srgb, var(--color-danger), transparent 40%);
		color: var(--color-danger);
	}

	@media (hover: hover) {
		.danger:hover:not(:disabled) {
			background: var(--color-danger-surface);
		}
	}

	.icon-only {
		width: 3rem;
		min-width: 3rem;
		padding: 0;
		border-radius: var(--radius-md);
	}

	.sm {
		min-height: 3rem;
		padding: 0.5rem 0.75rem;
	}
	.lg {
		min-height: 3.5rem;
		padding: 0.8rem 1.5rem;
	}
	.icon-only.sm {
		width: 3rem;
		min-width: 3rem;
	}
	.icon-only.lg {
		width: 3.5rem;
		min-width: 3.5rem;
	}

	.icon,
	.spinner {
		display: inline-flex;
		flex: 0 0 auto;
		align-items: center;
		justify-content: center;
	}
	.icon :global(svg),
	.icon :global(img) {
		width: 1rem;
		height: 1rem;
	}
	.icon :global(img) {
		display: block;
	}
	.icon-only :global(svg) {
		width: 1.1rem;
		height: 1.1rem;
	}
	.icon-only.sm :global(svg) {
		width: 1.05rem;
		height: 1.05rem;
	}
	.icon-only.lg :global(svg) {
		width: 1.2rem;
		height: 1.2rem;
	}
	.spinner {
		width: 0.9rem;
		height: 0.9rem;
		border: 2px solid currentColor;
		border-right-color: transparent;
		border-radius: 50%;
		animation: spin 0.7s linear infinite;
	}

	:disabled {
		opacity: 0.45;
		cursor: not-allowed;
	}

	@keyframes spin {
		to {
			transform: rotate(360deg);
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.button {
			transition: none;
		}
		.button:hover:not(:disabled),
		.button:active:not(:disabled) {
			transform: none;
		}
		.spinner {
			animation: none;
			border-right-color: currentColor;
			opacity: 0.7;
		}
	}
</style>
