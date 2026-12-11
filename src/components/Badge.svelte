<script lang="ts">
	import type { Snippet } from 'svelte';

	type Tone =
		| 'neutral'
		| 'accent'
		| 'success'
		| 'warning'
		| 'danger'
		| 'primary'
		| 'acceptance'
		| 'planned';
	type Size = 'sm' | 'md';

	let {
		tone = 'neutral',
		size = 'sm',
		uppercase = true,
		class: className = '',
		children,
		icon
	}: {
		tone?: Tone;
		size?: Size;
		uppercase?: boolean;
		class?: string;
		children: Snippet;
		icon?: Snippet;
	} = $props();
</script>

<span class={['badge', tone, size, className, { 'no-upper': !uppercase }]}>
	{#if icon}<span class="icon" aria-hidden="true">{@render icon()}</span>{/if}
	<span>{@render children()}</span>
</span>

<style>
	.badge {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 0.4rem;
		width: fit-content;
		border: 1px solid var(--color-border-strong);
		border-radius: var(--radius-pill);
		color: var(--color-text-muted);
		font-size: var(--text-xs);
		font-weight: 600;
		letter-spacing: 0.12em;
		line-height: 1;
		text-transform: uppercase;
		white-space: nowrap;
	}

	.no-upper {
		letter-spacing: normal;
		text-transform: none;
	}

	.sm {
		min-height: 1.5rem;
		padding: 0.35rem 0.6rem;
	}
	.md {
		min-height: 1.9rem;
		padding: 0.45rem 0.8rem;
		font-size: var(--text-sm);
	}

	.neutral {
		border-color: var(--color-border-strong);
		color: var(--color-text-muted);
	}
	.accent {
		border-color: color-mix(in srgb, var(--color-interactive), transparent 45%);
		color: var(--color-interactive);
		background: color-mix(in srgb, var(--color-interactive), transparent 90%);
	}
	.success {
		border-color: color-mix(in srgb, var(--color-success), transparent 45%);
		color: var(--color-success);
		background: color-mix(in srgb, var(--color-success), transparent 92%);
	}
	.warning {
		border-color: color-mix(in srgb, var(--color-warning), transparent 45%);
		color: var(--color-warning);
		background: color-mix(in srgb, var(--color-warning), transparent 92%);
	}
	.danger {
		border-color: color-mix(in srgb, var(--color-danger), transparent 45%);
		color: var(--color-danger);
		background: color-mix(in srgb, var(--color-danger), transparent 92%);
	}
	.primary,
	.acceptance {
		border-color: var(--color-primary);
		color: var(--color-text);
		background: color-mix(in oklab, var(--color-primary) 18%, transparent);
	}
	.planned {
		border-color: var(--color-secondary);
		color: var(--color-text-muted);
		background: transparent;
	}

	.icon {
		display: inline-flex;
		align-items: center;
	}
	.icon :global(svg) {
		width: 0.8rem;
		height: 0.8rem;
	}
	.md .icon :global(svg) {
		width: 0.95rem;
		height: 0.95rem;
	}
</style>
