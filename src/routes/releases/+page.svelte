<script lang="ts">
	import Download from '@lucide/svelte/icons/download';
	import ExternalLink from '@lucide/svelte/icons/external-link';
	import { resolve } from '$app/paths';
	import { buildResponsiveSrcset } from '#lib/images.ts';
	import { headlines, journal, weekOf } from '#lib/journal.ts';
	import { plural } from '#lib/plural.ts';
	import { areaOrder, describeTitle, kindLabel } from '#lib/plain.ts';
	import { DISCORD_URL, GITHUB_URL } from '#lib/site.ts';
	import { tabKeydown } from '#lib/tabs.ts';
	import { getReleasesData } from './releases.remote.ts';
	import type { PageData } from './$types';
	import Accordion from '../../components/Accordion.svelte';
	import Alert from '../../components/Alert.svelte';
	import Link from '../../components/Link.svelte';
	import Seo from '../../components/Seo.svelte';

	let { data }: { data: PageData } = $props();

	const releasesQuery = getReleasesData();
	const releasesData = $derived(releasesQuery.current ?? data);

	const heroSrc = '/images/showcase-06.webp';
	const heroSrcset = buildResponsiveSrcset(heroSrc);

	const latestRelease = $derived(releasesData.releases?.[0]);
	const olderReleases = $derived(releasesData.releases?.slice(1, 6) ?? []);

	const PREVIEW = 4;
	let expanded = $state(new Set<string>());
	const expand = (key: string) => (expanded = new Set([...expanded, key]));

	const weekName = (value: string) =>
		new Date(value).toLocaleDateString('en-US', { month: 'long', day: 'numeric', timeZone: 'UTC' });

	function formatDate(value: string) {
		return new Date(value).toLocaleDateString('en-US', {
			year: 'numeric',
			month: 'long',
			day: 'numeric',
			timeZone: 'UTC'
		});
	}

	const weekRange = (value: string) => {
		const end = new Date(value);
		end.setUTCDate(end.getUTCDate() + 6);
		return `${weekName(value)} to ${weekName(end.toISOString())}`;
	};

	const summaryLine = (w: {
		areas: { notes: { text: string }[]; unsummarised: { title: string }[] }[];
	}) =>
		w.areas.flatMap((g) => g.notes)[0]?.text ??
		w.areas.flatMap((g) => g.unsummarised)[0]?.title ??
		'';

	const changes = $derived(
		(releasesData.changes ?? []).map((c) => {
			const described = describeTitle(c.title);
			const title = described.title.replace(/\s*\((?:#\d+[,\s]*)+\)/g, '');
			return { ...c, ...described, title, date: formatDate(c.mergedAt), week: weekOf(c.mergedAt) };
		})
	);

	const totalWeeks = $derived(new Set(changes.map((c) => c.week)).size);
	const filters = $derived(['All', ...areaOrder.filter((a) => changes.some((c) => c.area === a))]);
	let filter = $state('All');
	const areaName = (area: string) => (area === 'Other' ? 'General' : area);
	const filterCount = (f: string) =>
		f === 'All' ? changes.length : changes.filter((c) => c.area === f).length;
	const count = (n: number) => `${n} ${plural(n, 'change', 'changes')}`;

	const weeks = $derived.by(() => {
		const activeFilter = totalWeeks > 1 ? filter : 'All';
		const visible = changes.filter((c) => activeFilter === 'All' || c.area === activeFilter);
		return [...new Set(visible.map((c) => c.week))]
			.sort()
			.reverse()
			.map((week) => ({
				week,
				headline: visible.some((c) => c.week === week && c.number === headlines[week]?.pr)
					? headlines[week].text
					: '',
				items: visible.filter((c) => c.week === week),
				areas: areaOrder
					.map((area) => {
						const items = visible.filter((c) => c.week === week && c.area === area);
						const present = new Set(items.map((c) => c.number));
						const notes = (journal[week]?.[area] ?? []).filter((n) =>
							n.prs.every((p) => present.has(p))
						);
						const covered = new Set(notes.flatMap((n) => n.prs));
						return {
							area,
							items,
							notes,
							unsummarised: items.filter((c) => !covered.has(c.number))
						};
					})
					.filter((group) => group.items.length)
			}));
	});

	function summarize(body: string): string[] {
		return body
			.split(/\n\s*\n/)
			.map((p) =>
				p
					.replace(/^#{1,6}\s*/gm, '')
					.replace(/[*_`]/g, '')
					.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
					.trim()
			)
			.filter(Boolean)
			.slice(0, 1);
	}
</script>

<svelte:head>
	{#if heroSrcset}
		<link
			rel="preload"
			as="image"
			href={heroSrc}
			imagesrcset={heroSrcset}
			imagesizes="100vw"
			fetchpriority="high"
		/>
	{/if}
</svelte:head>

<Seo
	title="Releases"
	description="Mudcrab releases and a week by week journal of recent changes, from GitHub."
	path="/releases"
/>

{#snippet devNotesBody(w: (typeof weeks)[number])}
	<ul class="m-0 list-none divide-y divide-white/8 px-4 py-2">
		{#each w.items.filter((item) => item.title?.trim()) as item (item.number)}
			<li class="space-y-1.5 py-3">
				<div class="flex flex-wrap items-center gap-3 text-xs text-[#8d98a3]">
					{#if kindLabel[item.kind]}
						<span class="border border-[#33404d] bg-[#121820] px-2 py-0.5 uppercase tracking-[0.06em] text-[#b7c2cd]">
							{kindLabel[item.kind]}
						</span>
					{/if}
					<span>{item.date}</span>
				</div>
				<p class="m-0 text-sm text-[#dbe2e8] [overflow-wrap:anywhere]">{item.title}</p>
				<Link href={item.url} external>View PR #{item.number} on GitHub</Link>
			</li>
		{/each}
	</ul>
{/snippet}

{#snippet weekBody(w: (typeof weeks)[number], index: number)}
	<div class="space-y-5 pt-2">
		{#if summaryLine(w)}
			<p class="m-0 border-l-2 border-[#7b8996] pl-4 text-sm leading-relaxed text-[#cfd8e0]">
				{summaryLine(w)}
			</p>
		{/if}

		{#if index === 0}
			<figure class="m-0 overflow-hidden border border-white/10 bg-[#0b1016]">
				<img
					src="/images/showcase-06.webp"
					alt="A rocky, snow-dusted mountainside above a pine forest rendered in the Mudcrab engine"
					width="1600"
					height="900"
					class="aspect-[21/9] max-h-72 w-full object-cover object-[center_62%] brightness-[0.88] contrast-[1.06]"
				/>
				<figcaption class="border-t border-white/10 px-3.5 py-2 text-xs text-[#9aa5b0]">
					Distant trees rendered by the Mudcrab engine (<Link
						href={`${GITHUB_URL}/pull/1221`}
						variant="inline"
						external
					>
						PR #1221
					</Link>).
				</figcaption>
			</figure>
		{/if}

		<div>
			{#each w.areas as group (group.area)}
				{@const shown = group.notes.filter((note) => note.text !== summaryLine(w))}
				{@const key = `${w.week}|${group.area}`}
				{@const open = expanded.has(key) || shown.length <= PREVIEW}
				{#if shown.length}
					<article class="mt-6 space-y-3">
						<div class="flex flex-wrap items-baseline justify-between gap-2 border-b border-white/10 pb-2">
							<h3 class="m-0 text-sm font-semibold uppercase tracking-[0.08em] text-[#e6ebf0]">
								{areaName(group.area)}
							</h3>
							<span class="text-xs text-[#8d98a3]">
								{shown.length} {plural(shown.length, 'highlight', 'highlights')} from {count(group.items.length)}
							</span>
						</div>
						<ul class="m-0 list-none space-y-3 p-0">
							{#each open ? shown : shown.slice(0, PREVIEW) as note (note.text)}
								<li class="flex items-start gap-3 text-sm text-[#a8b3bd]">
									<span class="mt-2 h-1.5 w-1.5 shrink-0 rotate-45 bg-[#9fb0c0]" aria-hidden="true"></span>
									<span class="min-w-0 flex-1 leading-relaxed">
										{note.text}{#if note.prs.length > 0}{' '}
											<a
												href={`${GITHUB_URL}/pull/${note.prs[0]}`}
												target="_blank"
												rel="noopener noreferrer"
												aria-label={`PR #${note.prs[0]} on GitHub (opens in new tab)`}
												class="inline-flex align-middle text-[#8e9aa6] hover:text-white"
											>
												<ExternalLink size={13} aria-hidden="true" />
											</a>{/if}
									</span>
								</li>
							{/each}
						</ul>
						{#if !open}
							<button type="button" class="nordic-btn-ghost" onclick={() => expand(key)}>
								Show all {shown.length}
							</button>
						{/if}
					</article>
				{/if}
			{/each}
		</div>

		<div class="nordic-accordion border-t border-white/10 pt-2">
			<Accordion
				flush
				items={[{ value: `notes-${w.week}`, title: `Developers' notes (${w.items.length})` }]}
			>
				{#snippet contentSnippet()}
					{@render devNotesBody(w)}
				{/snippet}
			</Accordion>
		</div>
	</div>
{/snippet}

<main id="main" tabindex="-1" data-theme="mudcrab" class="nordic-page min-h-[100svh] text-[#e6ebf0]">
	<!-- Full-bleed dark cold-graded mountain masthead -->
	<header class="masthead relative isolate overflow-hidden pt-28 pb-7 md:pt-36 md:pb-8">
		<div class="masthead-media absolute inset-0 -z-10" aria-hidden="true">
			<picture class="block h-full w-full">
				{#if heroSrcset}
					<source type="image/webp" srcset={heroSrcset} sizes="100vw" />
				{/if}
				<img
					src={heroSrc}
					srcset={heroSrcset}
					sizes="100vw"
					alt=""
					width="1600"
					height="900"
					fetchpriority="high"
					decoding="async"
					class="masthead-art h-full w-full object-cover object-[center_45%]"
				/>
			</picture>
			<div class="masthead-veil absolute inset-0"></div>
		</div>

		<div class="page-container">
			<h1 class="page-title">Releases</h1>
			<div class="page-rule mt-3.5" aria-hidden="true"></div>
			<div class="mt-3.5 flex flex-wrap items-center justify-between gap-4">
				<p class="page-lead">
					{#if latestRelease}
						Tagged versions published on GitHub, and a journal of the work since.
					{:else}
						What changed in Mudcrab, week by week, in plain words.
					{/if}
				</p>
				<button
					type="button"
					class="cursor-pointer border border-white/20 bg-transparent px-3 py-1.5 text-xs text-[#cfd7df] transition-colors hover:border-white/45 hover:text-white disabled:opacity-50"
					disabled={releasesQuery.loading}
					onclick={() => releasesQuery.refresh()}
				>
					{releasesQuery.loading ? 'Refreshing...' : 'Refresh releases'}
				</button>
			</div>
		</div>
	</header>

	<div class="page-container pb-16">
		{#if releasesData.savedAt}
			<div class="mb-6">
				<Alert tone="warning" title="Reading from a saved copy">
					GitHub is not answering right now. This journal was saved on {formatDate(
						releasesData.savedAt
					)}{releasesData.releasesUnknown ? ', and new releases could not be checked' : ''}.
				</Alert>
			</div>
		{/if}

		<!-- Featured download card -->
		<section id="latest" aria-labelledby="latest-heading" class="mt-2">
			<div class="featured-card relative">
				<span class="active-frame" aria-hidden="true">
					<span class="corner tl"></span>
					<span class="corner tr"></span>
					<span class="corner bl"></span>
					<span class="corner br"></span>
				</span>

				<div class="relative z-10">
					<p class="eyebrow m-0 flex items-center gap-2">
						<span class="eyebrow-diamond" aria-hidden="true"></span>
						<span>
							{latestRelease
								? `${latestRelease.prerelease ? 'PRE-RELEASE · ' : 'LATEST RELEASE · '}${formatDate(latestRelease.published_at)}`
								: 'GITHUB RELEASES'}
						</span>
					</p>

					<h2 id="latest-heading" class="featured-title mt-3">
						{latestRelease ? latestRelease.name || latestRelease.tag_name : 'Latest release'}
					</h2>

					<p class="featured-copy mt-2 max-w-[54ch]">
						{#if latestRelease?.body}
							{summarize(latestRelease.body)[0]}
						{:else if releasesData.releasesUnknown}
							New releases could not be checked right now. Browse tagged versions directly on
							GitHub.
						{:else}
							No version is out yet. Tagged builds and installers are published directly on GitHub
							releases.
						{/if}
					</p>

					{#if latestRelease?.assets?.length}
						<ul class="m-0 mt-5 grid list-none gap-2 border-t border-white/10 p-0 pt-4 sm:grid-cols-2">
							{#each latestRelease.assets as asset (asset.name)}
								<li class="flex flex-wrap items-center justify-between gap-2 text-sm">
									<Link href={asset.browser_download_url} external>
										<span class="inline-flex items-center gap-2">
											<Download size={15} aria-hidden="true" />
											<span>{asset.name}</span>
										</span>
									</Link>
									<span class="text-xs text-[#8d98a3]">
										{(asset.size / 1024 / 1024).toFixed(1)} MB
									</span>
								</li>
							{/each}
						</ul>
					{/if}

					<div class="mt-6 flex flex-wrap items-center gap-3.5">
						<a
							href={latestRelease?.html_url ?? `${GITHUB_URL}/releases`}
							target="_blank"
							rel="noopener noreferrer"
							class="nordic-btn nordic-btn-primary"
						>
							<span class="btn-frame" aria-hidden="true"></span>
							<Download size={15} strokeWidth={2} aria-hidden="true" />
							<span>{latestRelease ? 'View release on GitHub' : 'GitHub releases'}</span>
						</a>

						<a href={resolve('play')} class="nordic-btn nordic-btn-secondary">
							<span class="btn-frame" aria-hidden="true"></span>
							<span>How to install</span>
						</a>
					</div>
				</div>
			</div>
		</section>

		<!-- Release archive -->
		<section aria-labelledby="archive-heading" class="mt-10">
			<h2 id="archive-heading" class="section-heading">Release archive</h2>
			<div class="mt-4 space-y-3">
				<a
					href={`${GITHUB_URL}/releases`}
					target="_blank"
					rel="noopener noreferrer"
					class="archive-row group"
				>
					<div>
						<p class="m-0 text-[0.98rem] font-semibold text-[#e6ebf0] group-hover:text-white">
							All GitHub releases
						</p>
						<p class="m-0 mt-0.5 text-sm text-[#8d98a3]">
							Full changelogs, checksums, and packaged archives.
						</p>
					</div>
					<span class="shrink-0 text-sm text-[#c4ced8] transition-colors group-hover:text-white">
						View archive &rarr;
					</span>
				</a>

				<a
					href={GITHUB_URL}
					target="_blank"
					rel="noopener noreferrer"
					class="archive-row group"
				>
					<div>
						<p class="m-0 text-[0.98rem] font-semibold text-[#e6ebf0] group-hover:text-white">
							Track development on main
						</p>
						<p class="m-0 mt-0.5 text-sm text-[#8d98a3]">
							Follow commits, pull requests, and open issues.
						</p>
					</div>
					<span class="shrink-0 text-sm text-[#c4ced8] transition-colors group-hover:text-white">
						Open repository &rarr;
					</span>
				</a>
			</div>

			{#if olderReleases.length > 0}
				<ul class="m-0 mt-6 list-none divide-y divide-white/8 border-y border-white/10 p-0">
					{#each olderReleases as rel (rel.tag_name)}
						<li class="flex flex-wrap items-center justify-between gap-4 py-3.5">
							<Link href={rel.html_url} external>{rel.name || rel.tag_name}</Link>
							<span class="text-xs text-[#8d98a3]">{formatDate(rel.published_at)}</span>
						</li>
					{/each}
				</ul>
			{/if}
		</section>

		<!-- Weekly changelog journal (preserves #changes [role="tab"] test hooks) -->
		{#if changes.length}
			<section id="changes" aria-labelledby="changes-heading" class="mt-16 scroll-mt-24">
				<h2 id="changes-heading" class="section-heading">The journal</h2>
				<p class="mt-2 text-sm text-[#9aa5b0]">
					What changed in Mudcrab, week by week, in plain words.
				</p>

				{#if totalWeeks > 1}
					<div class="mt-5 flex flex-wrap gap-2" role="tablist" aria-label="Change area filter">
						{#each filters as f (f)}
							<button
								type="button"
								id="releases-tab-{f.toLowerCase().replaceAll(' ', '-')}"
								role="tab"
								aria-selected={filter === f}
								tabindex={filter === f ? 0 : -1}
								onclick={() => (filter = f)}
								onkeydown={(e) =>
									tabKeydown(
										e,
										filters,
										f,
										(id) => (filter = id),
										(id) => `releases-tab-${id.toLowerCase().replaceAll(' ', '-')}`
									)}
								class={['nordic-tab', { 'is-active': filter === f }]}
							>
								{areaName(f)} {filterCount(f)}
							</button>
						{/each}
					</div>
				{/if}

				<div class="mt-6 space-y-4 nordic-accordion">
					{#each weeks as w, i (w.week)}
						<Accordion
							defaultValue={i === 0 ? w.week : undefined}
							desktopOnlyDefault={i === 0}
							items={[
								{
									value: w.week,
									title: `Week of ${weekName(w.week)}`,
									subtitle: `${weekRange(w.week)} · ${count(w.items.length)}${w.headline ? `: ${w.headline}` : ''}`
								}
							]}
						>
							{#snippet contentSnippet()}
								{@render weekBody(w, i)}
							{/snippet}
						</Accordion>
					{/each}
				</div>

				<div class="mt-6 flex flex-wrap items-center gap-6 text-sm">
					<Link href={`${GITHUB_URL}/pulls?q=is%3Apr+is%3Amerged`} external>
						The full history on GitHub
					</Link>
				</div>
			</section>
		{/if}

		<!-- How to follow (restored from previous page in Nordic style) -->
		<section id="follow" aria-labelledby="follow-heading" class="mt-16 scroll-mt-24">
			<div class="slab-card relative p-6">
				<span class="corners" aria-hidden="true">
					<span class="c tl"></span>
					<span class="c tr"></span>
					<span class="c bl"></span>
					<span class="c br"></span>
				</span>
				<h2 id="follow-heading" class="section-heading">How to follow</h2>
				<p class="mt-2 max-w-[62ch] text-sm leading-relaxed text-[#a8b3bd]">
					{#if latestRelease}
						Hear when the next version is published: on GitHub, press Watch, choose Custom, tick
						Releases, then Apply.
					{:else if releasesData.releasesUnknown}
						Hear when a version is published: on GitHub, press Watch, choose Custom, tick Releases,
						then Apply.
					{:else}
						No version is out yet. On GitHub, press Watch, choose Custom, tick Releases, then Apply.
					{/if}
				</p>
				<div class="mt-5 flex flex-wrap items-center gap-4 text-sm">
					<a
						href={`${GITHUB_URL}/releases`}
						target="_blank"
						rel="noopener noreferrer"
						class="nordic-btn nordic-btn-primary"
					>
						<span class="btn-frame" aria-hidden="true"></span>
						<span>GitHub releases</span>
					</a>
					<Link href="/releases/feed.xml">Subscribe (Atom)</Link>
					<Link href={DISCORD_URL} external>Ask on Discord</Link>
				</div>
			</div>
		</section>
	</div>

	<!-- Minimal Nordic footer bar -->
	<footer class="border-t border-white/10 bg-[#070a0d] py-5">
		<div class="page-container">
			<p class="m-0 flex flex-wrap items-center gap-3 text-[0.8125rem] tracking-[0.02em] text-[#8d98a3]">
				<span>Engine: Bevy</span>
				<span class="opacity-65" aria-hidden="true">•</span>
				<span>Open Source</span>
				<span class="opacity-65" aria-hidden="true">•</span>
				<span>Built by fans</span>
			</p>
		</div>
	</footer>
</main>

<style>
	.nordic-page {
		background-color: #070a0d;
	}

	.page-container {
		width: calc(100% - (var(--page-gutter) * 2));
		max-width: 62rem;
		margin-inline: auto;
	}

	.masthead-media {
		mask-image: linear-gradient(180deg, black 0%, black 70%, transparent 100%);
	}
	.masthead-art {
		filter: saturate(0.24) brightness(0.6) contrast(1.16);
	}
	.masthead-veil {
		background:
			linear-gradient(180deg, rgb(7 10 13 / 0.4) 0%, rgb(7 10 13 / 0.6) 65%, #070a0d 100%),
			linear-gradient(90deg, rgb(7 10 13 / 0.72) 0%, rgb(7 10 13 / 0.3) 50%, rgb(7 10 13 / 0.62) 100%);
	}

	.page-title {
		margin: 0;
		font-family: Georgia, 'Liberation Serif', 'DejaVu Serif', 'Times New Roman', serif;
		font-size: clamp(2.15rem, 4vw, 2.85rem);
		font-weight: 400;
		line-height: 1.1;
		letter-spacing: -0.01em;
		text-transform: none;
		color: #f2f5f8;
		text-shadow: 0 2px 24px rgb(0 0 0 / 0.7);
	}
	.page-rule {
		height: 1px;
		background: linear-gradient(
			90deg,
			rgb(255 255 255 / 0.24) 0%,
			rgb(255 255 255 / 0.14) 70%,
			transparent 100%
		);
	}
	.page-lead {
		margin-bottom: 0;
		font-size: clamp(1rem, 1.3vw, 1.08rem);
		color: #c2cbd4;
		text-shadow: 0 1px 12px rgb(0 0 0 / 0.85);
	}

	/* Featured download card */
	.featured-card {
		background: #10161d;
		border: 1px solid rgb(208 218 228 / 0.52);
		padding: 1.75rem 2rem;
	}
	.active-frame {
		pointer-events: none;
		position: absolute;
		inset: 4px;
		border: 1px solid rgb(208 218 228 / 0.26);
	}
	.corner {
		position: absolute;
		width: 6px;
		height: 6px;
		border: 1px solid rgb(225 232 238 / 0.7);
	}
	.corner.tl {
		top: -1px;
		left: -1px;
		border-right: 0;
		border-bottom: 0;
	}
	.corner.tr {
		top: -1px;
		right: -1px;
		border-left: 0;
		border-bottom: 0;
	}
	.corner.bl {
		bottom: -1px;
		left: -1px;
		border-right: 0;
		border-top: 0;
	}
	.corner.br {
		bottom: -1px;
		right: -1px;
		border-left: 0;
		border-top: 0;
	}
	.eyebrow {
		font-size: 0.72rem;
		font-weight: 500;
		letter-spacing: 0.14em;
		text-transform: uppercase;
		color: #9aa7b4;
	}
	.eyebrow-diamond {
		width: 0.45rem;
		height: 0.45rem;
		background: #cbd5df;
		transform: rotate(45deg);
	}
	.featured-title {
		margin: 0;
		font-family: Georgia, 'Liberation Serif', 'DejaVu Serif', 'Times New Roman', serif;
		font-size: clamp(1.35rem, 2.2vw, 1.7rem);
		font-weight: 400;
		line-height: 1.2;
		letter-spacing: -0.01em;
		text-transform: none;
		color: #f3f6f8;
	}
	.featured-copy {
		margin-bottom: 0;
		font-size: 0.94rem;
		line-height: 1.55;
		color: #9faab5;
	}

	/* Nordic buttons */
	.nordic-btn {
		position: relative;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 0.5rem;
		min-height: 2.7rem;
		padding: 0.55rem 1.25rem;
		font-size: 0.9rem;
		font-weight: 500;
		text-decoration: none;
		white-space: nowrap;
		transition: background-color 150ms ease, border-color 150ms ease, color 150ms ease;
	}
	.btn-frame {
		pointer-events: none;
		position: absolute;
		inset: 3px;
		border: 1px solid transparent;
	}
	.nordic-btn-primary {
		background: #e6ebf0;
		color: #11161c;
		border: 1px solid #d4dbe2;
	}
	.nordic-btn-primary .btn-frame {
		border-color: rgb(25 35 45 / 0.35);
	}
	.nordic-btn-primary:hover {
		background: #f5f8fa;
	}
	.nordic-btn-secondary {
		background: rgb(14 19 24 / 0.5);
		color: #e5eaee;
		border: 1px solid rgb(208 218 228 / 0.4);
	}
	.nordic-btn-secondary .btn-frame {
		border-color: rgb(208 218 228 / 0.24);
	}
	.nordic-btn-secondary:hover {
		background: rgb(25 34 44 / 0.72);
		border-color: rgb(235 240 245 / 0.65);
		color: #ffffff;
	}

	.section-heading {
		margin: 0;
		font-family: Georgia, 'Liberation Serif', 'DejaVu Serif', 'Times New Roman', serif;
		font-size: clamp(1.3rem, 2vw, 1.55rem);
		font-weight: 400;
		line-height: 1.2;
		letter-spacing: -0.01em;
		text-transform: none;
		color: #eff3f7;
	}

	/* Platform slab cards */
	.slab-card {
		background: #0e1318;
		border: 1px solid #28333e;
		padding: 1.15rem 1.25rem;
	}
	.corners {
		pointer-events: none;
		position: absolute;
		inset: 0;
	}
	.corners .c {
		position: absolute;
		width: 6px;
		height: 6px;
		border: 1px solid #4d5b68;
	}
	.corners .tl {
		top: -1px;
		left: -1px;
		border-right: 0;
		border-bottom: 0;
	}
	.corners .tr {
		top: -1px;
		right: -1px;
		border-left: 0;
		border-bottom: 0;
	}
	.corners .bl {
		bottom: -1px;
		left: -1px;
		border-right: 0;
		border-top: 0;
	}
	.corners .br {
		bottom: -1px;
		right: -1px;
		border-left: 0;
		border-top: 0;
	}

	/* Archive rows */
	.archive-row {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 1rem;
		padding: 1.15rem 1.4rem;
		background: #0e1318;
		border: 1px solid #26303a;
		text-decoration: none;
		transition: border-color 150ms ease, background-color 150ms ease;
	}
	.archive-row:hover {
		background: #121820;
		border-color: #465564;
	}

	.nordic-tab {
		padding: 0.4rem 0.95rem;
		border: 1px solid #2b3641;
		background: #0b1015;
		color: #9aa5b0;
		font-size: 0.875rem;
		cursor: pointer;
		transition: border-color 150ms ease, color 150ms ease, background-color 150ms ease;
	}
	.nordic-tab.is-active {
		border-color: #cbd5df;
		background: #17202a;
		color: #ffffff;
	}
	.nordic-btn-ghost {
		padding: 0.4rem 0.75rem;
		border: 1px solid #2b3641;
		background: transparent;
		color: #cbd5df;
		font-size: 0.85rem;
		cursor: pointer;
	}
	.nordic-btn-ghost:hover {
		border-color: #8d9aa7;
		color: #ffffff;
	}

	.nordic-accordion :global(.accordion) {
		border-top-color: #26303a;
	}
	.nordic-accordion :global(.accordion-item) {
		border-bottom-color: #26303a;
	}
	.nordic-accordion :global(.accordion-trigger[data-state='open']) {
		box-shadow: inset 2px 0 0 #cbd5df;
		background-color: rgb(255 255 255 / 0.03);
	}
	.nordic-accordion :global(.accordion-chevron) {
		color: #9aa6b2;
	}
</style>
