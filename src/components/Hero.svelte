<script lang="ts">
	import ArrowRight from '@lucide/svelte/icons/arrow-right';
	import { animate, scroll } from 'motion';
	import { onMount } from 'svelte';
	import { EASE_CARVED, EASE_DECEL, prefersReducedMotion, tactile } from '$lib/motion';

	let heroSection = $state<HTMLElement | undefined>();
	let heroParallax = $state<HTMLDivElement | undefined>();
	let heroCopy = $state<HTMLDivElement | undefined>();
	let heroTitle = $state<HTMLHeadingElement | undefined>();
	let heroRule = $state<HTMLDivElement | undefined>();
	let heroDesc = $state<HTMLParagraphElement | undefined>();
	let heroCtaGroup = $state<HTMLDivElement | undefined>();
	let reducedMotion = $state(false);

	onMount(() => {
		reducedMotion = prefersReducedMotion();
		if (reducedMotion || !heroSection) return;
		const disposers: VoidFunction[] = [];

		if (heroParallax) {
			animate(heroParallax, { scale: [1.05, 1.01] }, { duration: 1.1, ease: EASE_CARVED });
			disposers.push(
				scroll(animate(heroParallax, { y: [0, 56] }, { ease: 'linear' }), {
					target: heroSection,
					offset: ['start start', 'end start']
				})
			);
		}

		if (heroCopy) {
			disposers.push(
				scroll(animate(heroCopy, { y: [0, -20], opacity: [1, 0.35] }, { ease: 'linear' }), {
					target: heroSection,
					offset: ['start start', '80% start']
				})
			);
		}

		if (heroTitle) {
			animate(
				heroTitle,
				{ opacity: [0, 1], y: [20, 0], scale: [0.99, 1] },
				{ duration: 0.75, delay: 0.08, ease: EASE_DECEL }
			);
		}

		if (heroRule) {
			animate(
				heroRule,
				{ opacity: [0, 1], scaleX: [0, 1] },
				{ duration: 0.55, delay: 0.22, ease: EASE_CARVED }
			);
		}

		if (heroDesc) {
			animate(
				heroDesc,
				{ opacity: [0, 1], y: [14, 0] },
				{ duration: 0.55, delay: 0.28, ease: EASE_CARVED }
			);
		}

		if (heroCtaGroup) {
			animate(
				heroCtaGroup,
				{ opacity: [0, 1], y: [12, 0] },
				{ duration: 0.48, delay: 0.36, ease: EASE_DECEL }
			);
		}

		return () => {
			for (const stop of disposers) stop();
		};
	});

	let px = $state(0);
	let py = $state(0);

	function handlePointerMove(event: PointerEvent) {
		if (event.pointerType !== 'mouse') return;
		const rect = (event.currentTarget as HTMLElement).getBoundingClientRect();
		px = (event.clientX - rect.left) / rect.width - 0.5;
		py = (event.clientY - rect.top) / rect.height - 0.5;
	}

	function handlePointerLeave() {
		px = 0;
		py = 0;
	}
</script>

<section
	bind:this={heroSection}
	class="hero-stage relative flex min-h-[94svh] w-full items-end overflow-hidden bg-[#0b0d10] pt-24 pb-16 sm:pb-24"
	aria-labelledby="hero-title"
	style="--px: {px}; --py: {py};"
	onpointermove={handlePointerMove}
	onpointerleave={handlePointerLeave}
