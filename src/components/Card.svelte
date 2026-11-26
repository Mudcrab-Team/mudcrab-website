<script lang="ts">
	import type { Snippet } from 'svelte';

	type Variant = 'default' | 'feature' | 'media' | 'interactive';

	let {
		variant = 'default',
		href,
		eyebrow,
		title,
		description,
		image,
		imageAlt,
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
		children?: Snippet;
		footer?: Snippet;
	} = $props();
</script>

<article class="card {variant}" class:has-image={image}>
	{#if href}
		<a class="card-link" {href} aria-label={title}>
			<div class="card-content">
				{#if image}<img src={image} alt={imageAlt ?? title ?? ''} loading="lazy" />{/if}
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
			{#if image}<img src={image} alt={imageAlt ?? title ?? ''} loading="lazy" />{/if}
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
		--card-cut: 10px;
		--card-cut-in: 11.41px;
		position: relative;
		overflow: hidden;
		border-radius: 0;
		background: color-mix(in srgb, var(--color-surface) 55%, transparent);
		clip-path: polygon(
			0 var(--card-cut),
			var(--card-cut) 0,
			100% 0,
			100% calc(100% - var(--card-cut)),
			calc(100% - var(--card-cut)) 100%,
			0 100%
		);
	}

	/* Hairline frame incl. notched corners: outer polygon minus inner polygon (evenodd). */
	.card::before {
		content: '';
		position: absolute;
		inset: 0;
		z-index: 2;
		pointer-events: none;
		background: var(--color-border);
		clip-path: polygon(
			evenodd,
			0 var(--card-cut),
			var(--card-cut) 0,
			100% 0,
			100% calc(100% - var(--card-cut)),
			calc(100% - var(--card-cut)) 100%,
			0 100%,
			0 var(--card-cut),
			1px calc(var(--card-cut-in) - 1px),
			1px calc(100% - 1px),
			calc(100% - var(--card-cut-in) + 1px) calc(100% - 1px),
			calc(100% - 1px) calc(100% - var(--card-cut-in) + 1px),
			calc(100% - 1px) 1px,
			calc(var(--card-cut-in) - 1px) 1px,
			1px calc(var(--card-cut-in) - 1px)
		);
		transition: background-color var(--duration-normal) var(--ease-standard);
	}

	/* Focus line: 2px accent rule growing from the left. */
	.card::after {
		content: '';
		position: absolute;
		top: 0;
		right: 0;
		left: 0;
		z-index: 3;
		height: 2px;
		pointer-events: none;
		background: var(--color-accent);
		transform: scaleX(0);
		transform-origin: left center;
		transition: transform var(--duration-normal) var(--ease-standard);
	}

	.card-content {
		height: 100%;
	}
	.card-body {
		padding: 1.35rem;
	}
	.card h3 {
		margin: 0.45rem 0 0.7rem;
		font-family: var(--font-heading);
		font-weight: 500;
		font-size: var(--text-xl);
	}
	.card p:not(.eyebrow) {
		font-size: var(--text-sm);
	}
	.card .eyebrow {
		margin: 0;
		font-size: var(--text-xs);
		font-weight: 400;
		text-transform: none;
		letter-spacing: 0;
		color: var(--color-text-subtle);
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

	.feature h3 {
		font-size: var(--text-2xl);
	}
	.media .card-body {
		padding-top: 1rem;
	}

	/* Interactive variants only: explicit variant or linked card. */
	.interactive:hover::before,
	.card:has(> .card-link):hover::before,
	.card:has(> .card-link:focus-visible)::before {
		background: var(--color-accent);
	}
	.interactive:hover::after,
	.card:has(> .card-link):hover::after,
	.card:has(> .card-link:focus-visible)::after {
		transform: scaleX(1);
	}

	.card-link {
		display: block;
		height: 100%;
		color: inherit;
		text-decoration: none;
	}
	.card-link:focus-visible {
		outline: none;
		box-shadow: inset var(--focus-ring);
	}
	.card-link:hover h3 {
		color: var(--color-accent);
	}
	.card-link h3 {
		transition: color var(--duration-normal) var(--ease-standard);
	}

	@media (prefers-reduced-motion: reduce) {
		.card::before,
		.card::after,
		.card-link h3 {
			transition: none;
		}
	}
</style>
