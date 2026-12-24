<script lang="ts">
	import ArrowUpRight from '@lucide/svelte/icons/arrow-up-right';
	import {
		CONTRIBUTING_URL,
		DISCORD_URL,
		GITHUB_URL,
		INSTAGRAM_URL,
		ISSUES_URL,
		LEGAL_URL,
		ROADMAP_DOCS_URL,
		YOUTUBE_URL
	} from '#lib/site.ts';
	import BrandMark from './BrandMark.svelte';
	import MotionToggle from './MotionToggle.svelte';

	let { analyticsEnabled = false }: { analyticsEnabled?: boolean } = $props();

	type FooterLink = { label: string; href: string; external?: boolean };
	const columns: { title: string; links: FooterLink[] }[] = [
		{
			title: 'Explore',
			links: [
				{ label: 'Get started', href: '/play' },
				{ label: 'Modding', href: '/modding' },
				{ label: 'Roadmap', href: '/roadmap' },
				{ label: 'Releases', href: '/releases' },
				{ label: 'Send feedback', href: '/feedback' }
			]
		},
		{
			title: 'Project',
			links: [
				{ label: 'Source code', href: GITHUB_URL, external: true },
				{ label: 'Contributing', href: CONTRIBUTING_URL, external: true },
				{ label: 'Issue tracker', href: ISSUES_URL, external: true },
				{ label: 'Roadmap docs', href: ROADMAP_DOCS_URL, external: true }
			]
		},
		{
			title: 'Community',
			links: [
				{ label: 'Discord', href: DISCORD_URL, external: true },
				{ label: 'YouTube', href: YOUTUBE_URL, external: true },
				{ label: 'Instagram', href: INSTAGRAM_URL, external: true },
				{ label: 'Legal notice', href: LEGAL_URL, external: true }
			]
		}
	];
</script>

<footer class="material border-t-4 border-double border-secondary/60 py-8">
	<div class="wrap">
		<div class="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
			<div class="space-y-2 lg:space-y-4">
				<BrandMark
					class="[&>span:last-child]:text-2xl [&>span:last-child]:tracking-[0.16em] [&>span:last-child]:uppercase"
				/>
				<p class="max-w-[44ch] text-base">
					An open-source engine reimplementation for The Elder Scrolls V: Skyrim Special Edition,
					written in Rust on Bevy.
				</p>
			</div>

			{#each columns as column (column.title)}
				<nav aria-label={column.title}>
					<p
						class="text-body mb-3 border-b border-secondary/40 pb-2 font-display font-semibold tracking-[0.14em] text-base-content uppercase"
					>
						{column.title}
					</p>
					<ul class="m-0 list-none p-0">
						{#each column.links as link (link.label)}
							<li>
								<a
									href={link.href}
									target={link.external ? '_blank' : undefined}
									rel={link.external ? 'noopener noreferrer' : undefined}
									class="select-row group -ml-4 inline-flex min-h-12 items-center gap-1.5 pr-2 pl-4 text-base leading-snug whitespace-nowrap no-underline"
								>
									<span>{link.label}</span>
									{#if link.external}
										<span class="sr-only"> (opens in new tab)</span>
										<ArrowUpRight
											class="shrink-0 opacity-70 transition-[opacity,transform] duration-200 group-hover:translate-x-0.5 group-hover:opacity-100"
											size={15}
											strokeWidth={1.75}
											aria-hidden="true"
										/>
									{/if}
								</a>
							</li>
						{/each}
					</ul>
				</nav>
			{/each}
		</div>
		<div class="mt-6 border-t border-secondary/40" aria-hidden="true"></div>
		<p class="mt-6 max-w-[65ch] text-base leading-normal">
			Mudcrab is licensed under GPL-3.0-or-later and ships no game assets; you need a legally owned
			copy of Skyrim Special Edition. Mudcrab is not affiliated with or endorsed by Bethesda
			Softworks, ZeniMax Media, or Microsoft.
		</p>
		{#if analyticsEnabled}
			<p class="text-caption mt-2 max-w-[65ch] text-base-content/80">
				This site uses Cloudflare Web Analytics: no cookies, no personal data.
			</p>
		{/if}
		<div class="mt-4"><MotionToggle /></div>
	</div>
</footer>
