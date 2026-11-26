<script lang="ts">
	type Stage = {
		id: string;
		title: string;
		description: string;
		status: 'done' | 'active' | 'planned';
	};

	let { stages, label = 'Project milestones' }: { stages: Stage[]; label?: string } = $props();

	const W = 800;
	const H = 360;
	const PAD_X = 70;

	const STATUS_WORD: Record<Stage['status'], string> = {
		done: 'Done',
		active: 'In progress',
		planned: 'Planned'
	};

	let picked = $state<string | null>(null);
	let buttons: HTMLButtonElement[] = [];

	const points = $derived(
		stages.map((_, i) => {
			const n = stages.length;
			const t = n > 1 ? i / (n - 1) : 0.5;
			const x = PAD_X + t * (W - PAD_X * 2);
			const y = H / 2 + (i % 2 === 0 ? -1 : 1) * 62 + Math.sin(i * 1.7) * 14;
			return { x, y, left: (x / W) * 100, top: (y / H) * 100 };
		})
	);

	const segments = $derived(
		points.slice(1).map((p, i) => ({
			x1: points[i].x,
			y1: points[i].y,
			x2: p.x,
			y2: p.y,
			lit: stages[i + 1].status !== 'planned'
		}))
	);

	const defaultId = $derived((stages.find((s) => s.status === 'active') ?? stages[0])?.id);
	const selectedId = $derived(
		picked !== null && stages.some((s) => s.id === picked) ? picked : defaultId
	);
	const selectedIndex = $derived(stages.findIndex((s) => s.id === selectedId));
	const selected = $derived(selectedIndex >= 0 ? stages[selectedIndex] : undefined);

	function onKeydown(event: KeyboardEvent, index: number) {
		let next = index;
		if (event.key === 'ArrowRight' || event.key === 'ArrowDown') next = index + 1;
		else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') next = index - 1;
		else if (event.key === 'Home') next = 0;
		else if (event.key === 'End') next = stages.length - 1;
		else return;
		event.preventDefault();
		buttons[Math.max(0, Math.min(stages.length - 1, next))]?.focus();
	}

	// Deterministic faint starfield
	const dots = Array.from({ length: 34 }, (_, i) => ({
		x: (i * 197 + 53) % W,
		y: (i * 113 + 29) % H,
		r: 0.6 + ((i * 7) % 5) * 0.2,
		o: 0.15 + ((i * 3) % 5) * 0.07
	}));
</script>

