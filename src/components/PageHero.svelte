<script lang="ts">
	import type { Snippet } from 'svelte';
	import { buildResponsiveSrcset, imageDimensions } from '#lib/images.ts';
	import { parallax } from '#lib/motion.ts';
	import { page } from '$app/state';
	import Discovered from './Discovered.svelte';
	import MastFx from './MastFx.svelte';

	let {
		title,
		image,
		width,
		height,
		position = 'center',
		mobilePosition = position,
		compact = false,
		night = false,
		scrim = false,
		fx,
		children,
		actions
	}: {
		title: string;
		image: string;
		width?: number;
		height?: number;
		position?: string;
		mobilePosition?: string;
		/** Shorter masthead for pages whose content should start high. */
		compact?: boolean;
		/** Grades daylight art down to dusk so the title holds. */
		night?: boolean;
		/** Extra shade behind the title for busy art. */
		scrim?: boolean;
		fx?: 'embers' | 'torch' | 'snow';
		children: Snippet;
		actions?: Snippet;
	} = $props();

	const dims = $derived(imageDimensions(image));
	const imgWidth = $derived(width ?? dims?.width);
	const imgHeight = $derived(height ?? dims?.height);
	const imgSrcset = $derived(buildResponsiveSrcset(image));
</script>

<!-- Loading-screen masthead: key art that melts into the page. On phones the art sits above the title. -->
<header
	data-theme="mudcrab"
	class="hero-head material bleed relative isolate flex items-end overflow-hidden pb-6 text-base-content md:pb-8 {compact
		? 'compact md:min-h-[22rem] md:pt-36'
		: 'md:min-h-[28rem] md:pt-32'}"
>
	<div class="media absolute inset-0 -z-20 overflow-hidden">
		{#if compact}
			<picture class="block h-full w-full">
				{#if imgSrcset}
					<source type="image/webp" srcset={imgSrcset} sizes="100vw" />
				{/if}
				<img
					src={image}
					srcset={imgSrcset}
					sizes={imgSrcset ? '100vw' : undefined}
					alt=""
					role="presentation"
					width={imgWidth}
					height={imgHeight}
					fetchpriority="high"
					decoding="async"
					class="art h-full w-full object-cover {night ? 'night' : ''}"
					style="--pos: {position}; --pos-m: {mobilePosition}"
				/>
			</picture>
		{:else}
			<picture class="block h-full w-full">
				{#if imgSrcset}
					<source type="image/webp" srcset={imgSrcset} sizes="100vw" />
				{/if}
				<img
					use:parallax={{ offset: 12, scale: 1.04 }}
					src={image}
					srcset={imgSrcset}
					sizes={imgSrcset ? '100vw' : undefined}
					alt=""
					role="presentation"
					width={imgWidth}
					height={imgHeight}
					fetchpriority="high"
					decoding="async"
					class="art h-full w-full object-cover {night ? 'night' : ''}"
					style="--pos: {position}; --pos-m: {mobilePosition}"
				/>
			</picture>
		{/if}
		<div class="veil absolute inset-0 {scrim ? 'scrim' : ''}" aria-hidden="true"></div>
	</div>
	{#if fx}<div class="absolute inset-0 -z-10"><MastFx kind={fx} /></div>{/if}
	<Discovered path={page.url.pathname} />
	<div class="wrap relative {compact ? 'max-md:pt-[17rem]' : 'max-md:pt-64'}">
		<h1 class="text-h1 [text-shadow:0_2px_24px_rgb(0_0_0/0.8)]">{title}</h1>
		<div
			class="mt-4 h-px w-[min(30rem,80%)] bg-gradient-to-r from-primary via-secondary to-transparent"
			aria-hidden="true"
		></div>
		<div class="prose-measure mt-4 [text-shadow:0_1px_14px_rgb(0_0_0/0.9)]">
			{@render children()}
		</div>
		{#if actions}<div class="mt-6 flex flex-wrap gap-4">{@render actions()}</div>{/if}
	</div>
</header>

<style>
	.media {
		mask-image: linear-gradient(black 68%, transparent);
	}
	.art {
		object-position: var(--pos);
	}
	.night {
		filter: brightness(0.72) saturate(0.75) contrast(1.2);
	}
	.veil {
		background:
			linear-gradient(
				90deg,
				color-mix(in srgb, var(--color-scrim) 90%, transparent),
				color-mix(in srgb, var(--color-scrim) 60%, transparent) 45%,
				transparent 75%
			),
			linear-gradient(color-mix(in srgb, var(--color-scrim) 55%, transparent), transparent 35%);
	}
	.veil.scrim {
		background:
			linear-gradient(90deg, rgb(16 20 29 / 0.85) 0%, rgb(16 20 29 / 0.7) 48%, transparent 80%),
			linear-gradient(color-mix(in srgb, var(--color-scrim) 35%, transparent), transparent 28%);
	}
	@media (min-width: 768px) {
		.media {
			top: 4.5rem;
		}
	}
	:global([data-theme='mudcrab-light']) .hero-head {
		border-bottom: 2px solid var(--color-primary);
	}
	@media (max-width: 767px) {
		.media {
			bottom: auto;
			top: 4.5rem;
			height: 17rem;
			mask-image: linear-gradient(transparent, black 8%, black 74%, transparent);
		}
		.compact .media {
			height: 13.5rem;
		}
		.art {
			object-position: var(--pos-m);
		}
		.veil,
		.veil.scrim {
			background: linear-gradient(
				transparent 45%,
				color-mix(in srgb, var(--color-scrim) 88%, transparent) 80%
			);
		}
	}
</style>
