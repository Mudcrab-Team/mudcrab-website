<script lang="ts">
	import ChevronRight from '@lucide/svelte/icons/chevron-right';
	import Search from '@lucide/svelte/icons/search';
	import { buildResponsiveSrcset } from '#lib/images.ts';
	import { plural } from '#lib/plural.ts';
	import { describeTitle, kindLabel } from '#lib/plain.ts';
	import { GITHUB_URL, ROADMAP_DOCS_URL, ROADMAP_PHASE_URLS } from '#lib/site.ts';
	import { plainTasks } from '#lib/tasks.ts';
	import { tabKeydown } from '#lib/tabs.ts';
	import { getRoadmapBoard } from './roadmap.remote.ts';
	import type { PageData } from './$types';
	import Alert from '../../components/Alert.svelte';
	import Link from '../../components/Link.svelte';
	import Seo from '../../components/Seo.svelte';

	let { data }: { data: PageData } = $props();

	const boardQuery = getRoadmapBoard();
	const boardData = $derived(boardQuery.current ?? data);

	const heroSrc = '/images/valley.webp';
	const heroSrcset = buildResponsiveSrcset(heroSrc);

	type MilestoneState = 'implemented' | 'in-progress' | 'planned';
	const phases: {
		name: string;
		state: MilestoneState;
		badge: string;
		points: string[];
		issue?: number;
	}[] = [
		{
			name: 'World & Asset Pipeline',
			state: 'implemented',
			badge: 'IMPLEMENTED',
			points: [
				'Asset conversion for BSA, NIF, DDS & plugins',
				'Exterior terrain & cell streaming',
				'First-person movement & launcher'
			],
			issue: 162
		},
		{
			name: 'Core Engine, Modding & Runtime',
			state: 'in-progress',
			badge: 'IN PROGRESS',
			points: [
				'Interior cells & batched indirect rendering',
				'Mod Organizer 2 profiles & asset repair',
				'UI framework & sandboxed Luau scripting foundations'
			]
		},
		{
			name: 'Scripting, Menus & Launcher',
			state: 'planned',
			badge: 'PLANNED',
			points: [
				'Sandboxed Luau scripts with live reloading',
				'Skyrim menus rebuilt as native Bevy UI',
				'Editor type definitions & setup wizard'
			]
		},
		{
			name: 'Gameplay, Physics & Persistence',
			state: 'planned',
			badge: 'PLANNED',
			points: [
				'NPCs, animation blending & pathfinding',
				'Combat, dialogue & inventory loops',
				'Quests, Rapier physics & save-state snapshots'
			]
		},
		{
			name: 'Ray Tracing, Platforms & Co-op',
			state: 'planned',
			badge: 'PLANNED',
			points: [
				'Ray-traced global illumination & frame generation',
				'Linux, macOS, WebAssembly & Android ARM64',
				'OpenXR VR & native co-op multiplayer'
			]
		}
	];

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
		const ordered = boardData.columns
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

	const escapeHtml = (t: string) => t.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
	const wrapIdent = (t: string) =>
		escapeHtml(t).replace(/[A-Za-z0-9_]{12,}/g, (w) =>
			w.replace(/(?<=[a-z0-9]{3})(?=[A-Z][a-z])|(?<=_)(?=[A-Za-z0-9])/g, '<wbr>')
		);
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
	title="Roadmap"
	description="The five development phases of Mudcrab and the live task board from the project's GitHub repository."
	path="/roadmap"
