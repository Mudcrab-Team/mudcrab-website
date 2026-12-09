<script lang="ts">
	import type { Snippet } from 'svelte';

	let {
		title,
		body,
		class: className = '',
		icon,
		meta,
		trailing,
		children
	}: {
		title: string;
		body?: string;
		class?: string;
		icon?: Snippet;
		meta?: Snippet;
		trailing?: Snippet;
		children?: Snippet;
	} = $props();
</script>

<li class={['flex items-start gap-4 py-4', className]}>
	{#if icon}
		<span class="mt-0.5 shrink-0 text-primary" aria-hidden="true">{@render icon()}</span>
	{/if}
	<div class="min-w-0 flex-1">
		<div class="flex flex-wrap items-center gap-2">
			<h3 class="text-h3 font-semibold text-base-content">{title}</h3>
			{#if meta}
				{@render meta()}
			{/if}
		</div>
		{#if body}
			<p class="text-body mt-1 text-base-content/90">{body}</p>
		{/if}
		{#if children}
			<div class="text-body mt-1 text-base-content/90">{@render children()}</div>
		{/if}
	</div>
	{#if trailing}
		<div class="shrink-0 self-center">{@render trailing()}</div>
	{/if}
</li>
