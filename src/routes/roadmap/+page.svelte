<script lang="ts">
	import ChevronRight from '@lucide/svelte/icons/chevron-right';
	import ScrollText from '@lucide/svelte/icons/scroll-text';
	import Search from '@lucide/svelte/icons/search';
	import Sparkles from '@lucide/svelte/icons/sparkles';
	import Wrench from '@lucide/svelte/icons/wrench';
	import Zap from '@lucide/svelte/icons/zap';
	import { browser } from '$app/env';
	import { afterNavigate } from '$app/navigation';
	import { page } from '$app/state';
	import { reveal, rise } from '#lib/motion.ts';
	import { plural } from '#lib/plural.ts';
	import { describeTitle, kindLabel, type ChangeKind } from '#lib/plain.ts';
	import { GITHUB_URL, ROADMAP_DOCS_URL, ROADMAP_PHASE_URLS } from '#lib/site.ts';
	import { plainTasks } from '#lib/tasks.ts';
	import type { PageData } from './$types';
	import Alert from '../../components/Alert.svelte';
	import Button from '../../components/Button.svelte';
	import Card from '../../components/Card.svelte';
	import Figure from '../../components/Figure.svelte';
	import Link from '../../components/Link.svelte';
	import PageHero from '../../components/PageHero.svelte';
	import Prose from '../../components/Prose.svelte';
	import Section from '../../components/Section.svelte';
	import Seo from '../../components/Seo.svelte';
	import Switch from '../../components/Switch.svelte';
	import Tabs from '../../components/Tabs.svelte';
	import TextInput from '../../components/TextInput.svelte';

	let { data }: { data: PageData } = $props();

	type PhaseState = 'testing' | 'planned';
	const phases: {
		name: string;
		short: string;
		summary: string;
		state: PhaseState;
		label: string;
		goal: string;
		issue?: number;
	}[] = [
		{
			name: 'Asset modernization pipeline',
			short: 'Asset conversion',
			summary:
				'Convert the plugins, archives, models, textures and scripts into formats the engine can load.',
			state: 'testing',
			label: 'Done when',
			goal: 'Every supported input converts, every artifact passes validation, and the manifest is published as complete.',
			issue: 162
		},
		{
			name: 'Core engine runtime and renderer',
			short: 'Engine and renderer',
			summary:
				'Stream exterior and interior cells on Bevy and draw static geometry in batched indirect calls.',
			state: 'testing',
			label: 'Done when',
			goal: 'The three-repetition target-hardware campaign passes, a baseline is approved, and the visual review is signed.'
		},
		{
			name: 'Scripting, menus and launcher',
			short: 'Scripting and launcher',
			summary: 'A safe scripting sandbox, the Skyrim menus rebuilt natively, and a setup wizard.',
			state: 'planned',
			label: 'Goal',
			goal: 'Run mod scripts in an isolated sandbox, rebuild the old Flash menus as native Bevy UI, generate editor type definitions, and add a setup wizard.'
		},
		{
			name: 'Gameplay, physics and persistence',
			short: 'Gameplay and saves',
			summary:
				'Builds on the first-person walking with Rapier collision that works today: full Rapier 3D physics, animation blending, combat, and save-state snapshots.',
			state: 'planned',
			label: 'Goal',
			goal: 'Core RPG game loops, character physics, AI behaviors, and sub-second save persistence.'
		},
		{
			name: 'Ray tracing, multiplatform and networking',
			short: 'Ray tracing and co-op',
			summary:
				'Ray-traced global illumination, DLSS 3 and FSR 3 frame generation, co-op multiplayer, Linux, macOS, WebAssembly and Android ARM64 targets, and OpenXR VR.',
			state: 'planned',
			label: 'Goal',
			goal: 'Modern rendering pipelines, cross-platform targets, VR support, and native co-op.'
		}
	];

	const parsePhaseParam = (raw: string | null): string | null => {
		if (!raw) return null;
		const n = Number(raw);
		return Number.isInteger(n) && n >= 1 && n <= phases.length ? String(n - 1) : null;
	};

	let selectedPhase = $state<string | null>(null);
	// The ?phase= deep link is client-only: this page is prerendered, so the server has no query.
	const urlPhase = $derived(browser ? parsePhaseParam(page.url.searchParams.get('phase')) : null);

	afterNavigate(({ shallow, type }) => {
		if (shallow && type === 'goto') return;

		selectedPhase = null;
	});

	const PAGE = 8;
	let activeColumn = $state('open');
	let extra = $state<Record<string, number>>({});
	let searchQuery = $state('');
	let upkeep = $state(false);

	const query = $derived(searchQuery.trim().toLowerCase());
	const columnOrder = ['in-progress', 'in-review', 'merge-ready', 'todo', 'done'];
	const rank = (id: string) =>
		columnOrder.includes(id) ? columnOrder.indexOf(id) : columnOrder.length;

	const buckets = $derived.by(() => {
		const ordered = data.columns
			.filter((col) => col.cards.length > 0)
			.toSorted((a, b) => rank(a.id) - rank(b.id));
		const openCols = ordered.filter((c) => c.id !== 'done');
		const doneCols = ordered.filter((c) => c.id === 'done');

		const buildBucket = (id: string, label: string, cols: typeof ordered) => {
			const allCards = cols.flatMap((c) => c.cards);
			const matches = allCards
				.map((card) => ({ ...card, ...describeTitle(card.title) }))
				.filter(
					(card) =>
						(upkeep || !card.isUpkeep) &&
						(query === '' ||
							`${card.title} ${plainTasks[card.number] ?? ''} ${card.number}`
								.toLowerCase()
								.includes(query))
				);
			const first = Math.min(PAGE, matches.length);
			const visible =
				query !== '' ? matches.length : Math.min(matches.length, first + (extra[id] ?? 0));
			const listed = allCards.filter(
				(card) => upkeep || !describeTitle(card.title).isUpkeep
			).length;
			const remoteTotal = cols.reduce((sum, c) => sum + (c.total ?? c.cards.length), 0);
			const complete = remoteTotal <= allCards.length;
			return {
				id,
				label,
				matches,
				visible,
				count: complete ? listed : remoteTotal,
				choresHidden: complete && !upkeep
			};
		};

		return [
			buildBucket('open', 'Open', openCols),
			buildBucket('done', 'Done', doneCols),
			buildBucket('all', 'All', ordered)
		];
	});

	const shown = $derived(buckets.find((c) => c.id === activeColumn) ?? buckets[0]);
	const total = $derived(shown ? shown.count : 0);
	const kindIcon: Partial<Record<ChangeKind, typeof ScrollText>> = {
		new: Sparkles,
		fix: Wrench,
		faster: Zap
	};

	const escapeHtml = (t: string) => t.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
	const wrapIdent = (t: string) =>
		escapeHtml(t).replace(/[A-Za-z0-9_]{12,}/g, (w) =>
			w.replace(/(?<=[a-z0-9]{3})(?=[A-Z][a-z])|(?<=_)(?=[A-Za-z0-9])/g, '<wbr>')
		);

	const currentFocus = $derived(
		phases.find((p) => p.state === 'testing')?.short ?? phases[0].short
	);
