<script lang="ts">
	import ArrowRight from '@lucide/svelte/icons/arrow-right';
	import { animate, scroll } from 'motion';
	import { onMount } from 'svelte';
	import { prefersReducedMotion } from '$lib/motion';
	import { DISCORD_URL, GITHUB_URL } from '$lib/site';
	import DiscordIcon from './icons/DiscordIcon.svelte';
	import GithubIcon from './icons/GithubIcon.svelte';

	let heroSection = $state<HTMLElement | undefined>();
	let heroParallax = $state<HTMLDivElement | undefined>();
	let scrollCue = $state<HTMLDivElement | undefined>();
	let reducedMotion = $state(false);

	onMount(() => {
		reducedMotion = prefersReducedMotion();
		if (reducedMotion || !heroSection) return;
		const disposers: VoidFunction[] = [];

		if (heroParallax) {
			disposers.push(
				scroll(animate(heroParallax, { y: [0, 56] }, { ease: 'linear' }), {
					target: heroSection,
					offset: ['start start', 'end start']
				})
			);
		}

		if (scrollCue) {
			disposers.push(
				scroll(animate(scrollCue, { opacity: [0.75, 0], y: [0, 12] }, { ease: 'linear' }), {
					target: heroSection,
					offset: ['start start', '25% start']
				})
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

	// Deterministic dusk embers & steel-blue river motes
	const motes = Array.from({ length: 22 }, (_, i) => ({
		x: ((i * 41 + 9) % 92) + 4,
		y: ((i * 37 + 22) % 74) + 18,
		size: 1.6 + (i % 3) * 0.9,
		delay: -((i * 1.43) % 10),
		duration: 7.5 + (i % 5) * 2.1,
		drift: (i % 2 === 0 ? 1 : -1) * (12 + (i % 4) * 6),
		opacity: 0.3 + (i % 4) * 0.14,
		warm: i % 3 === 0
	}));
</script>

<section
	bind:this={heroSection}
	class="hero-stage relative flex min-h-[96svh] w-full items-end overflow-hidden bg-[#0c141d] pt-24 pb-16 sm:pb-24"
	aria-labelledby="hero-title"
	style="--px: {px}; --py: {py};"
	onpointermove={handlePointerMove}
	onpointerleave={handlePointerLeave}
>
	<!-- Layer 1: Riverbank backdrop with Ken Burns settle + pointer depth -->
	<div
		bind:this={heroParallax}
		class="hero-parallax-layer pointer-events-none absolute inset-[-3%]"
		aria-hidden="true"
	>
		<div class="hero-backdrop pointer-events-none absolute inset-0 overflow-hidden">
			{#if reducedMotion}
				<img
					src="/images/hero-mudcrab-poster.webp"
					alt="Massive dragon talons descending into a misty Skyrim mountain valley, holding a crying gentleman mudcrab in a top hat and monocle"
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
			<div class="hero-atmosphere"></div>
			<div class="hero-mist hero-mist-back"></div>
			<div class="hero-mist hero-mist-front"></div>
		</div>
	</div>

	<!-- Scrim for editorial contrast -->
	<div
		class="pointer-events-none absolute inset-0"
		style="background: linear-gradient(to top, var(--color-base-100) 0%, rgba(12, 20, 29, 0.86) 16%, rgba(12, 20, 29, 0.45) 55%, rgba(12, 20, 29, 0.62) 100%), linear-gradient(to right, rgba(12, 20, 29, 0.88) 0%, rgba(12, 20, 29, 0.48) 52%, transparent 100%);"
		aria-hidden="true"
	></div>

	<!-- Layer 2: Ambient dusk embers & river mist motes -->
	<div class="hero-motes pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
		{#each motes as m, i (i)}
			<span
				class={['mote', m.warm ? 'mote-warm' : 'mote-cool']}
				style="
					left: {m.x}%;
					top: {m.y}%;
					width: {m.size}px;
					height: {m.size}px;
					--mote-delay: {m.delay}s;
					--mote-duration: {m.duration}s;
					--mote-drift: {m.drift}px;
					--mote-opacity: {m.opacity};
				"
			></span>
		{/each}
	</div>

	<!-- Layer 3: Choreographed foreground copy & actions -->
	<div
		data-theme="mudcrab"
		class="relative z-10 mx-auto w-full max-w-[var(--content-wide)] bg-transparent px-4 sm:px-6 lg:px-8"
	>
		<div class="max-w-3xl space-y-6">
			<h1
				id="hero-title"
				class="hero-title font-display text-[clamp(2.85rem,6.6vw,5.75rem)] font-bold tracking-tight text-base-content"
			>
				<span class="hero-title-sheen">Skyrim, rebuilt on a modern engine</span>
			</h1>

			<div class="hero-rule" aria-hidden="true"></div>

			<p class="hero-description max-w-xl text-base leading-relaxed text-base-content/85">
				An open-source Rust and Bevy engine for Skyrim Special Edition. Convert your copy once into
				SQLite, glTF, KTX2, and Luau, then walk Tamriel or build mods.
			</p>

			<div class="flex flex-wrap items-center gap-3 pt-1">
				<a
					id="hero-get-started"
					href="#paths"
					class="hero-btn hero-btn-primary hero-cta-1 btn gap-2 font-semibold btn-lg btn-primary"
				>
					<span>Choose your path</span>
					<ArrowRight size={18} class="hero-btn-arrow" aria-hidden="true" />
				</a>
				<a
					id="hero-github"
					href={GITHUB_URL}
					target="_blank"
					rel="noreferrer"
					class="hero-btn hero-btn-glass hero-cta-2 btn gap-2 border-secondary/60 bg-base-100/70 font-medium text-base-content backdrop-blur-xs btn-lg hover:border-accent hover:bg-base-200"
				>
					<GithubIcon size={18} />
					<span>GitHub</span>
				</a>
				<a
					id="hero-discord"
					href={DISCORD_URL}
					target="_blank"
					rel="noreferrer"
					class="hero-btn hero-btn-glass hero-cta-3 btn gap-2 border-secondary/60 bg-base-100/70 font-medium text-base-content backdrop-blur-xs btn-lg hover:border-accent hover:bg-base-200"
				>
					<DiscordIcon size={18} />
					<span>Discord</span>
				</a>
			</div>
		</div>
	</div>

	<!-- Subtle scroll cue -->
	<div
		bind:this={scrollCue}
		class="hero-scroll-cue pointer-events-none absolute bottom-5 left-1/2 -translate-x-1/2"
		aria-hidden="true"
	>
		<span class="scroll-line"></span>
	</div>
</section>

<style>
	.hero-stage {
		--px: 0;
		--py: 0;
	}

	/* --- Layer 1: Backdrop & River Mist --- */
	.hero-backdrop {
		transform: translate3d(calc(var(--px) * -18px), calc(var(--py) * -12px), 0);
		transition: transform 0.5s cubic-bezier(0.2, 0.8, 0.2, 1);
		will-change: transform;
	}

	.hero-media {
		transform: scale(1.015);
		will-change: transform;
	}

	.hero-atmosphere {
		position: absolute;
		inset: 0;
		background:
			radial-gradient(ellipse 48% 42% at 72% 48%, rgb(211 140 38 / 0.14) 0%, transparent 70%),
			radial-gradient(ellipse 55% 45% at 32% 35%, rgb(143 184 209 / 0.14) 0%, transparent 72%);
		mix-blend-mode: screen;
		animation: atmosphere-breathe 9s ease-in-out infinite alternate;
	}

	.hero-mist {
		position: absolute;
		left: -12%;
		right: -12%;
		bottom: 4%;
		height: 36%;
		border-radius: 50%;
		filter: blur(36px);
		pointer-events: none;
	}

	.hero-mist-back {
		background: radial-gradient(
			ellipse 65% 55% at 62% 65%,
			rgb(143 184 209 / 0.14) 0%,
			transparent 75%
		);
		animation: mist-drift-a 16s ease-in-out infinite alternate;
	}

	.hero-mist-front {
		background: radial-gradient(
			ellipse 55% 45% at 45% 75%,
			rgb(211 140 38 / 0.09) 0%,
			rgb(143 184 209 / 0.08) 45%,
			transparent 75%
		);
		animation: mist-drift-b 13s ease-in-out infinite alternate;
	}

	/* --- Layer 2: Ambient Motes --- */
	.hero-motes {
		transform: translate3d(calc(var(--px) * 14px), calc(var(--py) * 10px), 0);
		transition: transform 0.6s cubic-bezier(0.2, 0.8, 0.2, 1);
	}

	.mote {
		position: absolute;
		border-radius: 999px;
		opacity: 0;
		animation: mote-float var(--mote-duration) ease-in-out var(--mote-delay) infinite;
	}

	.mote-cool {
		background: radial-gradient(circle, #edf3f8 0%, #8fb8d1 55%, transparent 100%);
		box-shadow: 0 0 8px rgb(143 184 209 / 0.55);
	}

	.mote-warm {
		background: radial-gradient(circle, #ffe4b5 0%, #d38c26 55%, transparent 100%);
		box-shadow: 0 0 10px rgb(211 140 38 / 0.65);
	}

	/* --- Layer 3: Foreground Choreography --- */
	.hero-title {
		opacity: 0;
		animation: title-reveal 0.85s cubic-bezier(0.05, 0.7, 0.1, 1) 0.12s forwards;
	}

	.hero-title-sheen {
		display: inline-block;
		background: linear-gradient(
			112deg,
			#edf3f8 0%,
			#edf3f8 38%,
			#f5d08a 49%,
			#a8d0e8 54%,
			#edf3f8 64%,
			#edf3f8 100%
		);
		background-size: 230% 100%;
		background-position: 100% 0;
		-webkit-background-clip: text;
		background-clip: text;
		color: transparent;
		animation: title-sheen 1.4s cubic-bezier(0.25, 0.1, 0.25, 1) 0.55s forwards;
	}

	.hero-rule {
		width: 5.5rem;
		height: 2px;
		border-radius: 999px;
		background: linear-gradient(
			90deg,
			var(--color-primary, #d38c26),
			var(--color-accent, #8fb8d1),
			transparent
		);
		transform-origin: left center;
		transform: scaleX(0);
		opacity: 0;
		animation: rule-draw 0.65s cubic-bezier(0.22, 1, 0.36, 1) 0.28s forwards;
	}

	.hero-description {
		opacity: 0;
		animation: rise-in 0.65s cubic-bezier(0.05, 0.7, 0.1, 1) 0.34s forwards;
	}

	.hero-btn {
		position: relative;
		overflow: hidden;
		opacity: 0;
		transition:
			transform 0.22s cubic-bezier(0.2, 0.8, 0.2, 1),
			box-shadow 0.22s cubic-bezier(0.2, 0.8, 0.2, 1),
			border-color 0.22s ease,
			background-color 0.22s ease;
	}

	.hero-btn::after {
		content: '';
		position: absolute;
		inset: 0;
		background: linear-gradient(
			110deg,
			transparent 25%,
			rgb(255 255 255 / 0.22) 50%,
			transparent 75%
		);
		transform: translateX(-120%);
		transition: transform 0.55s cubic-bezier(0.22, 1, 0.36, 1);
		pointer-events: none;
	}

	.hero-btn:hover {
		transform: translateY(-2px);
	}

	.hero-btn:hover::after {
		transform: translateX(120%);
	}

	.hero-btn:active {
		transform: translateY(0) scale(0.98);
		transition-duration: 0.1s;
	}

	.hero-btn-primary:hover {
		box-shadow:
			0 12px 28px rgb(12 20 29 / 0.5),
			0 0 22px rgb(211 140 38 / 0.35);
	}

	.hero-btn-glass:hover {
		box-shadow:
			0 10px 24px rgb(12 20 29 / 0.45),
			0 0 18px rgb(143 184 209 / 0.18);
	}

	:global(.hero-btn-arrow) {
		transition: transform 0.22s cubic-bezier(0.2, 0.8, 0.2, 1);
	}

	.hero-btn-primary:hover :global(.hero-btn-arrow) {
		transform: translateX(4px);
	}

	.hero-cta-1 {
		animation: cta-in 0.5s cubic-bezier(0.05, 0.7, 0.1, 1) 0.44s forwards;
	}

	.hero-cta-2 {
		animation: cta-in 0.5s cubic-bezier(0.05, 0.7, 0.1, 1) 0.51s forwards;
	}

	.hero-cta-3 {
		animation: cta-in 0.5s cubic-bezier(0.05, 0.7, 0.1, 1) 0.58s forwards;
	}

	/* --- Scroll Cue --- */
	.hero-scroll-cue {
		opacity: 0;
		animation: fade-only 0.6s ease-out 0.9s forwards;
	}

	.scroll-line {
		display: block;
		width: 1px;
		height: 32px;
		background: linear-gradient(to bottom, transparent, rgb(143 184 209 / 0.8), transparent);
		animation: scroll-bob 2.4s ease-in-out infinite;
	}

	/* --- Keyframes --- */
	@keyframes backdrop-settle {
		from {
			transform: scale(1.075);
			filter: brightness(0.76) saturate(0.9);
		}
		to {
			transform: scale(1.015);
			filter: brightness(1) saturate(1);
		}
	}

	@keyframes atmosphere-breathe {
		0% {
			opacity: 0.6;
			transform: scale(1);
		}
		100% {
			opacity: 1;
			transform: scale(1.04);
		}
	}

	@keyframes mist-drift-a {
		0% {
			transform: translate3d(-4%, 0, 0) scaleX(1);
		}
		100% {
			transform: translate3d(5%, -6px, 0) scaleX(1.06);
		}
	}

	@keyframes mist-drift-b {
		0% {
			transform: translate3d(5%, 4px, 0) scaleX(1.04);
		}
		100% {
			transform: translate3d(-5%, -4px, 0) scaleX(0.98);
		}
	}

	@keyframes mote-float {
		0% {
			opacity: 0;
			transform: translate3d(0, 14px, 0) scale(0.7);
		}
		25% {
			opacity: var(--mote-opacity);
		}
		75% {
			opacity: var(--mote-opacity);
		}
		100% {
			opacity: 0;
			transform: translate3d(var(--mote-drift), -44px, 0) scale(1.1);
		}
	}

	@keyframes title-reveal {
		from {
			opacity: 0;
			transform: translateY(26px) scale(0.985);
			filter: blur(6px);
		}
		to {
			opacity: 1;
			transform: translateY(0) scale(1);
			filter: blur(0);
		}
	}

	@keyframes title-sheen {
		from {
			background-position: 100% 0;
		}
		to {
			background-position: 0% 0;
		}
	}

	@keyframes rule-draw {
		from {
			opacity: 0;
			transform: scaleX(0);
		}
		to {
			opacity: 1;
			transform: scaleX(1);
		}
	}

	@keyframes rise-in {
		from {
			opacity: 0;
			transform: translateY(18px);
		}
		to {
			opacity: 1;
			transform: translateY(0);
		}
	}

	@keyframes cta-in {
		from {
			opacity: 0;
			transform: translateY(14px) scale(0.96);
		}
		to {
			opacity: 1;
			transform: translateY(0) scale(1);
		}
	}

	@keyframes fade-only {
		to {
			opacity: 0.75;
		}
	}

	@keyframes scroll-bob {
		0%,
		100% {
			transform: translateY(-4px);
			opacity: 0.45;
		}
		50% {
			transform: translateY(5px);
			opacity: 0.95;
		}
	}

	/* --- Reduced Motion --- */
	@media (prefers-reduced-motion: reduce) {
		.hero-backdrop,
		.hero-media,
		.hero-atmosphere,
		.hero-mist,
		.hero-motes,
		.mote,
		.hero-title,
		.hero-title-sheen,
		.hero-rule,
		.hero-description,
		.hero-btn,
		.hero-scroll-cue,
		.scroll-line {
			animation: none !important;
			transition: none !important;
			transform: none !important;
			filter: none !important;
		}

		.hero-title,
		.hero-rule,
		.hero-description,
		.hero-btn {
			opacity: 1;
		}

		.mote,
		.hero-scroll-cue {
			display: none;
		}
	}
</style>
