<script lang="ts">
	// oxlint-disable-next-line import/no-unassigned-import -- global Tailwind/daisyUI stylesheet
	import './layout.css';
	import { onMount } from 'svelte';
	import { dev } from '$app/environment';
	import { env } from '$env/dynamic/public';
	import { page } from '$app/state';
	import favicon from '$lib/assets/favicon.svg';
	import { buildCfBeaconAttrs } from '$lib/analytics';
	import cinzelLatin from '@fontsource/cinzel/files/cinzel-latin-500-normal.woff2?url';
	import sofiaLatin from '@fontsource-variable/sofia-sans-semi-condensed/files/sofia-sans-semi-condensed-latin-wght-normal.woff2?url';
	import { onNavigate } from '$app/navigation';
	import { pageTransition, prefersReducedMotion } from '$lib/motion';
	import Alert from '../components/Alert.svelte';
	import BrandMark from '../components/BrandMark.svelte';
	import Button from '../components/Button.svelte';
	import SearchDialog from '../components/SearchDialog.svelte';
	import SiteHeader from '../components/SiteHeader.svelte';
	import ThemeSwitcher from '../components/ThemeSwitcher.svelte';
	import LoadingTip from '../components/LoadingTip.svelte';
	import PageShell from '../components/PageShell.svelte';
	import SiteFooter from '../components/SiteFooter.svelte';

	let { children } = $props();

	const navigation = $derived([
		{ label: 'Get started', href: '/play', active: page.url.pathname.startsWith('/play') },
		{ label: 'Modding', href: '/modding', active: page.url.pathname.startsWith('/modding') },
		{ label: 'Roadmap', href: '/roadmap', active: page.url.pathname.startsWith('/roadmap') },
		{ label: 'Releases', href: '/releases', active: page.url.pathname.startsWith('/releases') }
	]);

	/** Harden external links: noopener noreferrer plus a screen-reader hint. */
	function markExternal() {
		for (const a of document.querySelectorAll<HTMLAnchorElement>(
			'a[target="_blank"]:not([data-ext])'
		)) {
			a.dataset.ext = '1';
			a.rel = 'noopener noreferrer';
			const hint = document.createElement('span');
			hint.className = 'sr-only';
			hint.textContent = ' (opens in new tab)';
			a.appendChild(hint);
		}
	}

	onNavigate((nav) => {
		if (!document.startViewTransition || prefersReducedMotion()) return;
		if (nav.from?.url.pathname === nav.to?.url.pathname) return;
		return new Promise((resolve) => {
			document.startViewTransition(async () => {
				resolve();
				await nav.complete;
			});
		});
	});

	let waitingWorker = $state<ServiceWorker | null>(null);
	let reloadingForUpdate = false;

	function applyWaitingUpdate() {
		if (!waitingWorker) return;
		reloadingForUpdate = true;
		waitingWorker.postMessage({ type: 'SKIP_WAITING' });
	}

	onMount(() => {
		markExternal();
		const observer = new MutationObserver(() => markExternal());
		observer.observe(document.body, { childList: true, subtree: true });

		if (!dev && 'serviceWorker' in navigator) {
			const onControllerChange = () => {
				if (reloadingForUpdate) {
					window.location.reload();
				}
			};
			navigator.serviceWorker.addEventListener('controllerchange', onControllerChange);

			navigator.serviceWorker
				.register('/service-worker.js', { type: 'module' })
				.then((registration) => {
					if (registration.waiting && navigator.serviceWorker.controller) {
						waitingWorker = registration.waiting;
					}
					registration.addEventListener('updatefound', () => {
						const next = registration.installing;
						if (!next) return;
						next.addEventListener('statechange', () => {
							if (next.state === 'installed' && navigator.serviceWorker.controller) {
								waitingWorker = next;
							}
						});
					});
				})
				.catch(() => {
					// Service worker registration failure should not block the page.
				});

			return () => {
				observer.disconnect();
				navigator.serviceWorker.removeEventListener('controllerchange', onControllerChange);
			};
		}

		return () => observer.disconnect();
	});

	const isHome = $derived(page.url.pathname === '/');
	const cfBeacon = $derived(buildCfBeaconAttrs(env.PUBLIC_CF_ANALYTICS_TOKEN));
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

<SiteHeader items={navigation}>
	{#snippet brand()}<BrandMark />{/snippet}
	{#snippet actions()}<SearchDialog /><ThemeSwitcher />{/snippet}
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

{#if !isHome}
	<LoadingTip path={page.url.pathname} />
{/if}
{#if waitingWorker}
	<div class="sw-update" role="region" aria-label="App update">
		<Alert tone="info" dismissible onDismiss={() => (waitingWorker = null)}>
			<div class="sw-update-body">
				<span>A new version is ready.</span>
				<Button variant="primary" size="sm" onclick={applyWaitingUpdate}>Reload</Button>
			</div>
		</Alert>
	</div>
{/if}
<SiteFooter analyticsEnabled={Boolean(cfBeacon)} />

<style>
	.sw-update {
		position: fixed;
		right: 1rem;
		bottom: 1rem;
		z-index: var(--z-toast);
		max-width: 24rem;
		box-shadow: var(--shadow-lg);
	}
	.sw-update-body {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		flex-wrap: wrap;
	}
</style>