<section class="constellation" aria-label={label}>
	<div class="field" style="--count: {stages.length}">
		<svg class="sky" viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
			{#each dots as d}
				<circle cx={d.x} cy={d.y} r={d.r} fill="var(--color-text-subtle)" opacity={d.o} />
			{/each}
			{#each segments as s}
				<line x1={s.x1} y1={s.y1} x2={s.x2} y2={s.y2} class="link" class:lit={s.lit} />
			{/each}
		</svg>

		<div class="rail" aria-hidden="true"></div>

		<ol class="stars">
			{#each stages as stage, i (stage.id)}
				<li style="--x: {points[i].left}%; --y: {points[i].top}%">
					<button
						bind:this={buttons[i]}
						type="button"
						class="star {stage.status}"
						class:selected={stage.id === selectedId}
						aria-pressed={stage.id === selectedId}
						aria-label="{stage.title}, {STATUS_WORD[stage.status].toLowerCase()}"
						onclick={() => (picked = stage.id)}
						onkeydown={(e) => onKeydown(e, i)}
					>
						<span class="mark" aria-hidden="true">
							<span class="halo"></span>
							<svg viewBox="-14 -14 28 28">
								{#if stage.status === 'planned'}
									<circle r="6" fill="none" stroke="var(--color-text-subtle)" stroke-width="1.5" />
									<path
										d="M-3 0H3M0 -3V3"
										stroke="var(--color-text-subtle)"
										stroke-width="1"
										stroke-linecap="round"
									/>
								{:else}
									<path
										d="M0 -12Q1.5 -1.5 12 0Q1.5 1.5 0 12Q-1.5 1.5 -12 0Q-1.5 -1.5 0 -12Z"
										fill="var(--color-accent)"
									/>
									<circle r="2.2" fill="var(--color-accent-hover)" />
								{/if}
							</svg>
						</span>
						<span class="name">{stage.title}</span>
					</button>
				</li>
			{/each}
		</ol>
	</div>

	<div class="detail" aria-live="polite" aria-atomic="true">
		{#if selected}
			<p class="meta">
				<span class="step">Step {selectedIndex + 1} of {stages.length}</span>
				<span class="status {selected.status}">{STATUS_WORD[selected.status]}</span>
			</p>
			<h3>{selected.title}</h3>
			<p class="description">{selected.description}</p>
		{/if}
	</div>
</section>

<style>
	.constellation {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--space-4);
	}

	.field,
	.detail {
		border: 1px solid var(--color-border);
		border-radius: var(--radius-sm);
		background: color-mix(in srgb, var(--color-surface) 70%, transparent);
	}

	.field {
		position: relative;
		aspect-ratio: 800 / 360;
		overflow: hidden;
	}

	.sky {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
	}

	.link {
		stroke: var(--color-text-subtle);
		stroke-width: 1;
		stroke-dasharray: 4 6;
		opacity: 0.8;
		vector-effect: non-scaling-stroke;
	}
	.link.lit {
		stroke: var(--color-accent);
		stroke-dasharray: none;
		opacity: 0.55;
	}

	.rail {
		display: none;
	}

	.stars {
		position: absolute;
		inset: 0;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.stars li {
		position: absolute;
		left: var(--x);
		top: var(--y);
		transform: translate(-50%, -50%);
	}

	.star {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: var(--space-1);
		min-width: 2.75rem;
		min-height: 2.75rem;
		padding: 0;
		border: 0;
		background: none;
		color: var(--color-text-muted);
		font: inherit;
		cursor: pointer;
	}
	.star:hover,
	.star.selected {
		color: var(--color-text);
	}
	.star:focus-visible {
		outline: 1px solid var(--color-border-focus);
		outline-offset: 2px;
		box-shadow: var(--focus-ring);
	}

	.mark {
		position: relative;
		display: grid;
		place-items: center;
		width: 2.25rem;
		height: 2.25rem;
		border: 1px solid transparent;
		border-radius: 50%;
		transition:
			border-color var(--duration-normal) var(--ease-standard),
			transform var(--duration-normal) var(--ease-standard);
	}
	.mark svg {
		position: relative;
		width: 1.75rem;
		height: 1.75rem;
		overflow: visible;
	}
	.star:hover .mark {
		border-color: var(--color-border-strong);
	}
	.star.selected .mark {
		border-color: var(--color-accent-muted);
	}

	.halo {
		position: absolute;
		inset: 15%;
		border-radius: 50%;
		background: var(--color-accent);
		opacity: 0;
		filter: blur(7px);
	}
	.done .halo {
		opacity: 0.35;
	}
	.active .halo {
		opacity: 0.5;
		animation: pulse 3.6s ease-in-out infinite;
	}
	.active svg {
		animation: breathe 3.6s ease-in-out infinite;
	}

	@keyframes pulse {
		0%,
		100% {
			opacity: 0.25;
			transform: scale(0.9);
		}
		50% {
			opacity: 0.65;
			transform: scale(1.35);
		}
	}
	@keyframes breathe {
		0%,
		100% {
			opacity: 0.8;
			transform: scale(0.95);
		}
		50% {
			opacity: 1;
			transform: scale(1.08);
		}
	}

	.name {
		max-width: 7rem;
		font-size: var(--text-xs);
		line-height: var(--leading-tight);
		text-align: center;
	}
	.planned .name {
		color: var(--color-text-muted);
	}
	.planned.selected .name,
	.planned:hover .name {
		color: var(--color-text-muted);
	}

	.detail {
		padding: var(--space-5);
	}
	.meta {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-2) var(--space-4);
		margin: 0 0 var(--space-2);
		font-size: var(--text-sm);
		color: var(--color-text-subtle);
	}
	.status.done,
	.status.active {
		color: var(--color-accent);
	}
	.detail h3 {
		margin: 0 0 var(--space-2);
		font-family: var(--font-heading);
		font-size: var(--text-xl);
		line-height: var(--leading-tight);
		color: var(--color-text);
	}
	.description {
		margin: 0;
		max-width: 60ch;
		font-size: var(--text-md);
		line-height: var(--leading-normal);
		color: var(--color-text-muted);
	}

	@media (min-width: 701px) {
		.constellation {
			grid-template-columns: minmax(0, 2fr) minmax(14rem, 1fr);
			align-items: start;
		}
	}

	@media (max-width: 700px) {
		.field {
			aspect-ratio: auto;
			padding: var(--space-4) var(--space-4) var(--space-4) var(--space-3);
		}
		.sky {
			display: none;
		}
		.rail {
			display: block;
			position: absolute;
			top: calc(var(--space-4) + 1.375rem);
			bottom: calc(var(--space-4) + 1.375rem);
			left: calc(var(--space-3) + 1.375rem);
			border-left: 1px dashed var(--color-border-strong);
			opacity: 0.7;
		}
		.stars {
			position: relative;
			inset: auto;
			display: flex;
			flex-direction: column;
			gap: var(--space-2);
		}
		.stars li {
			position: static;
			transform: none;
		}
		.star {
			flex-direction: row;
			width: 100%;
			gap: var(--space-3);
			justify-content: flex-start;
		}
		.name {
			max-width: none;
			font-size: var(--text-sm);
			text-align: left;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.active .halo,
		.active svg {
			animation: none;
		}
		.mark {
			transition: none;
		}
	}
</style>
