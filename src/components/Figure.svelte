<script lang="ts">
	import type { Snippet } from 'svelte';
	import { buildResponsiveSrcset, imageDimensions } from '#lib/images.ts';
	import { aspectClassFor, type FigureAspect } from '#lib/primitives.ts';

	let {
		src,
		alt,
		width,
		height,
		sizes = '(max-width: 768px) 100vw, 1200px',
		aspect = '16/9',
		loading = 'lazy',
		href,
		overlay = false,
		imgClass = '',
		class: className = '',
		caption
	}: {
		src: string;
		alt: string;
		width?: number | string;
		height?: number | string;
		sizes?: string;
		aspect?: FigureAspect;
		loading?: 'lazy' | 'eager';
		href?: string;
		overlay?: boolean;
		imgClass?: string;
		class?: string;
		caption?: Snippet;
	} = $props();

	const dims = $derived(imageDimensions(src));
	const imgWidth = $derived(width ?? dims?.width);
	const imgHeight = $derived(height ?? dims?.height);
	const srcset = $derived(buildResponsiveSrcset(src));
</script>

<figure
	data-theme={overlay ? 'mudcrab' : undefined}
	class={[
		'showcase-card relative m-0 flex flex-col overflow-hidden rounded-[var(--radius-md)] border border-secondary/40 bg-base-200/70',
		overlay && 'text-base-content',
		className
	]}
>
	{#if href}
		<a {href} class="block focus-visible:outline-offset-[-4px]">
			<img
				{src}
				{srcset}
				sizes={srcset ? sizes : undefined}
				{alt}
				width={imgWidth}
				height={imgHeight}
				{loading}
				decoding={loading === 'eager' ? 'sync' : 'async'}
				class={['w-full object-cover', aspectClassFor(aspect), imgClass]}
			/>
		</a>
	{:else}
		<img
			{src}
			{srcset}
			sizes={srcset ? sizes : undefined}
			{alt}
			width={imgWidth}
			height={imgHeight}
			{loading}
			decoding={loading === 'eager' ? 'sync' : 'async'}
			class={['w-full object-cover', aspectClassFor(aspect), imgClass]}
		/>
	{/if}
	{#if overlay}
		<span
			class="pointer-events-none absolute inset-0 bg-gradient-to-t from-(--color-scrim)/90 via-(--color-scrim)/40 to-transparent"
			aria-hidden="true"
		></span>
	{/if}
	{#if caption}
		<figcaption
			class={[
				'text-body w-full text-left',
				overlay
					? 'absolute inset-x-0 bottom-0 z-10 flex flex-col items-start gap-1 p-4 sm:p-6'
					: 'flex flex-col items-start gap-1 border-t border-secondary/30 p-4'
			]}
		>
			{@render caption()}
		</figcaption>
	{/if}
</figure>
