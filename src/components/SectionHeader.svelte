<script lang="ts">
	import type { Snippet } from 'svelte';

	let {
		eyebrow,
		title,
		id,
		description,
		align = 'left',
		action
	}: {
		eyebrow?: string;
		title: string;
		id?: string;
		description?: string;
		align?: 'left' | 'center';
		action?: Snippet;
	} = $props();
</script>

<header class="section-header {align}">
	<div class="section-copy">
		{#if eyebrow}<p class="eyebrow">{eyebrow}</p>{/if}
		<h2 {id}>{title}</h2>
		{#if description}<p class="description">{description}</p>{/if}
	</div>
	{#if action}<div class="section-action">{@render action()}</div>{/if}
</header>

<style>
	.section-header {
		display: flex;
		align-items: end;
		justify-content: space-between;
		gap: 2rem;
		margin-bottom: 2.5rem;
	}
	.section-copy {
		max-width: 42rem;
	}
	.eyebrow {
		margin-bottom: 0.5rem;
		font-family: var(--font-body);
		font-size: 0.85rem;
		font-weight: 400;
		letter-spacing: normal;
		text-transform: none;
		color: var(--color-text-subtle);
	}
	h2 {
		position: relative;
		margin-bottom: 1.5rem;
		padding-bottom: 1rem;
		font-family: var(--font-heading);
		font-weight: 500;
		letter-spacing: 0.02em;
	}
	h2::after {
		content: '';
		position: absolute;
		bottom: 0;
		left: 0;
		width: 4rem;
		height: 1px;
		background: linear-gradient(to right, var(--color-accent-muted), transparent);
	}
	.description {
		max-width: 62ch;
		color: var(--color-text-muted);
		line-height: 1.7;
	}
	.section-action {
		flex: 0 0 auto;
	}
	.section-header.center {
		display: grid;
		justify-items: center;
		text-align: center;
	}
	.section-header.center .section-copy {
		max-width: 48rem;
	}
	.section-header.center .eyebrow {
		width: fit-content;
		margin-right: auto;
		margin-left: auto;
	}
	.section-header.center h2::after {
		left: 50%;
		transform: translateX(-50%);
	}
	@media (max-width: 600px) {
		.section-header {
			display: grid;
			align-items: start;
			gap: 1.25rem;
		}
	}
</style>
