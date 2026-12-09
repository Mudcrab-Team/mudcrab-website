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
	{#if eyebrow}<p class="eyebrow">{eyebrow}</p>{/if}
	<h2 {id} class={align === 'left' ? 'menu-head' : ''}>{title}</h2>
	{#if description || action}
		<div class="section-sub">
			{#if description}<p class="description">{description}</p>{/if}
			{#if action}<div class="section-action">{@render action()}</div>{/if}
		</div>
	{/if}
</header>

<style>
	.section-header {
		display: grid;
		gap: 0.75rem;
		margin-bottom: 2.5rem;
	}
	.section-sub {
		display: flex;
		flex-wrap: wrap;
		align-items: end;
		justify-content: space-between;
		gap: 1.5rem 2rem;
	}
	.eyebrow {
		margin-bottom: 0;
	}
	h2 {
		margin-bottom: 0;
	}
	.description {
		max-width: 68ch;
	}
	.section-action {
		flex: 0 0 auto;
		margin-left: auto;
	}
	.section-header.center {
		justify-items: center;
		text-align: center;
	}
	.section-header.center .section-sub {
		flex-direction: column;
		align-items: center;
		justify-content: center;
	}
	@media (max-width: 600px) {
		.section-sub {
			flex-direction: column;
			align-items: start;
		}
		.section-action {
			margin-left: 0;
		}
	}
</style>
