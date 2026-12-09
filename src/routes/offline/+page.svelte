<script lang="ts">
	import { onMount } from 'svelte';
	import Button from '../../components/Button.svelte';
	import Link from '../../components/Link.svelte';
	import PageHero from '../../components/PageHero.svelte';
	import Prose from '../../components/Prose.svelte';
	import Section from '../../components/Section.svelte';
	import Seo from '../../components/Seo.svelte';

	interface CachedPageLink {
		href: string;
		label: string;
	}

	const FALLBACK_PAGES: CachedPageLink[] = [
		{ href: '/', label: 'Home' },
		{ href: '/play', label: 'Get started' },
		{ href: '/modding', label: 'Modding' },
		{ href: '/roadmap', label: 'Roadmap' },
		{ href: '/releases', label: 'Releases' }
	];

	const ROUTE_LABELS: Record<string, string> = {
		'/': 'Home',
		'/play': 'Get started',
		'/modding': 'Modding',
		'/roadmap': 'Roadmap',
		'/releases': 'Releases'
	};

	let cachedPages = $state<CachedPageLink[]>(FALLBACK_PAGES);
	let hasCachedList = $state(false);

	onMount(async () => {
		if (typeof caches === 'undefined') return;
		try {
			const keys = await caches.keys();
			const mudcrabCaches = keys.filter((k) => k.startsWith('mudcrab-'));
			const found: Record<string, CachedPageLink> = {};
			for (const cacheName of mudcrabCaches) {
				const cache = await caches.open(cacheName);
				const requests = await cache.keys();
				for (const req of requests) {
					const pathname = new URL(req.url).pathname;
					if (pathname in ROUTE_LABELS && !(pathname in found)) {
						found[pathname] = { href: pathname, label: ROUTE_LABELS[pathname] };
					}
				}
			}
			const list = Object.values(found);
			if (list.length > 0) {
				cachedPages = list;
				hasCachedList = true;
			}
		} catch {
			// Fall back to static links if Cache API is unavailable.
		}
	});
</script>

<svelte:head>
	<meta name="robots" content="noindex" />
</svelte:head>

<Seo
	title="Offline"
	description="This page is not available offline. Open a saved page or try again once connected."
	path="/offline"
/>

<main id="main" tabindex="-1" class="pb-12 lg:pb-16">
	<PageHero
		compact
		scrim
		fx="snow"
		title="You are offline"
		image="/images/valley.webp"
		position="center 35%"
	>
		<p>This page is not available offline. Check your connection and try again.</p>
	</PageHero>

	<Section id="cached-pages" heading={hasCachedList ? 'Saved pages ready offline' : 'Pages to try'}>
		<Prose>
			<p>
				{#if hasCachedList}
					These pages are already saved on your device and can be opened without a connection.
				{:else}
					Once you visit a page online, it is saved on your device for offline reading.
				{/if}
			</p>
			<ul class="mt-4 flex list-none flex-wrap gap-x-6 gap-y-2 pl-0">
				{#each cachedPages as item (item.href)}
					<li>
						<Link href={item.href}>{item.label}</Link>
					</li>
				{/each}
			</ul>
		</Prose>
		<div class="mt-6">
			<Button variant="primary" size="lg" onclick={() => window.location.reload()}>Try again</Button
			>
		</div>
	</Section>
</main>
