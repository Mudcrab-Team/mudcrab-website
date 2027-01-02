<script lang="ts">
	// oxlint-disable-next-line import/no-unassigned-import -- global Tailwind/daisyUI stylesheet
	import './layout.css';
	import { onMount } from 'svelte';
	import { PUBLIC_CF_ANALYTICS_TOKEN } from '$app/env/public';
	import { page } from '$app/state';
	import favicon from '#lib/assets/favicon.svg';
	import { buildCfBeaconAttrs } from '#lib/analytics.ts';
	import cinzelLatin from '@fontsource/cinzel/files/cinzel-latin-500-normal.woff2?url';
	import sofiaLatin from '@fontsource-variable/sofia-sans-semi-condensed/files/sofia-sans-semi-condensed-latin-wght-normal.woff2?url';
	import { onNavigate } from '$app/navigation';
	import { pageTransition, prefersReducedMotion } from '#lib/motion.ts';
	import BrandMark from '../components/BrandMark.svelte';
	import SearchDialog from '../components/SearchDialog.svelte';
	import SiteHeader from '../components/SiteHeader.svelte';
	import ThemeSwitcher from '../components/ThemeSwitcher.svelte';
	import LoadingTip from '../components/LoadingTip.svelte';
	import PageShell from '../components/PageShell.svelte';
	import SiteFooter from '../components/SiteFooter.svelte';

	let { children } = $props();

	const isHome = $derived(page.url.pathname === '/');
	const isPlay = $derived(page.url.pathname === '/play' || page.url.pathname === '/play/');
	const isModding = $derived(page.url.pathname === '/modding' || page.url.pathname === '/modding/');
	const isRoadmap = $derived(page.url.pathname === '/roadmap' || page.url.pathname === '/roadmap/');
	const isReleases = $derived(page.url.pathname === '/releases' || page.url.pathname === '/releases/');
	const isDecomp = $derived(page.url.pathname === '/decomp' || page.url.pathname === '/decomp/');
	const isBlog = $derived(page.url.pathname.startsWith('/blog'));
	const isNordic = $derived(
		isHome || isPlay || isModding || isRoadmap || isReleases || isDecomp || isBlog
	);

	const navigation = $derived([
		{ label: 'Get started', href: '/play', active: page.url.pathname.startsWith('/play') },
		{ label: 'Modding', href: '/modding', active: page.url.pathname.startsWith('/modding') },
		{ label: 'Roadmap', href: '/roadmap', active: page.url.pathname.startsWith('/roadmap') },
		{ label: 'Releases', href: '/releases', active: page.url.pathname.startsWith('/releases') },
		{ label: 'Decomp', href: '/decomp', active: page.url.pathname.startsWith('/decomp') },
		{ label: 'Blog', href: '/blog', active: page.url.pathname.startsWith('/blog') }
	]);

	/** Harden external links: noopener noreferrer plus a screen-reader hint. */
	function markExternal() {
		for (const a of document.querySelectorAll<HTMLAnchorElement>(
			'a[target="_blank"]:not([data-ext])'
		)) {
			a.dataset.ext = '1';
			a.rel = 'noopener noreferrer';
			const name = a.getAttribute('aria-label') || a.textContent || '';
			if (/opens in new tab/i.test(name)) continue;
			const hint = document.createElement('span');
			hint.className = 'sr-only';
			hint.textContent = ' (opens in new tab)';
			a.appendChild(hint);
		}
	}

	onNavigate((nav) => {
		if (nav.shallow && nav.type === 'goto') return;
		if (!document.startViewTransition || prefersReducedMotion()) return;
		if (nav.from?.url.pathname === nav.to?.url.pathname) return;
		return new Promise((resolve) => {
			document.startViewTransition(async () => {
				resolve();
				await nav.complete;
			});
		});
	});

	onMount(() => {
		markExternal();
		const observer = new MutationObserver(() => markExternal());
		observer.observe(document.body, { childList: true, subtree: true });

		return () => observer.disconnect();
	});

	const cfBeacon = $derived(buildCfBeaconAttrs(PUBLIC_CF_ANALYTICS_TOKEN));
</script>

<svelte:head>
	<link rel="preload" href={sofiaLatin} as="font" type="font/woff2" crossorigin="anonymous" />
	<link rel="preload" href={cinzelLatin} as="font" type="font/woff2" crossorigin="anonymous" />
	<link rel="icon" href={favicon} />
	<link rel="manifest" href="/manifest.webmanifest" />

	<link rel="apple-touch-icon" href="/icons/apple-touch-icon.png" />

	<link
		rel="alternate"
		type="application/atom+xml"
		title="Mudcrab Releases"
		href="/releases/feed.xml"
	/>
	<link rel="alternate" type="application/atom+xml" title="Mudcrab Blog" href="/blog/feed.xml" />
	<meta name="theme-color" content="#080c12" media="(prefers-color-scheme: dark)" />
	<meta name="theme-color" content="#ece0c2" media="(prefers-color-scheme: light)" />
	{#if cfBeacon}
		<script defer src={cfBeacon.src} data-cf-beacon={cfBeacon['data-cf-beacon']}></script>
	{/if}
</svelte:head>

<a
	href="#main"
	class="sr-only z-50 rounded-field bg-base-100 px-4 py-2 focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
>
	Skip to content
</a>

<SiteHeader items={navigation} hero={isNordic}>
	{#snippet brand()}<BrandMark collapsible monochrome={isNordic} />{/snippet}
	{#snippet actions()}<SearchDialog /><ThemeSwitcher />{/snippet}
</SiteHeader>

{#if isNordic}
	{#key page.url.pathname}
		<div use:pageTransition>
			{@render children()}
		</div>
	{/key}
{:else}
	<PageShell>
		{#key page.url.pathname}
			<div use:pageTransition>
				{@render children()}
			</div>
		{/key}
	</PageShell>
{/if}

{#if !isNordic}
	<LoadingTip path={page.url.pathname} />
	<SiteFooter analyticsEnabled={Boolean(cfBeacon)} />
{/if}
