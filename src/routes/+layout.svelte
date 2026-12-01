<script lang="ts">
	import './layout.css';
	import { page } from '$app/state';
	import favicon from '$lib/assets/favicon.svg';
	import { compassScroll, pageTransition } from '$lib/motion';
	import BrandMark from '../components/BrandMark.svelte';
	import SiteHeader from '../components/SiteHeader.svelte';
	import ThemeSwitcher from '../components/ThemeSwitcher.svelte';
	import PageShell from '../components/PageShell.svelte';
	import SiteFooter from '../components/SiteFooter.svelte';

	let { children } = $props();

	const navigation = $derived([
		{ label: 'Play', href: '/play', active: page.url.pathname.startsWith('/play') },
		{ label: 'Modding', href: '/modding', active: page.url.pathname.startsWith('/modding') },
		{ label: 'Roadmap', href: '/roadmap', active: page.url.pathname.startsWith('/roadmap') },
		{ label: 'Releases', href: '/releases', active: page.url.pathname.startsWith('/releases') }
	]);

	const isHome = $derived(page.url.pathname === '/');
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
</svelte:head>

<div
	aria-hidden="true"
	use:compassScroll
	class="pointer-events-none fixed top-0 right-0 left-0 z-50 h-0.5"
>
	<div
		data-compass-bar
		class="h-full w-full origin-left scale-x-0 bg-gradient-to-r from-primary/70 via-accent to-primary"
	></div>
	<span data-compass-tip class="absolute top-1/2 -left-1 h-1.5 w-1.5 bg-primary opacity-0"></span>
</div>

<SiteHeader items={navigation} sticky={!isHome} overlay={isHome}>
	{#snippet brand()}<BrandMark class={isHome ? 'text-current' : ''} />{/snippet}
	{#snippet actions()}<ThemeSwitcher />{/snippet}
</SiteHeader>

{#if isHome}
	{@render children()}
{:else}
	<PageShell>
		{#key page.url.pathname}
			<div use:pageTransition>
				{@render children()}
			</div>
		{/key}
	</PageShell>
{/if}

<SiteFooter />