</script>

<Seo
	title="Roadmap"
	description="The five development phases of Mudcrab and the live task board from the project's GitHub repository."
	path="/roadmap"
/>

{#snippet phaseDetail(i: number, phase: (typeof phases)[number])}
	<div class="space-y-5 p-4 sm:p-6">
		<p class="text-caption flex items-center gap-2.5 font-semibold text-base-content">
			<span
				class="diamond-dot shrink-0 {phase.state === 'planned' ? 'is-hollow' : ''}"
				aria-hidden="true"
			></span>
			<span>Phase {i + 1} · {phase.state === 'testing' ? 'Built, in testing' : 'Planned'}</span>
		</p>
		<h3 class="text-h3 font-display uppercase">{phase.name}</h3>
		<Prose><p>{phase.summary}</p></Prose>
		<div class="flex items-start gap-4 border-t border-base-300 pt-5">
			<span
				class="diamond-dot mt-2.5 {phase.state === 'planned' ? 'is-hollow' : ''}"
				aria-hidden="true"
			></span>
			<Prose><p><strong>{phase.label}:</strong> {phase.goal}</p></Prose>
		</div>
		<div class="space-y-3 border-t border-base-300 pt-4">
			<div>
				<Link href={ROADMAP_PHASE_URLS[i]} external>Read the phase {i + 1} details</Link>
			</div>
			{#if phase.issue}
				<div class="border-t border-base-300 pt-3">
					<Link href={`${GITHUB_URL}/issues/${phase.issue}`} external>
						Tracked in issue #{phase.issue}
					</Link>
					<p class="text-caption mt-1 text-base-content/80">
						View progress and discussion on GitHub
					</p>
				</div>
			{/if}
		</div>
	</div>
{/snippet}

{#snippet taskPanel()}
	{#if shown}
		<div class="space-y-4">
			<div class="border-t border-base-300 pt-4">
				<p role="status" class="text-body font-semibold text-base-content">
					{#if query !== ''}
						{shown.matches.length}
						{plural(shown.matches.length, 'task matches', 'tasks match')} “{searchQuery.trim()}”.
					{:else if shown.visible === 0 && shown.id === 'todo'}
						{total} tasks are waiting, not yet started.{shown.choresHidden
							? ' (chores hidden)'
							: ' Chores are counted.'}
					{:else}
						Showing {shown.visible} of {total} tasks{shown.choresHidden ? ' (chores hidden)' : ''}.
					{/if}
				</p>
			</div>
			<ul
				class="m-0 list-none divide-y divide-secondary/30 border-y border-secondary/30 p-0 empty:hidden"
			>
				{#each shown.matches.slice(0, shown.visible) as card, n (card.id)}
					{@const Icon = kindIcon[card.kind] ?? ScrollText}
					<li in:rise={{ y: 14, delay: Math.min(Math.max(0, n - 4), 8) * 30 }}>
						<a
							href={card.url}
							target="_blank"
							rel="noopener noreferrer"
							class="select-row group flex min-h-14 items-center gap-3 py-3 pr-2 pl-4 text-base-content no-underline transition-colors hover:bg-secondary/15"
						>
							<Icon size={20} class="hidden shrink-0 text-primary sm:block" aria-hidden="true" />
							<span
								class="min-w-0 flex-1 space-y-1.5 sm:flex sm:items-center sm:justify-between sm:gap-4 sm:space-y-0"
							>
								<span
									class="text-lead line-clamp-3 block leading-normal font-semibold [overflow-wrap:break-word] text-base-content"
								>
									{@html wrapIdent(
										(plainTasks[card.number] ?? card.title).replace(/\s*\(?#\d+\)?/g, '')
									)}
								</span>
								<span
									class="text-caption flex flex-wrap items-center gap-2 text-base-content sm:shrink-0"
								>
									<Icon size={16} class="shrink-0 text-primary sm:hidden" aria-hidden="true" />
									<span>#{card.number}</span>
									{#if card.kind || card.type === 'PullRequest'}
										<span class="sm:hidden">
											{card.kind ? kindLabel[card.kind] : 'Pull request'}
										</span>
									{/if}
								</span>
							</span>
							<span class="sr-only"> (opens in new tab)</span>
							<span class="inline-flex h-12 w-12 shrink-0 items-center justify-center">
								<ChevronRight
									size={24}
									class="text-info transition-transform duration-150 group-hover:translate-x-1"
									aria-hidden="true"
								/>
							</span>
						</a>
					</li>
				{:else}
					{#if query !== '' || shown.id !== 'todo'}
						<li class="px-4 py-4 text-base-content">
							No task here matches. Try another word or status.
						</li>
					{/if}
				{/each}
			</ul>
			<div class="mt-4 flex flex-wrap items-center gap-6">
				{#if shown.visible < shown.matches.length}
					{@const remaining = shown.matches.length - shown.visible}
					<Button
						variant="secondary"
						onclick={() => (extra[shown.id] = (extra[shown.id] ?? 0) + 15)}
					>
						{remaining >= 15 ? 'Show 15 more' : `Show the last ${remaining}`}
					</Button>
				{:else if shown.matches.length > PAGE && query === ''}
					<Button variant="ghost" onclick={() => (extra[shown.id] = 0)}>Show fewer</Button>
				{/if}
				<Link href={data.projectUrl} external>See all {total} on GitHub</Link>
			</div>
		</div>
	{/if}
{/snippet}

<main id="main" tabindex="-1" class="pb-12 lg:pb-16">
	<PageHero
		compact
		night
		title="Roadmap"
		image="/images/valley.webp"
		position="center 30%"
		mobilePosition="30% 40%"
	>
		<p>
			Five phases, from converting Skyrim's file formats to co-op and VR. Today you can convert a
			full install and walk through its world; it is not playable as a game yet.
		</p>
		{#snippet actions()}
			<Button href="#board" variant="primary">See current work</Button>
		{/snippet}
	</PageHero>

	<Section id="phases" heading="Quest journal">
		{#snippet action()}
			<Link href={ROADMAP_DOCS_URL} external>All roadmap documents</Link>
		{/snippet}

		<Card>
			<Tabs
				orientation="vertical"
				bind:value={() => selectedPhase ?? urlPhase ?? '0', (v) => (selectedPhase = v)}
				items={phases.map((phase, i) => ({ value: String(i), label: `${i + 1}. ${phase.short}` }))}
			>
				{#snippet tabSnippet(item)}
					{@const i = Number(item.value)}
					{@const phase = phases[i] ?? phases[0]}
					<span class="flex w-full items-center justify-between gap-2">
						<span>{item.label}</span>
						<span
							class="diamond-dot shrink-0 {phase.state === 'planned' ? 'is-hollow' : ''}"
							aria-hidden="true"
						></span>
					</span>
				{/snippet}
				{#snippet contentSnippet(item)}
					{@const i = Number(item.value)}
					{@const phase = phases[i] ?? phases[0]}
					{@render phaseDetail(i, phase)}
				{/snippet}
				{#snippet aside()}
					<Figure
						src="/images/roadmap-journal.webp"
						alt="An ancient carved stone relief map table with a glowing compass marker in a candlelit Nordic hall"
						aspect="4/3"
						imgClass="journal-photo object-[65%_85%]"
					>
						{#snippet caption()}
							Five phases from asset conversion to co-op and VR.
						{/snippet}
					</Figure>
				{/snippet}
			</Tabs>
			<div class="mt-4 border-t border-secondary/40 pt-4">
				<p class="text-body font-semibold text-base-content">Current focus: {currentFocus}.</p>
				<p class="text-caption mt-1 text-base-content">
					<span class="font-semibold">Legend:</span> Gold marks are built and in testing: the work
					exists and is being checked against the plan.
				</p>
			</div>
		</Card>
	</Section>

	<Section
		id="board"
		heading="Current work"
		lead="The phases above are the plan. These are the individual jobs behind it, live from the project's GitHub board. Underway means someone is working on it now; Waiting means it is queued and not started."
	>
		{#snippet action()}
			<Link href={data.projectUrl} external>Full board</Link>
		{/snippet}

		{#if data.error}
			<Alert tone="warning" title="Board unavailable">
				{data.error}
				<Link href={data.projectUrl} external>View the board on GitHub</Link>.
			</Alert>
		{:else}
			<div use:reveal data-theme="mudcrab">
				<Card>
					<div class="space-y-4">
						<div
							class="flex flex-col gap-3 md:flex-row md:items-center md:justify-between md:gap-6"
						>
							<div class="min-w-0 flex-1">
								<TextInput
									id="roadmap-search"
									type="search"
									label="Search the loaded tasks"
									placeholder="Search by word or number"
									bind:value={searchQuery}
								>
									{#snippet leading()}
										<Search size={18} />
									{/snippet}
								</TextInput>
							</div>
							<div class="flex min-h-12 shrink-0 items-center md:pt-6">
								<Switch label="Show chores (tests, build, cleanup)" bind:checked={upkeep} />
							</div>
						</div>
						<Tabs
							class="roadmap-buckets"
							variant="segmented"
							bind:value={activeColumn}
							items={buckets.map((bucket) => ({
								value: bucket.id,
								label: `${bucket.label} ${bucket.count}`
							}))}
						>
							{#snippet contentSnippet()}
								{@render taskPanel()}
							{/snippet}
						</Tabs>
					</div>
				</Card>
			</div>
		{/if}
	</Section>
</main>

<style>
	:global(.journal-photo) {
		filter: sepia(0.22) saturate(1.1) brightness(0.96);
	}
	@media (max-width: 480px) {
		:global(.roadmap-buckets .tabs-list) {
			display: grid;
			grid-template-columns: repeat(3, minmax(0, 1fr));
			width: 100%;
		}
		:global(.roadmap-buckets .tabs-trigger) {
			padding-inline: 0.5rem;
			text-align: center;
		}
	}
</style>
