<script lang="ts">
	import type { Snippet } from 'svelte';
	import { proseMeasureClass, type ProseMeasure } from '#lib/primitives.ts';

	let {
		measure = 'narrow',
		class: className = '',
		children
	}: {
		measure?: ProseMeasure;
		class?: string;
		children: Snippet;
	} = $props();
</script>

<div class={['prose-block text-body', proseMeasureClass(measure), className]}>
	{@render children()}
</div>

<style>
	.prose-block > :global(* + *) {
		margin-top: 1rem;
	}
</style>
