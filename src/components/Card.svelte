<script lang="ts">
	import type { Snippet } from 'svelte';
	import { imageDimensions } from '#lib/images.ts';
	import { tactile, torchGlow } from '#lib/motion.ts';

	type Variant = 'default' | 'feature' | 'media' | 'interactive';

	let {
		variant = 'default',
		href,
		eyebrow,
		title,
		description,
		image,
		imageAlt,
		compact = false,
		class: className = '',
		children,
		footer
	}: {
		variant?: Variant;
		href?: string;
		eyebrow?: string;
		title?: string;
		description?: string;
		image?: string;
		imageAlt?: string;
		compact?: boolean;
		class?: string;
		children?: Snippet;
		footer?: Snippet;
	} = $props();

	const dims = $derived(image ? imageDimensions(image) : undefined);
</script>

<article
	class={[`card ${variant} ${className}`, { 'has-image': image, compact }]}
	use:tactile={variant === 'interactive'
		? { hoverY: -3, pressScale: 0.99 }
		: { hoverY: 0, pressScale: 1 }}
	use:torchGlow={variant === 'interactive' ? { tone: 'frost' } : undefined}
>
	{#if href}
		<a class="card-link" {href} aria-label={title}>
			<div class="card-content">
				{#if image}<img
						src={image}
						alt={imageAlt ?? title ?? ''}
						width={dims?.width}
						height={dims?.height}
						loading="lazy"
						decoding="async"
					/>{/if}
				{#if variant === 'media' && children}<div class="media-content">
						{@render children()}
					</div>{/if}
				<div class="card-body">
					{#if eyebrow}<p class="eyebrow">{eyebrow}</p>{/if}
					{#if title}<h3>{title}</h3>{/if}
					{#if description}<p>{description}</p>{/if}
					{#if children && variant !== 'media'}<div class="slot-content">
							{@render children()}
						</div>{/if}
				</div>
			</div>
		</a>
	{:else}
		<div class="card-content">
			{#if image}<img
					src={image}
					alt={imageAlt ?? title ?? ''}
					width={dims?.width}
					height={dims?.height}
					loading="lazy"
					decoding="async"
				/>{/if}
			{#if variant === 'media' && children}<div class="media-content">
					{@render children()}
				</div>{/if}
			<div class="card-body">
				{#if eyebrow}<p class="eyebrow">{eyebrow}</p>{/if}
				{#if title}<h3>{title}</h3>{/if}
				{#if description}<p>{description}</p>{/if}
				{#if children && variant !== 'media'}<div class="slot-content">
						{@render children()}
					</div>{/if}
			</div>
		</div>
	{/if}
	{#if footer}<div class="card-footer">{@render footer()}</div>{/if}
</article>

<style>
	.card {
		position: relative;
		display: flex;
		flex-direction: column;
		height: 100%;
		overflow: hidden;
		border: 1px solid var(--color-border-strong);
		border-radius: var(--radius-md);
		background:
			var(--tex-panel) 0 0 / 512px,
			var(--color-surface);
		box-shadow:
			inset 0 1px 0 color-mix(in oklab, var(--color-base-content) 6%, transparent),
			var(--shadow-sm);
	}

	.card-content {
		flex: 1 1 auto;
	}
	.card-body {
		padding: 1.35rem;
	}
	.compact .card-body {
		padding-block: 0.75rem;
	}
	.card h3 {
		margin: 0.45rem 0 0.7rem;
		font-size: var(--text-xl);
	}
	.card p:not(.eyebrow) {
		font-size: var(--text-sm);
	}
	.card .eyebrow {
		margin: 0;
		font-size: var(--text-caption);
		color: var(--color-base-content);
		font-weight: 600;
		letter-spacing: var(--tracking-label);
		text-transform: uppercase;
	}
	.card img {
		display: block;
		width: 100%;
		aspect-ratio: 16 / 9;
		object-fit: cover;
		border-bottom: 1px solid var(--color-border);
	}
	.media-content {
		border-bottom: 1px solid var(--color-border);
	}
	.media-content :global(img),
	.media-content :global(video) {
		display: block;
		width: 100%;
	}
	.card-footer {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		padding: 0 1.35rem 1.35rem;
	}
	.slot-content {
		margin-top: 1rem;
	}
	.slot-content:first-child {
		margin-top: 0;
	}

	.feature {
		background: linear-gradient(
			145deg,
			color-mix(in srgb, var(--color-surface-hover) 90%, transparent),
			color-mix(in srgb, var(--color-background-soft) 95%, transparent)
		);
	}
	.feature h3 {
		font-size: var(--text-2xl);
	}
	.media .card-body {
		padding-top: 1rem;
	}
	.interactive {
		transition:
			border-color var(--duration-normal) var(--ease-standard),
			transform var(--duration-normal) var(--ease-standard),
			box-shadow var(--duration-normal) var(--ease-standard);
	}
	@media (hover: hover) {
		.interactive:hover {
			border-color: var(--color-secondary-muted);
			box-shadow: var(--shadow-md);
			transform: translateY(-2px);
		}
	}

	.card-link {
		display: block;
		height: 100%;
		color: inherit;
		text-decoration: none;
	}
	.card-link:focus-visible {
		outline-offset: -4px;
	}
	@media (hover: hover) {
		.card-link:hover h3 {
			color: var(--color-interactive);
		}
	}
	.card-link h3 {
		transition: color var(--duration-normal) var(--ease-standard);
	}

	@media (prefers-reduced-motion: reduce) {
		.interactive,
		.card-link h3 {
			transition: none;
		}
	}
</style>
