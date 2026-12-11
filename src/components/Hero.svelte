<script lang="ts">
	import ArrowRight from '@lucide/svelte/icons/arrow-right';
	import { resolve } from '$app/paths';
	import { buildResponsiveSrcset } from '#lib/images.ts';
	import { EASE } from '#lib/motion.ts';
	import Button from './Button.svelte';
	import Link from './Link.svelte';
	import Mist from './Mist.svelte';

	const easeCss = `cubic-bezier(${EASE.join(',')})`;
	const heroSrc = '/images/showcase-03.webp';
	const heroSrcset = buildResponsiveSrcset(heroSrc);
</script>

<svelte:head>
	{#if heroSrcset}
		<link
			rel="preload"
			as="image"
			href={heroSrc}
			imagesrcset={heroSrcset}
			imagesizes="100vw"
			fetchpriority="high"
		/>
	{/if}
</svelte:head>

<div
	role="region"
	data-theme="mudcrab"
	style:--ease={easeCss}
	class="material relative isolate flex flex-col overflow-hidden pb-6 text-base-content md:min-h-[max(36rem,100svh)] md:justify-end md:pt-28 md:pb-16"
	aria-labelledby="hero-title"
>
	<div class="stage -z-20">
		<div class="media">
			<picture class="block h-full w-full">
				{#if heroSrcset}
					<source type="image/webp" srcset={heroSrcset} sizes="100vw" />
				{/if}
				<img
					src={heroSrc}
					srcset={heroSrcset}
					sizes="100vw"
					alt="Whiterun on its hill below snow-capped mountains, rendered in the Mudcrab engine"
					width="1600"
					height="900"
					fetchpriority="high"
					decoding="async"
					class="art"
				/>
			</picture>
		</div>
		<div class="grade" aria-hidden="true">
			<div class="veil absolute inset-0"></div>
			<div class="town-lift absolute inset-0"></div>
			<Mist />
		</div>
	</div>

	<div class="wrap relative">
		<div class="w-fit max-w-full [text-shadow:0_2px_22px_rgb(0_0_0/0.9)]">
			<h1 id="hero-title">
				<span class="enter text-display block tracking-[0.04em]" style="--delay: 0ms">Mudcrab</span>

				<span
					class="enter text-h2 mt-4 block max-w-[24ch] leading-tight tracking-[0.06em] text-balance"
					style="--delay: 60ms"
				>
					Rebuilding Skyrim on a modern engine
				</span>
			</h1>
		</div>
		<p
			style="--delay: 110ms"
			class="enter text-lead mt-4 max-w-[34rem] [text-shadow:0_1px_14px_rgb(0_0_0/0.95)] md:mt-6"
		>
			An open-source engine for Skyrim Special Edition, written in Rust on Bevy. Early development:
			not yet playable as a game.
		</p>
		<div
			class="mt-4 flex flex-col items-start gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:gap-6 md:mt-8"
		>
			<Button href={resolve('play')} variant="primary" size="lg" class="w-full sm:w-auto">
				Try Mudcrab
				{#snippet trailing()}
					<ArrowRight size={19} aria-hidden="true" />
				{/snippet}
			</Button>
			<Link href="#status" arrow>See what works today</Link>
		</div>
	</div>
</div>

<style>
	.town-lift {
		opacity: 0;
		background: radial-gradient(
			ellipse 46% 52% at 68% 55%,
			color-mix(in srgb, var(--color-scrim) 85%, transparent) 0%,
			color-mix(in srgb, var(--color-scrim) 45%, transparent) 55%,
			transparent 85%
		);
	}
	/* On load: title (+0ms), tagline (+60ms), and copy (+110ms) settle while CTAs are immediately ready and town detail lifts. */
	@media (prefers-reduced-motion: no-preference) {
		.enter {
			animation: enter 240ms var(--ease, var(--ease-standard)) var(--delay, 0ms) both;
		}
		.town-lift {
			animation: lift-town 560ms var(--ease, var(--ease-standard)) 140ms both;
		}
	}
	@keyframes enter {
		from {
			transform: translateY(8px);
		}
	}
	@keyframes lift-town {
		from {
			opacity: 1;
		}
		to {
			opacity: 0;
		}
	}
	.stage,
	.media,
	.grade {
		position: absolute;
		inset: 0;
	}
	/* Wide screens: the footage starts under the header so the scene stays clear of it. */
	@media (min-width: 768px) {
		.stage {
			top: 4.5rem;
		}
	}
	.stage {
		isolation: isolate;
	}
	.art {
		width: 100%;
		height: 100%;
		object-fit: cover;
		object-position: 30% 40%;
		filter: saturate(1.1) contrast(1.05);
	}
	/* Pulls the footage toward the night blue of the painted art */
	.veil {
		background:
			linear-gradient(
				180deg,
				color-mix(in srgb, var(--color-scrim) 85%, transparent) 0%,
				transparent 55%
			),
			linear-gradient(
				90deg,
				color-mix(in srgb, var(--color-scrim) 82%, transparent) 0%,
				color-mix(in srgb, var(--color-scrim) 45%, transparent) 45%,
				transparent 72%
			),
			linear-gradient(
				0deg,
				var(--color-scrim) 0%,
				color-mix(in srgb, var(--color-scrim) 68%, transparent) 14%,
				transparent 38%
			);
	}
	/* Phones: a tall band framing Whiterun above the title, melting into the dark ground. */
	@media (max-width: 767px) {
		.stage {
			position: relative;
			inset: auto;
			height: min(90vw, 24rem);
			margin-top: 4.5rem;
			mask-image: linear-gradient(black 58%, transparent);
		}
		.art {
			object-position: 60% 35%;
		}
		.veil {
			background:
				linear-gradient(
					180deg,
					color-mix(in srgb, var(--color-scrim) 85%, transparent) 0%,
					transparent 55%
				),
				linear-gradient(
					0deg,
					var(--color-scrim) 0%,
					color-mix(in srgb, var(--color-scrim) 72%, transparent) 22%,
					transparent 50%
				);
		}
	}
</style>