>
	<div bind:this={heroParallax} class="pointer-events-none absolute inset-[-3%]" aria-hidden="true">
		<div class="hero-backdrop pointer-events-none absolute inset-0 overflow-hidden">
			{#if reducedMotion}
				<img
					src="/images/hero-mudcrab-poster.webp"
					alt="A misty Skyrim mountain valley with dragon talons holding a gentleman mudcrab"
					width="1920"
					height="1080"
					fetchpriority="high"
					class="hero-media h-full w-full object-cover object-[68%_center]"
				/>
			{:else}
				<video
					autoplay
					muted
					playsinline
					preload="auto"
					poster="/images/hero-mudcrab-poster.webp"
					width="1920"
					height="1080"
					class="hero-media h-full w-full object-cover object-[68%_center]"
				>
					<source src="/video/hero-mudcrab.webm" type="video/webm" />
					<source src="/video/hero-mudcrab.mp4" type="video/mp4" />
				</video>
			{/if}
		</div>
	</div>

	<div
		class="pointer-events-none absolute inset-0"
		style="background: linear-gradient(to top, var(--color-base-100) 0%, rgb(11 13 16 / 0.88) 18%, rgb(11 13 16 / 0.42) 56%, rgb(11 13 16 / 0.58) 100%), linear-gradient(to right, rgb(11 13 16 / 0.88) 0%, rgb(11 13 16 / 0.45) 52%, transparent 100%);"
		aria-hidden="true"
	></div>

	<div
		bind:this={heroCopy}
		data-theme="mudcrab"
		class="relative z-10 mx-auto w-full max-w-[var(--content-wide)] bg-transparent px-4 sm:px-6 lg:px-8"
	>
		<div class="max-w-3xl space-y-6">
			<h1
				bind:this={heroTitle}
				id="hero-title"
				class="font-display text-[clamp(2.85rem,6.6vw,5.75rem)] font-bold tracking-tight text-base-content"
			>
				Skyrim, rebuilt on a modern engine
			</h1>

			<div bind:this={heroRule} class="hero-rule" aria-hidden="true"></div>

			<p bind:this={heroDesc} class="max-w-xl text-base leading-relaxed text-base-content/85">
				An open-source Rust and Bevy engine for Skyrim Special Edition. Convert your install once
				and explore a streaming Tamriel.
			</p>

			<div bind:this={heroCtaGroup} class="pt-1">
				<a
					id="hero-get-started"
					href="#paths"
					use:tactile={{ hoverY: -2, pressScale: 0.975 }}
					class="hero-btn btn gap-2 font-semibold btn-lg btn-primary"
				>
					<span>Get started</span>
					<ArrowRight size={18} class="hero-btn-arrow" aria-hidden="true" />
				</a>
			</div>
		</div>
	</div>
</section>

<style>
	.hero-stage {
		--px: 0;
		--py: 0;
	}

	.hero-backdrop {
		transform: translate3d(calc(var(--px) * -14px), calc(var(--py) * -10px), 0);
		transition: transform 0.5s cubic-bezier(0.2, 0.8, 0.2, 1);
		will-change: transform;
	}

	.hero-media {
		transform: scale(1.015);
		will-change: transform;
	}

	.hero-rule {
		width: 5.5rem;
		height: 2px;
		border-radius: 999px;
		background: linear-gradient(
			90deg,
			var(--color-primary, #c9984a),
			var(--color-accent, #8cb5ca),
			transparent
		);
		transform-origin: left center;
	}

	.hero-btn {
		transition:
			box-shadow 0.2s cubic-bezier(0.22, 1, 0.36, 1),
			transform 0.2s cubic-bezier(0.22, 1, 0.36, 1);
	}

	.hero-btn:hover {
		transform: translateY(-2px);
		box-shadow: 0 12px 28px rgb(11 13 16 / 0.55);
	}

	.hero-btn:active {
		transform: translateY(0) scale(0.98);
		transition-duration: 0.1s;
	}

	:global(.hero-btn-arrow) {
		transition: transform 0.2s cubic-bezier(0.22, 1, 0.36, 1);
	}

	.hero-btn:hover :global(.hero-btn-arrow) {
		transform: translateX(4px);
	}

	@media (prefers-reduced-motion: reduce) {
		.hero-backdrop,
		.hero-media,
		.hero-rule,
		.hero-btn {
			animation: none !important;
			transition: none !important;
			transform: none !important;
		}
	}
</style>