/>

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
					height="893"
					fetchpriority="high"
					decoding="async"
					class="masthead-art h-full w-full object-cover object-[center_35%]"
				/>
			</picture>
			<div class="masthead-veil absolute inset-0"></div>
		</div>

		<div class="page-container">
			<h1 class="page-title">Roadmap</h1>
			<div class="page-rule mt-3.5" aria-hidden="true"></div>
			<p class="page-lead mt-3.5">
				Where the engine stands today and the milestones ahead toward a playable world.
			</p>
		</div>
	</header>

	<div class="page-container pb-16">
		<!-- Legend row -->
		<ul class="m-0 mt-2 flex flex-wrap items-center gap-x-6 gap-y-2 list-none p-0 text-sm text-[#a6b0ba]">
			<li class="inline-flex items-center gap-2.5">
				<span class="node node-implemented is-inline" aria-hidden="true"></span>
				<span>Implemented</span>
			</li>
			<li class="inline-flex items-center gap-2.5">
				<span class="node node-progress is-inline" aria-hidden="true"></span>
				<span>In progress</span>
			</li>
			<li class="inline-flex items-center gap-2.5">
				<span class="node node-planned is-inline" aria-hidden="true"></span>
				<span>Planned</span>
			</li>
		</ul>

		<!-- Vertical timeline rail of milestone cards -->
		<section id="phases" aria-label="Development phases" class="mt-8">
			<ol class="timeline m-0 list-none space-y-5 p-0">
				{#each phases as phase, i (phase.name)}
					{@const active = phase.state === 'in-progress'}
					<li class="timeline-item relative flex items-start gap-6 sm:gap-8">
						<span class="timeline-node-col flex shrink-0 justify-center pt-5" aria-hidden="true">
							<span
								class={[
									'node',
									phase.state === 'implemented' && 'node-implemented',
									phase.state === 'in-progress' && 'node-progress',
									phase.state === 'planned' && 'node-planned'
								]}
							></span>
						</span>

						<article class={['milestone-card relative flex-1 min-w-0', { 'is-active': active }]}>
							{#if active}
								<span class="active-frame" aria-hidden="true">
									<span class="corner tl"></span>
									<span class="corner tr"></span>
									<span class="corner bl"></span>
									<span class="corner br"></span>
								</span>
							{/if}

							<div class="relative z-10 flex flex-wrap items-start justify-between gap-3">
								<h2 class="milestone-title">{phase.name}</h2>
								<span
									class={[
										'status-pill',
										phase.state === 'implemented' && 'pill-implemented',
										phase.state === 'in-progress' && 'pill-progress',
										phase.state === 'planned' && 'pill-planned'
									]}
								>
									{phase.badge}
								</span>
							</div>

							<ul class="milestone-list relative z-10 m-0 mt-3 list-none space-y-1.5 p-0">
								{#each phase.points as pt (pt)}
									<li class="flex items-start gap-2.5 text-[0.92rem] text-[#9faab5]">
										<span class="mt-[0.58rem] h-1 w-1 shrink-0 rounded-full bg-[#8c98a4]" aria-hidden="true"></span>
										<span>{pt}</span>
									</li>
								{/each}
							</ul>

							<div class="relative z-10 mt-4 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-[#8d98a3]">
								<a
									href={ROADMAP_PHASE_URLS[i]}
									target="_blank"
									rel="noopener noreferrer"
									class="doc-link"
								>
									Phase {i + 1} details &rarr;
								</a>
								{#if phase.issue}
									<a
										href={`${GITHUB_URL}/issues/${phase.issue}`}
										target="_blank"
										rel="noopener noreferrer"
										class="doc-link"
									>
										Issue #{phase.issue}
									</a>
								{/if}
							</div>
						</article>
					</li>
				{/each}
			</ol>

			<div class="mt-6 pl-0 sm:pl-14 text-sm">
				<Link href={ROADMAP_DOCS_URL} external>All roadmap documents</Link>
			</div>
		</section>

		<!-- Live GitHub Board -->
		<section id="board" aria-labelledby="board-heading" class="mt-16 scroll-mt-24">
			<div class="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
				<h2 id="board-heading" class="section-heading">Current work</h2>
				<div class="flex flex-wrap items-center gap-4 text-sm">
					<button
						type="button"
						class="cursor-pointer border border-white/20 bg-transparent px-2.5 py-1 text-xs text-[#cfd7df] transition-colors hover:border-white/45 hover:text-white disabled:opacity-50"
						disabled={boardQuery.loading}
						onclick={() => boardQuery.refresh()}
					>
						{boardQuery.loading ? 'Refreshing...' : 'Refresh board'}
					</button>
					<Link href={boardData.projectUrl} external>Full board</Link>
				</div>
			</div>
			<p class="mt-2 max-w-[60ch] text-sm text-[#9aa5b0]">
				Individual jobs behind the phases above, live from the project's GitHub board.
			</p>

			{#if boardData.error}
				<div class="mt-5">
					<Alert tone="warning" title="Board unavailable">
						{boardData.error}
						<Link href={boardData.projectUrl} external>View the board on GitHub</Link>.
					</Alert>
				</div>
			{:else}
				<div class="board-card mt-5">
					<div class="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
						<div class="relative min-w-0 flex-1">
							<label for="roadmap-search" class="sr-only">Search the loaded tasks</label>
							<Search
								size={16}
								class="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-[#7f8a96]"
								aria-hidden="true"
							/>
							<input
								id="roadmap-search"
								type="search"
								placeholder="e.g. terrain or 162"
								bind:value={searchQuery}
								class="nordic-input w-full"
							/>
						</div>
						<label class="inline-flex shrink-0 cursor-pointer items-center gap-2.5 text-sm text-[#a6b0ba]">
							<input
								type="checkbox"
								bind:checked={upkeep}
								class="h-4 w-4 accent-[#cbd5df]"
							/>
							<span>Show chores</span>
						</label>
					</div>

					<div class="mt-4 flex flex-wrap gap-2" role="tablist" aria-label="Task status">
						{#each buckets as bucket (bucket.id)}
							<button
								type="button"
								id="roadmap-tab-{bucket.id}"
								role="tab"
								aria-selected={activeColumn === bucket.id}
								tabindex={activeColumn === bucket.id ? 0 : -1}
								onclick={() => (activeColumn = bucket.id)}
								onkeydown={(e) =>
									tabKeydown(
										e,
										buckets.map((b) => b.id),
										bucket.id,
										(id) => (activeColumn = id),
										(id) => `roadmap-tab-${id}`
									)}
								class={['nordic-tab', { 'is-active': activeColumn === bucket.id }]}
							>
								{bucket.label} {bucket.count}
							</button>
						{/each}
					</div>

					{#if shown}
						<div class="mt-4 space-y-4" role="tabpanel">
							<p role="status" class="m-0 border-t border-white/10 pt-3 text-sm text-[#b0bac4]">
								{#if query !== ''}
									{shown.matches.length}
									{plural(shown.matches.length, 'task matches', 'tasks match')} “{searchQuery.trim()}”.
								{:else}
									Showing {shown.visible} of {total} tasks{shown.choresHidden ? ' (chores hidden)' : ''}.
								{/if}
							</p>

							<ul class="m-0 list-none divide-y divide-white/8 border-y border-white/10 p-0 empty:hidden">
								{#each shown.matches.slice(0, shown.visible) as card (card.id)}
									<li>
										<a
											href={card.url}
											target="_blank"
											rel="noopener noreferrer"
											class="group flex min-h-13 items-center justify-between gap-4 px-3 py-3 text-[#e6ebf0] no-underline transition-colors hover:bg-white/[0.03]"
										>
											<span class="min-w-0 flex-1">
												<span class="block text-[0.95rem] font-medium leading-snug text-[#e6ebf0] group-hover:text-white">
													{@html wrapIdent(
														(plainTasks[card.number] ?? card.title).replace(/\s*\(?#\d+\)?/g, '')
													)}
												</span>
												<span class="mt-0.5 flex items-center gap-2 text-xs text-[#8d98a3]">
													<span>#{card.number}</span>
													{#if card.kind || card.type === 'PullRequest'}
														<span>· {card.kind ? kindLabel[card.kind] : 'Pull request'}</span>
													{/if}
												</span>
											</span>
											<ChevronRight
												size={18}
												class="shrink-0 text-[#7e8a96] transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-white"
												aria-hidden="true"
											/>
										</a>
									</li>
								{:else}
									{#if query !== '' || shown.id !== 'todo'}
										<li class="px-3 py-4 text-sm text-[#9aa5b0]">
											No task here matches. Try another word or status.
										</li>
									{/if}
								{/each}
							</ul>

							<div class="mt-4 flex flex-wrap items-center gap-6">
								{#if shown.visible < shown.matches.length}
									{@const remaining = shown.matches.length - shown.visible}
									<button
										type="button"
										class="nordic-btn-secondary"
										onclick={() => (extra[shown.id] = (extra[shown.id] ?? 0) + 15)}
									>
										{remaining >= 15 ? 'Show 15 more' : `Show the last ${remaining}`}
									</button>
								{:else if shown.matches.length > PAGE && query === ''}
									<button
										type="button"
										class="nordic-btn-ghost"
										onclick={() => (extra[shown.id] = 0)}
									>
										Show fewer
									</button>
								{/if}
								<Link href={boardData.projectUrl} external>See all {total} on GitHub</Link>
							</div>
						</div>
					{/if}
				</div>
			{/if}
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
		filter: saturate(0.24) brightness(0.58) contrast(1.18);
	}
	.masthead-veil {
		background:
			linear-gradient(180deg, rgb(7 10 13 / 0.42) 0%, rgb(7 10 13 / 0.6) 65%, #070a0d 100%),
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

	/* Diamond status nodes */
	.node {
		position: relative;
		z-index: 1;
		display: inline-block;
		width: 0.75rem;
		height: 0.75rem;
		transform: rotate(45deg);
		flex: 0 0 auto;
	}
	.node-implemented {
		background: #a4b0bc;
		border: 1px solid #c2ccd6;
	}
	.node-progress {
		width: 0.95rem;
		height: 0.95rem;
		background: #070a0d;
		border: 1.5px solid #e6edf2;
		box-shadow: 0 0 0 3px #070a0d, 0 0 0 4px rgb(225 232 238 / 0.4);
	}
	.node-progress::after {
		content: '';
		position: absolute;
		inset: 2.5px;
		background: #e6edf2;
	}
	.node-planned {
		background: #070a0d;
		border: 1px solid #596673;
	}
	.node.is-inline {
		width: 0.65rem;
		height: 0.65rem;
	}
	.node-progress.is-inline {
		width: 0.75rem;
		height: 0.75rem;
		box-shadow: none;
	}
	.node-progress.is-inline::after {
		inset: 2px;
	}

	/* Vertical timeline rail */
	.timeline {
		position: relative;
	}
	.timeline::before {
		content: '';
		position: absolute;
		left: 0.7rem;
		top: 1.8rem;
		bottom: 2rem;
		width: 1px;
		background: linear-gradient(
			180deg,
			rgb(200 210 220 / 0.35) 0%,
			rgb(200 210 220 / 0.25) 75%,
			rgb(200 210 220 / 0.08) 100%
		);
	}
	.timeline-node-col {
		width: 1.45rem;
	}

	/* Milestone cards */
	.milestone-card {
		background: #0e1318;
		border: 1px solid #28333e;
		padding: 1.25rem 1.5rem;
	}
	.milestone-card.is-active {
		background: #10161d;
		border-color: rgb(208 218 228 / 0.62);
	}
	.active-frame {
		pointer-events: none;
		position: absolute;
		inset: 4px;
		border: 1px solid rgb(208 218 228 / 0.3);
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
	.milestone-title {
		margin: 0;
		font-family: Georgia, 'Liberation Serif', 'DejaVu Serif', 'Times New Roman', serif;
		font-size: clamp(1.2rem, 1.8vw, 1.38rem);
		font-weight: 400;
		line-height: 1.25;
		letter-spacing: -0.005em;
		text-transform: none;
		color: #edf1f5;
	}

	/* Status badges */
	.status-pill {
		display: inline-flex;
		align-items: center;
		padding: 0.25rem 0.65rem;
		font-family: var(--font-body);
		font-size: 0.72rem;
		font-weight: 600;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		white-space: nowrap;
	}
	.pill-implemented {
		background: #1a232d;
		border: 1px solid #3c4a58;
		color: #b7c2cd;
	}
	.pill-progress {
		background: #121921;
		border: 1px solid #c6d0da;
		color: #f0f4f8;
	}
	.pill-planned {
		background: #121820;
		border: 1px solid #2c3742;
		color: #87939f;
	}

	.doc-link {
		color: #9ba6b1;
		text-decoration: none;
		transition: color 150ms ease;
	}
	.doc-link:hover {
		color: #f2f5f8;
	}

	/* Board card */
	.section-heading {
		margin: 0;
		font-family: Georgia, 'Liberation Serif', 'DejaVu Serif', 'Times New Roman', serif;
		font-size: clamp(1.5rem, 2.4vw, 1.85rem);
		font-weight: 400;
		line-height: 1.2;
		letter-spacing: -0.01em;
		text-transform: none;
		color: #eff3f7;
	}
	.board-card {
		background: #0e1318;
		border: 1px solid #28333e;
		padding: 1.35rem;
	}
	.nordic-input {
		min-height: 2.6rem;
		padding: 0.5rem 0.9rem 0.5rem 2.4rem;
		background: #0b1015;
		border: 1px solid #2b3641;
		color: #e6ebf0;
		font-size: 0.9rem;
		outline: none;
		transition: border-color 150ms ease;
	}
	.nordic-input::placeholder {
		color: #6f7a86;
	}
	.nordic-input:focus-visible {
		border-color: #91bdd3;
		outline: 2px solid #91bdd3;
		outline-offset: 2px;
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
	.nordic-btn-secondary {
		padding: 0.45rem 1.15rem;
		border: 1px solid #485664;
		background: transparent;
		color: #dce3ea;
		font-size: 0.875rem;
		cursor: pointer;
		transition: border-color 150ms ease, color 150ms ease;
	}
	.nordic-btn-secondary:hover {
		border-color: #cbd5df;
		color: #ffffff;
	}
	.nordic-btn-ghost {
		padding: 0.45rem 0.75rem;
		border: 0;
		background: transparent;
		color: #9aa5b0;
		font-size: 0.875rem;
		cursor: pointer;
	}
	.nordic-btn-ghost:hover {
		color: #ffffff;
	}
</style>
