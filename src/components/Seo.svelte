<script lang="ts">
	import { page } from '$app/state';
	import { seo } from '#lib/seo.ts';

	let {
		title,
		description,
		path,
		image,
		type
	}: {
		title: string;
		description: string;
		path: string;
		image?: string;
		type?: 'website' | 'article';
	} = $props();

	const origin = $derived(page.data?.origin || page.url.origin);
	const meta = $derived(seo({ title, description, path, image, type }, origin));
</script>

<svelte:head>
	<title>{meta.title}</title>
	<meta name="description" content={meta.description} />
	<link rel="canonical" href={meta.canonical} />
	<meta property="og:type" content={meta.type} />
	<meta property="og:title" content={meta.title} />
	<meta property="og:description" content={meta.description} />
	<meta property="og:url" content={meta.canonical} />
	<meta property="og:image" content={meta.image} />
	<meta name="twitter:card" content="summary_large_image" />
	<meta name="twitter:title" content={meta.title} />
	<meta name="twitter:description" content={meta.description} />
	<meta name="twitter:image" content={meta.image} />
</svelte:head>
