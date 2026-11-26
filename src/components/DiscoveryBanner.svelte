<script lang="ts">
	import { onMount } from 'svelte';

	let { title, subtitle = 'Discovered' }: { title: string; subtitle?: string } = $props();

	const STORAGE_KEY = 'mudcrab:discovered';

	let visible = $state(false);

	onMount(() => {
		try {
			if (sessionStorage.getItem(STORAGE_KEY)) return;
			if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
			sessionStorage.setItem(STORAGE_KEY, '1');
		} catch {
			return;
		}
		visible = true;
	});
</script>

{#if visible}
	<div class="discovery" aria-hidden="true" onanimationend={() => (visible = false)}>
		<p class="title">{title}</p>
		<p class="subtitle">{subtitle}</p>
	</div>
{/if}

<style>
	.discovery {
		position: fixed;
		bottom: 12vh;
		left: 50%;
		transform: translateX(-50%);
		z-index: 60;
		width: max-content;
		max-width: 90vw;
		text-align: center;
		pointer-events: none;
		opacity: 0;
		animation: discovery 4200ms ease-in-out forwards;
		text-shadow:
			0 0 12px var(--color-background),
			0 2px 18px var(--color-background);
	}

	.title {
		margin: 0;
		font-family: var(--font-display);
		font-size: clamp(1.75rem, 4vw, 3rem);
		letter-spacing: 0.08em;
		color: var(--color-text);
	}

	.subtitle {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 0.75rem;
		margin: 0.5rem 0 0;
		font-size: var(--text-sm);
		color: var(--color-text-muted);
	}

	.subtitle::before,
	.subtitle::after {
		content: '';
		flex: 0 1 8rem;
		height: 1px;
	}

	.subtitle::before {
		background: linear-gradient(to left, var(--color-accent-muted), transparent);
	}

	.subtitle::after {
		background: linear-gradient(to right, var(--color-accent-muted), transparent);
	}

	/* 700ms in, 2600ms hold, 900ms out = 4200ms */
	@keyframes discovery {
		0% {
			opacity: 0;
		}
		16.67% {
			opacity: 1;
		}
		78.57% {
			opacity: 1;
		}
		100% {
			opacity: 0;
		}
	}
</style>
