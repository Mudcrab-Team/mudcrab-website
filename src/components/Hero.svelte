<script lang="ts">
	import Download from '@lucide/svelte/icons/download';
	import { resolve } from '$app/paths';
	import { buildResponsiveSrcset } from '#lib/images.ts';
	import { EASE } from '#lib/motion.ts';
	import { DISCORD_URL, GITHUB_URL } from '#lib/site.ts';

	const easeCss = `cubic-bezier(${EASE.join(',')})`;
	const heroSrc = '/images/hero-mountain.webp';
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

<section
	data-theme="mudcrab"
	style:--ease={easeCss}
	class="hero-root relative isolate flex min-h-[100svh] flex-col justify-between overflow-hidden bg-[#06090d] text-[#eef2f6]"
	aria-labelledby="hero-title"
>
	<!-- Full-bleed atmospheric background -->
	<div class="stage -z-20" aria-hidden="true">
		<picture class="block h-full w-full">
			{#if heroSrcset}
				<source type="image/webp" srcset={heroSrcset} sizes="100vw" />
			{/if}
			<img
				src={heroSrc}
				srcset={heroSrcset}
				sizes="100vw"
				alt=""
				width="1600"
				height="900"
				fetchpriority="high"
				decoding="async"
				class="art"
			/>
		</picture>
		<div class="veil absolute inset-0"></div>
	</div>

	<!-- Spacer for fixed translucent header -->
	<div class="h-18 shrink-0" aria-hidden="true"></div>

	<!-- Left-aligned hero content -->
	<div class="wrap relative flex flex-1 flex-col justify-center py-12 md:py-16">
		<div class="max-w-[38rem]">
			<p class="eyebrow enter" style="--delay: 0ms">Open-source · Rust &amp; Bevy</p>

			<h1 id="hero-title" class="headline enter mt-4" style="--delay: 50ms">
				Skyrim rebuilt in Bevy
			</h1>

			<p class="subtitle enter mt-4" style="--delay: 100ms">
				An open-source engine reimplementation, built by fans for fans.
			</p>

			<div class="mt-8 flex flex-wrap items-center gap-3.5">
				<a href={resolve('play')} class="nordic-btn nordic-btn-primary">
					<span class="frame" aria-hidden="true">
						<span class="corner tl"></span>
						<span class="corner tr"></span>
						<span class="corner bl"></span>
						<span class="corner br"></span>
					</span>
					<Download size={16} strokeWidth={2} aria-hidden="true" />
					<span>Download</span>
				</a>

				<a
					href={DISCORD_URL}
					target="_blank"
					rel="noopener noreferrer"
					class="nordic-btn nordic-btn-secondary"
				>
					<span class="frame" aria-hidden="true">
						<span class="corner tl"></span>
						<span class="corner tr"></span>
						<span class="corner bl"></span>
						<span class="corner br"></span>
					</span>
					<span>Discord</span>
				</a>

				<a
					href={GITHUB_URL}
					target="_blank"
					rel="noopener noreferrer"
					class="nordic-btn nordic-btn-secondary"
				>
					<span class="frame" aria-hidden="true">
						<span class="corner tl"></span>
						<span class="corner tr"></span>
						<span class="corner bl"></span>
						<span class="corner br"></span>
					</span>
					<span>GitHub</span>
				</a>
			</div>
		</div>
	</div>

	<!-- Bottom subtle metadata bar -->
	<div class="wrap relative pb-7 md:pb-9">
		<div class="hero-rule mb-5" aria-hidden="true"></div>
		<p class="meta-line">
			<span>Engine: Bevy</span>
			<span class="dot" aria-hidden="true">•</span>
			<span>Open Source</span>
			<span class="dot" aria-hidden="true">•</span>
			<span>Built by fans</span>
		</p>
	</div>
</section>

<style>
	.stage {
		position: absolute;
		inset: 0;
		isolation: isolate;
	}

	.art {
		width: 100%;
		height: 100%;
		object-fit: cover;
		object-position: 62% 45%;
	}

	.veil {
		background:
			linear-gradient(
				90deg,
				rgb(5 8 11 / 0.92) 0%,
				rgb(5 8 11 / 0.72) 28%,
				rgb(5 8 11 / 0.25) 54%,
				rgb(5 8 11 / 0.08) 100%
			),
			linear-gradient(180deg, rgb(5 8 11 / 0.45) 0%, transparent 22%, transparent 78%, rgb(5 8 11 / 0.78) 100%);
	}

	.eyebrow {
		margin: 0;
		font-family: var(--font-body);
		font-size: 0.75rem;
		font-weight: 500;
		letter-spacing: 0.22em;
		text-transform: uppercase;
		color: #b7c0c9;
	}

	.headline {
		margin: 0;
		font-family: Georgia, 'Liberation Serif', 'DejaVu Serif', 'Times New Roman', serif;
		font-size: clamp(2.15rem, 5.2vw, 3.85rem);
		font-weight: 400;
		line-height: 1.08;
		letter-spacing: -0.015em;
		text-transform: none;
		color: #f3f6f8;
		text-shadow: 0 2px 24px rgb(0 0 0 / 0.65);
	}

	.subtitle {
		margin: 0;
		font-family: var(--font-body);
		font-size: clamp(1rem, 1.35vw, 1.15rem);
		font-weight: 400;
		line-height: 1.5;
		color: #bcc5cd;
		text-shadow: 0 1px 14px rgb(0 0 0 / 0.75);
	}

	/* Ornate Skyrim-inspired double-bordered corner-bracket buttons */
	.nordic-btn {
		position: relative;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 0.5rem;
		min-height: 2.75rem;
		padding: 0.55rem 1.35rem;
		font-family: var(--font-body);
		font-size: 0.9375rem;
		font-weight: 500;
		letter-spacing: 0.03em;
		line-height: 1;
		text-decoration: none;
		white-space: nowrap;
		transition:
			background-color 160ms var(--ease-standard),
			border-color 160ms var(--ease-standard),
			color 160ms var(--ease-standard),
			transform 160ms var(--ease-standard);
	}

	.nordic-btn-primary {
		background-color: #e6ebf0;
		color: #11161c;
		border: 1px solid #d4dbe2;
		box-shadow: 0 4px 18px rgb(0 0 0 / 0.35);
	}

	.nordic-btn-primary .frame {
		border-color: rgb(25 35 45 / 0.38);
	}

	.nordic-btn-primary .corner {
		border-color: rgb(25 35 45 / 0.55);
	}

	.nordic-btn-secondary {
		background-color: rgb(14 19 24 / 0.45);
		color: #e5eaee;
		border: 1px solid rgb(208 218 228 / 0.42);
		backdrop-filter: blur(6px);
	}

	.nordic-btn-secondary .frame {
		border-color: rgb(208 218 228 / 0.28);
	}

	.nordic-btn-secondary .corner {
		border-color: rgb(225 232 238 / 0.6);
	}

	.frame {
		pointer-events: none;
		position: absolute;
		inset: 3px;
		border: 1px solid transparent;
	}

	.corner {
		position: absolute;
		width: 5px;
		height: 5px;
		border: 1px solid transparent;
	}
	.corner.tl {
		top: -1px;
		left: -1px;
		border-right: 0;
		border-bottom: 0;
	}
	.corner.tr {
		top: -1px;
		right: -1px;
		border-left: 0;
		border-bottom: 0;
	}
	.corner.bl {
		bottom: -1px;
		left: -1px;
		border-right: 0;
		border-top: 0;
	}
	.corner.br {
		bottom: -1px;
		right: -1px;
		border-left: 0;
		border-top: 0;
	}

	@media (hover: hover) {
		.nordic-btn-primary:hover {
			background-color: #f4f7fa;
			transform: translateY(-1px);
		}
		.nordic-btn-secondary:hover {
			background-color: rgb(25 34 44 / 0.72);
			border-color: rgb(235 240 245 / 0.68);
			color: #ffffff;
			transform: translateY(-1px);
		}
	}

	.nordic-btn:focus-visible {
		outline: 2px solid #e6ebf0;
		outline-offset: 3px;
	}

	.hero-rule {
		height: 1px;
		background: linear-gradient(
			90deg,
			rgb(255 255 255 / 0.22) 0%,
			rgb(255 255 255 / 0.14) 70%,
			rgb(255 255 255 / 0.06) 100%
		);
	}

	.meta-line {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.75rem;
		margin: 0;
		font-family: var(--font-body);
		font-size: 0.875rem;
		font-weight: 400;
		letter-spacing: 0.02em;
		color: #9ba5af;
	}

	.dot {
		opacity: 0.72;
		font-size: 0.9em;
	}

	@media (prefers-reduced-motion: no-preference) {
		.enter {
			animation: enter 280ms var(--ease, var(--ease-standard)) var(--delay, 0ms) both;
		}
	}

	@keyframes enter {
		from {
			transform: translateY(8px);
		}
	}

	@media (max-width: 767px) {
		.art {
			object-position: 75% 40%;
		}
		.veil {
			background:
				linear-gradient(180deg, rgb(5 8 11 / 0.55) 0%, rgb(5 8 11 / 0.75) 55%, rgb(5 8 11 / 0.94) 100%);
		}
	}
</style>
