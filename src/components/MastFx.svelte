<script lang="ts">
	import { ambient } from '#lib/motion.ts';

	/** One quiet signature motion per masthead. Decorative; transform and opacity only. */
	let { kind }: { kind: 'embers' | 'torch' | 'snow' } = $props();
	const eases = [
		'cubic-bezier(0.2,0.6,0.5,1)',
		'cubic-bezier(0.5,0,0.7,1)',
		'ease-in-out',
		'linear'
	];
	const specks = $derived(
		Array.from({ length: 2 }, (_, i) => ({
			x: (i * 37 + 5) % 100,
			d: 20 + ((i * 7) % 8),
			delay: -((i * 13) % 11),
			s: 1.5 + ((i * 5) % 8) / 2,
			dx: ((i * 13) % 30) - 15,
			sway: ((i * 11) % 16) - 8,
			ease: eases[i % eases.length]
		}))
	);
</script>

<div
	use:ambient
	class="fx fx-{kind} pointer-events-none absolute inset-0 overflow-hidden"
	aria-hidden="true"
>
	{#if kind === 'torch'}
		<span class="glow"></span>
	{:else}
		<div class="field">
			{#each specks as p, i (i)}
				<span
					style="left:{p.x}%;--d:{p.d}s;--delay:{p.delay}s;--s:{p.s}px;--dx:{p.dx}px;--sway:{p.sway}px;--ease:{p.ease}"
				>
					<i></i>
				</span>
			{/each}
		</div>
	{/if}
</div>

<style>
	.field {
		position: absolute;
		inset: 0;
	}
	.fx-embers .field {
		left: 52%;
	}
	.field span {
		position: absolute;
		top: 0;
		height: 100%;
		opacity: 0;
		animation: rise var(--d) var(--ease) var(--delay) 3;
	}
	.field i {
		position: absolute;
		bottom: 0;
		width: var(--s);
		height: var(--s);
		border-radius: var(--radius-pill);
		background: #ffb347;
		box-shadow: 0 0 8px 2px rgb(255 122 30 / 0.7);
	}
	.fx-snow .field span {
		animation-name: fall;
	}
	.fx-snow .field i {
		bottom: auto;
		top: 0;
		background: #e8f1fa;
		box-shadow: 0 0 4px rgb(232 241 250 / 0.7);
	}
	@keyframes rise {
		0% {
			transform: translate(0, 0);
			opacity: 0;
		}
		12% {
			opacity: 0.95;
		}
		55% {
			transform: translate(var(--sway), -48%);
			opacity: 0.7;
		}
		100% {
			transform: translate(var(--dx), -90%);
			opacity: 0;
		}
	}
	@keyframes fall {
		0% {
			transform: translate(0, 0);
			opacity: 0;
		}
		15%,
		70% {
			opacity: 0.45;
		}
		50% {
			transform: translate(var(--sway), 46%);
		}
		100% {
			transform: translate(var(--dx), 92%);
			opacity: 0;
		}
	}
	.glow {
		position: absolute;
		left: 68%;
		top: 46%;
		width: 22rem;
		height: 22rem;
		translate: -50% -50%;
		border-radius: var(--radius-pill);
		background: radial-gradient(
			circle,
			rgb(255 168 62 / 0.5),
			rgb(255 120 30 / 0.16) 35%,
			transparent 68%
		);
		mix-blend-mode: screen;
		animation: flicker 22s ease-in-out 3;
	}
	@keyframes flicker {
		0%,
		100% {
			opacity: 0.8;
			transform: scale(1);
		}
		50% {
			opacity: 0.9;
			transform: scale(1.015);
		}
	}
	@media (max-width: 767px) {
		.field {
			top: 4.5rem;
			bottom: auto;
			height: 11rem;
		}
		.glow {
			top: 9rem;
			width: 12rem;
			height: 12rem;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.field {
			display: none;
		}
		.glow {
			animation: none;
		}
	}
</style>
