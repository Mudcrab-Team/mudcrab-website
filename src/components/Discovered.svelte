<script lang="ts">
	import { prefersReducedMotion } from '#lib/motion.ts';

	let { path }: { path: string } = $props();

	const places: Record<string, string> = {
		'/play': 'The Trailhead',
		'/modding': 'The Workshop',
		'/roadmap': 'The Quest Journal',
		'/releases': 'The Chronicle'
	};

	let place = $state('');

	// Each page announces itself once per visit, the first time you reach it.
	$effect(() => {
		const name = places[path];
		place = '';
		if (!name || prefersReducedMotion()) return;
		const key = `discovered:${path}`;
		try {
			if (sessionStorage.getItem(key)) return;
		} catch {
			return;
		}
		place = name;
		sessionStorage.setItem(key, '1');
		const hide = setTimeout(() => (place = ''), 3400);
		return () => {
			clearTimeout(hide);
		};
	});
</script>

{#if place}
	<div
		data-theme="mudcrab"
		class="discovered pointer-events-none absolute inset-x-0 top-20 z-10 px-4 py-1 text-center text-base-content md:top-24 md:right-[var(--page-gutter)] md:left-auto md:px-12 md:py-4"
		aria-hidden="true"
	>
		<p class="word font-display text-sm tracking-[0.5em] text-primary uppercase">Discovered</p>
		<p class="name font-display text-[clamp(1.25rem,2.4vw,2rem)] font-semibold uppercase">
			{place}
		</p>
		<div class="rule rule-diamond mt-2"><span></span></div>
	</div>
{/if}

<style>
	.discovered {
		background: linear-gradient(
			transparent,
			color-mix(in srgb, var(--color-scrim) 97%, transparent) 22%,
			color-mix(in srgb, var(--color-scrim) 97%, transparent) 78%,
			transparent
		);
		text-shadow: 0 2px 18px rgb(0 0 0);
		animation: stay 3400ms linear both;
	}
	.name {
		animation: settle 360ms var(--ease-standard) both;
	}
	.word {
		animation: settle 320ms var(--ease-standard) 40ms both;
	}
	.rule {
		animation: unfurl 340ms var(--ease-standard) 40ms both;
	}
	@media (max-width: 767px) {
		.rule {
			display: none;
		}
	}
	@keyframes stay {
		0%,
		78% {
			opacity: 1;
		}
		100% {
			opacity: 0;
		}
	}
	@keyframes settle {
		from {
			opacity: 0;
			transform: translateY(10px) scale(1.06);
		}
	}
	@keyframes unfurl {
		from {
			transform: scaleX(0);
		}
	}
</style>
