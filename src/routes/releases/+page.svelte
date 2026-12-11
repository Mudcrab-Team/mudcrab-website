<script lang="ts">
	import Download from '@lucide/svelte/icons/download';
	import ExternalLink from '@lucide/svelte/icons/external-link';
	import { headlines, journal, weekOf } from '#lib/journal.ts';
	import { plural } from '#lib/plural.ts';
	import { areaOrder, describeTitle, kindLabel, type ChangeKind } from '#lib/plain.ts';
	import { DISCORD_URL, GITHUB_URL } from '#lib/site.ts';
	import type { PageData } from './$types';
	import Accordion from '../../components/Accordion.svelte';
	import Alert from '../../components/Alert.svelte';
	import Badge from '../../components/Badge.svelte';
	import Button from '../../components/Button.svelte';
	import Card from '../../components/Card.svelte';
	import Figure from '../../components/Figure.svelte';
	import Link from '../../components/Link.svelte';
	import PageHero from '../../components/PageHero.svelte';
	import Prose from '../../components/Prose.svelte';
	import Section from '../../components/Section.svelte';
	import Seo from '../../components/Seo.svelte';
	import Tabs from '../../components/Tabs.svelte';

	let { data }: { data: PageData } = $props();

	const latestRelease = $derived(data.releases?.[0]);
	const olderReleases = $derived(data.releases?.slice(1, 6) ?? []);

	const badgeTone: Record<ChangeKind, 'primary' | 'accent' | 'success' | 'neutral'> = {
		new: 'primary',
		fix: 'accent',
		faster: 'success',
		idea: 'neutral',
		upkeep: 'neutral',
		'': 'neutral'
	};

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
		(data.changes ?? []).map((c) => {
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

<Seo
	title="Releases"
	description="Mudcrab releases and a week by week journal of recent changes, from GitHub."
	path="/releases"
/>

{#snippet devNotesBody(w: (typeof weeks)[number])}
	<ul class="m-0 list-none divide-y divide-base-300 p-6">
		{#each w.items.filter((item) => item.title?.trim()) as item (item.number)}
			<li class="space-y-1.5 py-3">
				<div class="flex flex-wrap items-center gap-3">
					{#if kindLabel[item.kind]}
						<Badge tone={badgeTone[item.kind]}>{kindLabel[item.kind]}</Badge>
					{/if}
					<span class="text-caption text-base-content/80">{item.date}</span>
				</div>
				<Prose><p class="[overflow-wrap:anywhere]">{item.title}</p></Prose>
				<Link href={item.url} external>View on GitHub</Link>
			</li>
		{/each}
	</ul>
{/snippet}

{#snippet weekBody(w: (typeof weeks)[number], index: number)}
	<div class="space-y-6 pt-2">
		{#if summaryLine(w)}
			<Prose>
				<p
					class={index === 0
						? 'text-lead border-l-2 border-primary pl-4 text-base-content'
						: 'text-lead text-base-content'}
				>
					{summaryLine(w)}
				</p>
			</Prose>
		{/if}

		{#if index === 0}
			<Figure
				src="/images/showcase-06.webp"
				alt="A rocky, snow-dusted mountainside above a pine forest rendered in the Mudcrab engine"
				width="1600"
				height="900"
				aspect="21/9"
				imgClass="max-h-72 object-cover object-[center_62%] brightness-[0.85] contrast-[1.06]"
				class="mb-6"
			>
				{#snippet caption()}
					<span>
						Distant trees rendered by the Mudcrab engine (<Link
							href={`${GITHUB_URL}/pull/1221`}
							variant="inline"
							external
						>
							PR #1221
						</Link>).
					</span>
				{/snippet}
			</Figure>
		{/if}

		<div>
			{#each w.areas as group (group.area)}
				{@const shown = group.notes.filter((note) => note.text !== summaryLine(w))}
				{@const key = `${w.week}|${group.area}`}
				{@const open = expanded.has(key) || shown.length <= PREVIEW}
				{#if shown.length}
					<article class="mt-8 space-y-4">
						<div
							class="flex flex-wrap items-baseline justify-between gap-2 border-b border-base-300 pb-2"
						>
							<h3 class="text-h3 font-display text-base-content uppercase">
								{areaName(group.area)}
							</h3>
							<span class="text-caption text-base-content/85">
								{shown.length}
								{plural(shown.length, 'highlight', 'highlights')} from {count(group.items.length)}
							</span>
						</div>
						<ul class="m-0 list-none space-y-4 p-0">
							{#each open ? shown : shown.slice(0, PREVIEW) as note (note.text)}
								<li class="text-body flex items-start gap-3 text-base-content">
									<span class="diamond-dot mt-2 shrink-0" aria-hidden="true"></span>
									<span class="text-body min-w-0 flex-1">
										{note.text}{#if note.prs.length > 0}{' '}
											<a
												href={`${GITHUB_URL}/pull/${note.prs[0]}`}
												target="_blank"
												rel="noopener noreferrer"
												aria-label={`PR #${note.prs[0]} on GitHub (opens in new tab)`}
												title={`PR #${note.prs[0]} on GitHub`}
												class="-my-3 inline-flex min-h-12 min-w-12 items-center justify-center p-3 align-middle text-base-content/75 transition-colors hover:text-primary"
											>
												<ExternalLink size={14} aria-hidden="true" />
											</a>{/if}
									</span>
								</li>
							{/each}
						</ul>
						{#if !open}
							<Button variant="secondary" onclick={() => expand(key)}>
								Show all {shown.length}
							</Button>
						{/if}
					</article>
				{/if}
			{/each}
		</div>

		<Accordion
			flush
			class="border-t border-base-300 pt-2"
			items={[
				{
					value: `notes-${w.week}`,
					title: `Developers' notes (${w.items.length})`
				}
			]}
		>
			{#snippet contentSnippet()}
				{@render devNotesBody(w)}
			{/snippet}
		</Accordion>
	</div>
{/snippet}

{#snippet journalWeeks()}
	<div class="space-y-4">
		{#each weeks as w, i (w.week)}
			<div data-theme="mudcrab">
				<Accordion
					class="week-accordion"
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
			</div>
		{/each}
	</div>
{/snippet}

<main id="main" tabindex="-1">
	<div class="releases-hero">
		<PageHero
			compact
			scrim
			fx="snow"
			title="Releases"
			image="/images/showcase-01.webp"
			position="center 18%"
			mobilePosition="center 22%"
		>
			<p>
				{#if latestRelease}
					Tagged versions published on GitHub, and a journal of the work since.
				{:else}
					What changed in Mudcrab, week by week, in plain words.
				{/if}
			</p>
		</PageHero>
	</div>

	{#if data.savedAt}
		<div class="wrap pt-6">
			<Alert tone="warning" title="Reading from a saved copy">
				GitHub is not answering right now. This journal was saved on {formatDate(
					data.savedAt
				)}{data.releasesUnknown ? ', and new releases could not be checked' : ''}.
			</Alert>
		</div>
	{/if}

	{#if latestRelease}
		<Section id="latest" heading="Latest release">
			<Card
				eyebrow={`${latestRelease.prerelease ? 'Pre-release · ' : ''}${formatDate(latestRelease.published_at)}`}
				title={latestRelease.name || latestRelease.tag_name}
			>
				{#if latestRelease.body}
					<Prose>
						{#each summarize(latestRelease.body) as para (para)}
							<p>{para}</p>
						{/each}
					</Prose>
				{/if}
				{#if latestRelease.assets?.length}
					<ul class="mt-4 grid list-none gap-2 border-t border-base-300 p-0 pt-4 sm:grid-cols-2">
						{#each latestRelease.assets as asset (asset.name)}
							<li class="text-body flex flex-wrap items-center justify-between gap-2">
								<Link href={asset.browser_download_url} external>
									<span class="inline-flex items-center gap-2">
										<Download size={16} aria-hidden="true" />
										<span>{asset.name}</span>
									</span>
								</Link>
								<span class="text-caption text-base-content/85">
									{(asset.size / 1024 / 1024).toFixed(1)} MB
								</span>
							</li>
						{/each}
					</ul>
				{/if}
				{#snippet footer()}
					<Link href={latestRelease.html_url} external>View release on GitHub</Link>
				{/snippet}
			</Card>

			{#if olderReleases.length > 0}
				<ul class="mt-4 list-none divide-y divide-base-300 p-0">
					{#each olderReleases as rel (rel.tag_name)}
						<li class="flex flex-wrap items-center justify-between gap-4 py-4">
							<Link href={rel.html_url} external>{rel.name || rel.tag_name}</Link>
							<span class="text-caption text-base-content/85">{formatDate(rel.published_at)}</span>
						</li>
					{/each}
				</ul>
			{/if}
		</Section>
	{/if}

	<Section
		id="changes"
		heading="The journal"
		lead={weeks.length === 1 && filter === 'All'
			? 'Mudcrab is new: this is the first week of changes.'
			: undefined}
	>
		{#if changes.length}
			{#if totalWeeks > 1}
				<Tabs
					class="releases-tabs"
					bind:value={filter}
					items={filters.map((f) => ({ value: f, label: `${areaName(f)} ${filterCount(f)}` }))}
				>
					{#snippet contentSnippet(item)}
						<!-- every panel shows the same filtered journal, so render it for the active tab only -->
						{#if item.value === filter}
							{@render journalWeeks()}
						{/if}
					{/snippet}
				</Tabs>
			{:else}
				{@render journalWeeks()}
			{/if}

			<div class="mt-6">
				<Link href={`${GITHUB_URL}/pulls?q=is%3Apr+is%3Amerged`} external>
					The full history on GitHub
				</Link>
			</div>
		{/if}
	</Section>

	<Section
		id="follow"
		heading="How to follow"
		class="pb-0"
		lead={latestRelease
			? 'Hear when the next version is published: on GitHub, press Watch, choose Custom, tick Releases, then Apply.'
			: data.releasesUnknown
				? 'Hear when a version is published: on GitHub, press Watch, choose Custom, tick Releases, then Apply.'
				: 'No version is out yet. On GitHub, press Watch, choose Custom, tick Releases, then Apply.'}
	>
		<div class="flex flex-wrap items-baseline gap-6">
			<Button href={`${GITHUB_URL}/releases`} target="_blank" variant="primary" size="lg">
				GitHub releases
			</Button>
			<Link href="/releases/feed.xml">Subscribe (Atom)</Link>
			<Link href={DISCORD_URL} external>Ask on Discord</Link>
		</div>
	</Section>
</main>

<style>
	:global(.releases-hero .art) {
		filter: sepia(0.25) saturate(0.9) hue-rotate(-8deg);
	}
	:global(.week-accordion .accordion-trigger .text-body) {
		font-size: var(--text-h3);
		line-height: 1.3;
	}
	@media (max-width: 480px) {
		:global(.releases-tabs .tabs-list) {
			display: grid;
			grid-template-columns: repeat(2, minmax(0, 1fr));
			gap: 0.375rem;
			border-bottom: 0;
			overflow: visible;
		}
		:global(.releases-tabs .tabs-trigger) {
			min-height: 3rem;
			width: 100%;
			border: 1px solid var(--color-border);
			border-radius: var(--radius-sm);
			color: var(--color-text);
			text-align: center;
		}
		:global(.releases-tabs .tabs-trigger[data-state='active']) {
			border: 2px solid var(--color-primary);
			background: color-mix(in oklab, var(--color-primary) 12%, transparent);
			font-weight: 700;
		}
		:global(.releases-tabs .tabs-trigger::after) {
			display: none;
		}
	}
</style>
