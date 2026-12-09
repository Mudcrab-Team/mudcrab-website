<script lang="ts">
	import type { Snippet } from 'svelte';

	let {
		columns = 1,
		class: className = '',
		children
	}: {
		columns?: 1 | 2 | 3;
		class?: string;
		children: Snippet;
	} = $props();
</script>

<ul
	class={[
		'm-0 list-none border-y border-secondary/40 p-0',
		columns === 1 && 'divide-y divide-base-300',
		columns === 2 && 'grid gap-x-8 divide-y divide-base-300 md:grid-cols-2',
		columns === 3 && 'grid gap-x-8 divide-y divide-base-300 md:grid-cols-3 md:divide-y-0',
		className
	]}
>
	{@render children()}
</ul>
