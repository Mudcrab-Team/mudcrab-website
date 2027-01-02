<script lang="ts">
	import Check from '@lucide/svelte/icons/check';
	import Copy from '@lucide/svelte/icons/copy';
	import ExternalLink from '@lucide/svelte/icons/external-link';
	import Search from '@lucide/svelte/icons/search';
	import {
		MODEL_FAMILIES,
		decompSnapshot,
		formatAxisBytes,
		formatAxisCount,
		formatFullDate,
		formatMB,
		formatPct,
		formatShortDate,
		formatTokens
	} from '#lib/decomp.ts';
	import { buildResponsiveSrcset } from '#lib/images.ts';
	import { getDecompArea, getDecompSnapshot } from './decomp.remote.ts';
	import type { PageData } from './$types';
	import Seo from '../../components/Seo.svelte';

	let { data }: { data: PageData } = $props();

	const heroSrc = '/images/showcase-04.webp';
	const heroSrcset = buildResponsiveSrcset(heroSrc);

	const decompQuery = getDecompSnapshot();
	const snapshot = $derived(decompQuery.current ?? data);
	const summary = $derived(snapshot.summary);
	const denominator = $derived(snapshot.denominator);
	const segments = $derived(snapshot.segments);
	const areas = $derived(snapshot.areas);
	const daily = $derived(snapshot.daily);
	const leaderboard = $derived(snapshot.leaderboard);
	const series = $derived(daily.series);

	let sortBy = $state<'bytes' | 'functions'>('bytes');
	let leaderSearch = $state('');
	let copiedPrompt = $state(false);
	let activeDay = $state(Math.max(0, decompSnapshot.daily.series.length - 1));

	const selectedPoint = $derived(series[activeDay] ?? series[series.length - 1]);
	const hasFamilyData = $derived(
		series.some((pt) => pt.families && Object.keys(pt.families).length > 0)
	);
	const familyTotals = $derived.by(() => {
		const totals: Record<string, number> = {};
		for (const pt of series) {
			if (!pt.families) continue;
			for (const [k, v] of Object.entries(pt.families)) {
				totals[k] = (totals[k] ?? 0) + v;
			}
		}
		return totals;
	});
	const hasRecentWindow = $derived(
		leaderboard.top.some((r) => typeof r.recent7d === 'number' || typeof r.recent24h === 'number')
	);

	const agentPrompt = $derived(
		snapshot.agentPrompt ?? 'Read https://mudcrab-team.github.io/skyrim_decomp/agents.md and go.'
	);

	async function copyPrompt() {
		try {
			await navigator.clipboard.writeText(agentPrompt);
			copiedPrompt = true;
			setTimeout(() => (copiedPrompt = false), 2000);
		} catch {
			copiedPrompt = false;
		}
	}

	const sortedContributors = $derived.by(() => {
		const q = leaderSearch.trim().toLowerCase();
		const filtered = q
			? leaderboard.top.filter((r) => r.handle.toLowerCase().includes(q))
			: [...leaderboard.top];
		filtered.sort((a, b) => (sortBy === 'bytes' ? b.bytes - a.bytes : b.functions - a.functions));
		return filtered;
	});

	const workItems = $derived(snapshot.workItems ?? []);
	const milestones = $derived(snapshot.milestones ?? []);
	const costs = $derived(snapshot.costs ?? null);
	const workCounts = $derived.by(() => {
		const counts = { active: 0, blocked: 0, planned: 0, done: 0 };
		for (const item of workItems) {
			if (item.status === 'active') counts.active += 1;
			else if (item.status === 'blocked') counts.blocked += 1;
			else if (item.status === 'done') counts.done += 1;
			else counts.planned += 1;
		}
		return counts;
	});

	const pipelineRows = $derived([
		{
			label: 'Accepted byte matches',
			value: summary.matchedFunctions,
			note: formatPct(summary.matchedFunctions, denominator.functions)
		},
		{
			label: 'Accepted, names checked',
			value: summary.namedFunctions,
			note: formatPct(summary.namedFunctions, denominator.functions)
		},
		{
			label: 'Mapped, no match yet',
			value: summary.mappedFunctions,
			note: formatPct(summary.mappedFunctions, denominator.functions)
		},
		{
			label: 'Neither yet',
			value: summary.neitherFunctions,
			note: formatPct(summary.neitherFunctions, denominator.functions)
		}
	]);

	// Chart geometry (matches viewBox 0 0 100 40 with non-scaling strokes)
	const maxBytes = $derived(Math.max(...series.map((p) => p.bytes), 1));
	const maxFuncs = $derived(Math.max(...series.map((p) => p.functions), 1));
	const maxNewBytes = $derived(Math.max(...series.map((p) => p.newBytes), 1));

	function lineCoords(values: number[], top: number) {
		const step = values.length > 1 ? 100 / (values.length - 1) : 100;
		return values.map((v, i) => ({
			x: values.length > 1 ? i * step : 100,
			y: 40 - (38 * v) / top
		}));
	}

	function pathD(pts: { x: number; y: number }[]) {
		if (pts.length === 0) return '';
		return pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(2)} ${p.y.toFixed(2)}`).join('');
	}

	const bytesPts = $derived(
		lineCoords(
			series.map((p) => p.bytes),
			maxBytes
		)
	);
	const funcsPts = $derived(
		lineCoords(
			series.map((p) => p.functions),
			maxFuncs
		)
	);

	const bytesLine = $derived(pathD(bytesPts));
	const bytesArea = $derived(
		bytesPts.length > 0
			? `M${bytesPts[0].x.toFixed(2)} 40${bytesPts
					.map((p) => `L${p.x.toFixed(2)} ${p.y.toFixed(2)}`)
					.join('')}L${bytesPts[bytesPts.length - 1].x.toFixed(2)} 40Z`
			: ''
	);

	const funcsLine = $derived(pathD(funcsPts));
	const funcsArea = $derived(
		funcsPts.length > 0
			? `M${funcsPts[0].x.toFixed(2)} 40${funcsPts
					.map((p) => `L${p.x.toFixed(2)} ${p.y.toFixed(2)}`)
					.join('')}L${funcsPts[funcsPts.length - 1].x.toFixed(2)} 40Z`
			: ''
	);

	const activeBytePt = $derived(bytesPts[activeDay] ?? bytesPts[bytesPts.length - 1]);
	const activeFuncPt = $derived(funcsPts[activeDay] ?? funcsPts[funcsPts.length - 1]);

	const xLabels = $derived.by(() => {
		if (series.length === 0) return [];
		const idxs = [
			0,
			Math.floor((series.length - 1) * 0.33),
			Math.floor((series.length - 1) * 0.66),
			series.length - 1
		];
		return [...new Set(idxs)].map((i) => ({
			label: formatShortDate(series[i].date),
			pct: series.length > 1 ? (i / (series.length - 1)) * 100 : 50
		}));
	});

	function barPct(part: number, whole: number): number {
		if (whole <= 0 || part <= 0) return 0;
		return Math.min(100, Math.max(0.6, (part / whole) * 100));
	}

	const summaryTiles = $derived([
		{
			label: 'Functions matched',
			value: summary.matchedFunctions.toLocaleString('en-US'),
			note: `of ${denominator.functions.toLocaleString('en-US')} (${formatPct(summary.matchedFunctions, denominator.functions)})`
		},
		{
			label: 'Bytes matched',
			value: formatMB(summary.matchedBytes),
			note: `of ${formatMB(denominator.bytes)} (${formatPct(summary.matchedBytes, denominator.bytes)})`
		},
		{
			label: 'Still to do',
			value: summary.remainingFunctions.toLocaleString('en-US'),
			note: `functions · ${formatMB(summary.remainingBytes)}`
		},
		{
			label: 'Names checked',
			value: summary.namedFunctions.toLocaleString('en-US'),
			note: `build ${snapshot.targetBuildId}`
		}
	]);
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
	title="Skyrim Decomp"
	description="Progress charts, engine area breakdown, and contributor leaderboard for Mudcrab-Team/skyrim_decomp."
	path="/decomp"
/>

<main id="main" tabindex="-1" data-theme="mudcrab" class="nordic-page min-h-[100svh] text-[#e6ebf0]">
	<!-- Full-bleed dark cold-graded masthead -->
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
			<h1 class="page-title">Skyrim Decomp</h1>
			<div class="page-rule mt-3.5" aria-hidden="true"></div>
			<p class="page-lead mt-3.5 max-w-[48rem]">
				Byte-matching C++ decompilation of Skyrim Special Edition (<code
					class="font-mono text-[0.9em] text-[#dce6ef]">{snapshot.targetBuildId}</code
				>) — the companion project informing Mudcrab&rsquo;s clean-room Rust engine.
			</p>
			<div class="mt-5 flex flex-wrap items-center gap-3 text-sm">
				<a href={snapshot.repoUrl} target="_blank" rel="noopener noreferrer" class="ext-pill">
					<span>skyrim_decomp on GitHub</span>
					<ExternalLink size={14} aria-hidden="true" />
				</a>
				<a
					href={snapshot.siteUrl}
					target="_blank"
					rel="noopener noreferrer"
					class="ext-pill ext-pill-ghost"
				>
					<span>Full report site</span>
					<ExternalLink size={14} aria-hidden="true" />
				</a>
				<span class="readout-pill">
					<span
						class="inline-block h-2 w-2 rounded-full {snapshot.source === 'd1'
							? 'bg-[#8cc0b4]'
							: 'bg-[#e09c38]'}"
						aria-hidden="true"
					></span>
					<span>{snapshot.source === 'd1' ? 'D1 live' : 'Snapshot'}</span>
				</span>
				<button
					type="button"
					class="cursor-pointer border border-white/20 bg-transparent px-3 py-1.5 text-xs text-[#cfd7df] transition-colors hover:border-white/45 hover:text-white disabled:opacity-50"
					disabled={decompQuery.loading}
					onclick={() => decompQuery.refresh()}
				>
					{decompQuery.loading ? 'Refreshing...' : 'Refresh stats'}
				</button>
				<span class="text-xs text-[#9aa5b0]">
					Updated: {formatFullDate(snapshot.updatedAt)} (UTC)
				</span>
			</div>
		</div>
	</header>

	<div class="page-container space-y-12 pb-20">
		<!-- Join / Contribute CTA -->
		<section aria-labelledby="join-heading" class="panel-card">
			<div class="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
				<div>
					<h2 id="join-heading" class="section-heading">Help match functions</h2>
					<p class="mt-1.5 text-sm text-[#b9c4cf]">
						Point your coding agent at the instructions below. Requires your own Steam copy of Skyrim
						Special Edition.
					</p>
				</div>
				<a
					href="{snapshot.siteUrl}join.html"
					target="_blank"
					rel="noopener noreferrer"
					class="ext-pill ext-pill-ghost shrink-0 self-start text-sm md:self-auto"
				>
					<span>Read full guide</span>
					<ExternalLink size={14} aria-hidden="true" />
				</a>
			</div>
			<div class="mt-4 flex flex-wrap items-center gap-2 border border-white/15 bg-[#080c12] p-2.5">
				<code class="min-w-0 flex-1 break-all font-mono text-xs text-[#dce6ef] sm:text-sm"
					>{agentPrompt}</code
				>
				<button
					type="button"
					class="inline-flex shrink-0 cursor-pointer items-center gap-1.5 border border-[#91bdd3]/45 bg-[#14202d] px-3 py-1.5 text-xs text-[#eaf2f8] hover:border-[#91bdd3]"
					onclick={copyPrompt}
				>
					{#if copiedPrompt}
						<Check size={14} aria-hidden="true" />
						<span>Copied</span>
					{:else}
						<Copy size={14} aria-hidden="true" />
						<span>Copy</span>
					{/if}
				</button>
			</div>
		</section>

		<!-- Summary KPIs & Dual Progress Bars -->
		<section aria-labelledby="summary-heading" class="panel-card">
			<span class="corners" aria-hidden="true">
				<span class="c tl"></span>
				<span class="c tr"></span>
				<span class="c bl"></span>
				<span class="c br"></span>
			</span>

			<div class="flex flex-wrap items-baseline justify-between gap-2">
				<h2 id="summary-heading" class="section-heading">Reconstruction progress</h2>
				<span class="text-xs text-[#9aa5b0]">
					Excludes EH funclets and thunks ({denominator.functions.toLocaleString('en-US')} measured functions)
				</span>
			</div>

			<div class="kpi-grid mt-6">
				{#each summaryTiles as tile (tile.label)}
					<div class="kpi-cell">
						<p class="kpi-label">{tile.label}</p>
						<strong class="kpi-value">{tile.value}</strong>
						<small class="kpi-note">{tile.note}</small>
					</div>
				{/each}
			</div>

			<div class="mt-7 space-y-4">
				<div class="meter-row">
					<div class="meter-meta">
						<span class="meter-label">Functions</span>
						<span class="meter-stat">
							{summary.matchedFunctions.toLocaleString('en-US')} / {denominator.functions.toLocaleString(
								'en-US'
							)} &middot; <b>{formatPct(summary.matchedFunctions, denominator.functions)}</b>
						</span>
					</div>
					<div
						class="steel-bar"
						role="progressbar"
						aria-label="Functions matched"
						aria-valuenow={summary.matchedFunctions}
						aria-valuemin={0}
						aria-valuemax={denominator.functions}
					>
						<div
							class="steel-bar-fill"
							style="width: {barPct(summary.matchedFunctions, denominator.functions)}%"
						></div>
					</div>
				</div>

				<div class="meter-row">
					<div class="meter-meta">
						<span class="meter-label">Bytes</span>
						<span class="meter-stat">
							{formatMB(summary.matchedBytes)} / {formatMB(denominator.bytes)} &middot;
							<b>{formatPct(summary.matchedBytes, denominator.bytes)}</b>
						</span>
					</div>
					<div
						class="steel-bar"
						role="progressbar"
						aria-label="Bytes matched"
						aria-valuenow={summary.matchedBytes}
						aria-valuemin={0}
						aria-valuemax={denominator.bytes}
					>
						<div
							class="steel-bar-fill"
							style="width: {barPct(summary.matchedBytes, denominator.bytes)}%"
						></div>
					</div>
				</div>
			</div>
		</section>

		<!-- Daily Progress Charts -->
		<section aria-labelledby="daily-heading">
			<div class="flex flex-wrap items-baseline justify-between gap-2">
				<h2 id="daily-heading" class="section-heading">Daily progress</h2>
				{#if selectedPoint}
					<p class="readout-pill" aria-live="polite">
						<span>{formatFullDate(selectedPoint.date)}</span>
						<span class="sep">&middot;</span>
						<strong>{formatMB(selectedPoint.bytes)}</strong>
						<span class="sep">&middot;</span>
						<strong>{selectedPoint.functions.toLocaleString('en-US')}</strong> funcs
						<span class="sep">&middot;</span>
						<span class="delta">+{formatMB(selectedPoint.newBytes)}</span>
					</p>
				{/if}
			</div>
			<p class="mt-1.5 text-xs text-[#9aa5b0]">
				Hover or click any day on a chart, or use the slider below to inspect values.
			</p>

			<div class="mt-5 grid gap-5 lg:grid-cols-2">
				<!-- Bytes matched running total -->
				<figure class="panel-card chart-card">
					<figcaption class="chart-caption">
						<span>Bytes matched (running total)</span>
						<small>{formatMB(summary.matchedBytes)}</small>
					</figcaption>
					<div class="chart-field">
						<span class="y-label y-top">{formatAxisBytes(maxBytes)}</span>
						<span class="y-label y-mid">{formatAxisBytes(maxBytes / 2)}</span>
						<span class="y-label y-bot">0</span>
						<div class="chart-area" role="presentation">
							<svg viewBox="0 0 100 40" preserveAspectRatio="none" class="h-full w-full">
								<path
									d="M0 2H100M0 21H100M0 40H100"
									class="grid-line"
									vector-effect="non-scaling-stroke"
								/>
								<path d={bytesArea} class="area-fill" />
								<path d={bytesLine} class="line-stroke" vector-effect="non-scaling-stroke" />
							</svg>
							{#if activeBytePt}
								<span
									class="cursor-line"
									style="left: {activeBytePt.x}%"
									aria-hidden="true"
								></span>
								<span
									class="end-dot"
									style="left: {activeBytePt.x}%; top: {(activeBytePt.y / 40) * 100}%"
									aria-hidden="true"
								></span>
							{/if}
							<div class="hit-grid" role="presentation">
								{#each series as point, i (point.date)}
									<button
										type="button"
										tabindex="-1"
										class="hit-col"
										aria-label="{formatFullDate(point.date)}: {formatMB(point.bytes)}"
										onmouseenter={() => (activeDay = i)}
										onclick={() => (activeDay = i)}
									></button>
								{/each}
							</div>
						</div>
					</div>
					<div class="x-axis" aria-hidden="true">
						{#each xLabels as tick (tick.label)}
							<span style="left: {tick.pct}%">{tick.label}</span>
						{/each}
					</div>
				</figure>

				<!-- Functions matched running total -->
				<figure class="panel-card chart-card">
					<figcaption class="chart-caption">
						<span>Functions matched (running total)</span>
						<small>{summary.matchedFunctions.toLocaleString('en-US')}</small>
					</figcaption>
					<div class="chart-field">
						<span class="y-label y-top">{formatAxisCount(maxFuncs)}</span>
						<span class="y-label y-mid">{formatAxisCount(maxFuncs / 2)}</span>
						<span class="y-label y-bot">0</span>
						<div class="chart-area" role="presentation">
							<svg viewBox="0 0 100 40" preserveAspectRatio="none" class="h-full w-full">
								<path
									d="M0 2H100M0 21H100M0 40H100"
									class="grid-line"
									vector-effect="non-scaling-stroke"
								/>
								<path d={funcsArea} class="area-fill area-fill-alt" />
								<path
									d={funcsLine}
									class="line-stroke line-stroke-alt"
									vector-effect="non-scaling-stroke"
								/>
							</svg>
							{#if activeFuncPt}
								<span
									class="cursor-line"
									style="left: {activeFuncPt.x}%"
									aria-hidden="true"
								></span>
								<span
									class="end-dot"
									style="left: {activeFuncPt.x}%; top: {(activeFuncPt.y / 40) * 100}%"
									aria-hidden="true"
								></span>
							{/if}
							<div class="hit-grid" role="presentation">
								{#each series as point, i (point.date)}
									<button
										type="button"
										tabindex="-1"
										class="hit-col"
										aria-label="{formatFullDate(point.date)}: {point.functions} functions"
										onmouseenter={() => (activeDay = i)}
										onclick={() => (activeDay = i)}
									></button>
								{/each}
							</div>
						</div>
					</div>
					<div class="x-axis" aria-hidden="true">
						{#each xLabels as tick (tick.label)}
							<span style="left: {tick.pct}%">{tick.label}</span>
						{/each}
					</div>
				</figure>
			</div>

			<!-- New bytes per day bar chart (stacked by model family when attribution data is present) -->
			<figure class="panel-card chart-card mt-5">
				<figcaption class="chart-caption">
					<span>{hasFamilyData ? 'New bytes matched by model family' : 'New bytes matched per day'}</span>
					<small>peak {formatMB(maxNewBytes)}</small>
				</figcaption>
				{#if hasFamilyData}
					<ul class="m-0 mb-4 flex list-none flex-wrap justify-center gap-x-4 gap-y-1.5 p-0 text-xs text-[#b9c4cf]">
						{#each MODEL_FAMILIES as fam (fam.name)}
							<li class="inline-flex items-center gap-1.5">
								<span
									class="inline-block h-2.5 w-2.5 rotate-45"
									style="background-color: {fam.color}"
									aria-hidden="true"
								></span>
								<span>{fam.name}</span>
								<b class="font-mono text-[#eef2f6]">{formatMB(familyTotals[fam.name] ?? 0)}</b>
							</li>
						{/each}
					</ul>
				{/if}
				<div class="chart-field chart-field-bars">
					<span class="y-label y-top">{formatAxisBytes(maxNewBytes)}</span>
					<span class="y-label y-mid">{formatAxisBytes(maxNewBytes / 2)}</span>
					<span class="y-label y-bot">0</span>
					<div class="bars-area" role="presentation">
						{#each series as point, i (point.date)}
							{@const h = maxNewBytes > 0 ? (point.newBytes / maxNewBytes) * 100 : 0}
							<button
								type="button"
								tabindex="-1"
								class={['bar-slot', { 'is-active': i === activeDay }]}
								aria-label="{formatFullDate(point.date)}: +{formatMB(point.newBytes)}"
								onmouseenter={() => (activeDay = i)}
								onclick={() => (activeDay = i)}
							>
								{#if hasFamilyData && point.families && point.newBytes > 0}
									<span
										class="flex w-full flex-col-reverse"
										style="height: {Math.max(1.5, h)}%"
									>
										{#each MODEL_FAMILIES as fam (fam.name)}
											{@const famBytes = point.families[fam.name] ?? 0}
											{#if famBytes > 0}
												<span
													class="block w-full"
													style="height: {(famBytes / point.newBytes) * 100}%; background-color: {fam.color}"
												></span>
											{/if}
										{/each}
									</span>
								{:else}
									<span
										class="bar-col"
										style="height: {point.newBytes > 0 ? Math.max(1.5, h) : 0}%"
									></span>
								{/if}
							</button>
						{/each}
					</div>
				</div>
				<div class="x-axis" aria-hidden="true">
					{#each xLabels as tick (tick.label)}
						<span style="left: {tick.pct}%">{tick.label}</span>
					{/each}
				</div>
			</figure>
			{#if series.length > 1}
				<div class="scrubber-row mt-3">
					<label for="decomp-day-scrubber" class="text-xs text-[#9aa5b0]">Inspect day</label>
					<input
						id="decomp-day-scrubber"
						type="range"
						min={0}
						max={series.length - 1}
						bind:value={activeDay}
						aria-valuetext={selectedPoint
							? `${formatFullDate(selectedPoint.date)}: ${formatMB(selectedPoint.bytes)}, ${selectedPoint.functions} functions`
							: undefined}
						class="day-scrubber"
					/>
					<span class="font-mono text-xs text-[#9aa5b0]">
						{selectedPoint ? formatShortDate(selectedPoint.date) : ''}
					</span>
				</div>
			{/if}
			<p class="mt-2.5 text-xs text-[#8d98a3]">
				Daily history series derived from <code class="font-mono">docs/progress-trend.svg</code> in
				the upstream repository; the latest point is anchored to exact totals from
				<code class="font-mono">data/progress.json</code>.
			</p>
		</section>

		<!-- Breakdown: Segments, Status, and Engine Areas -->
		<div class="grid gap-6 lg:grid-cols-2">
			<section aria-labelledby="segments-heading" class="panel-card">
				<h2 id="segments-heading" class="section-heading">Measured code, by segment</h2>
				<p class="mt-1 text-xs text-[#9aa5b0]">Each bar shows accepted bytes out of total bytes.</p>
				<ul class="m-0 mt-5 list-none space-y-4 p-0">
					{#each segments as seg (seg.title)}
						<li class="meter-row">
							<div class="meter-meta">
								<span class="meter-label">{seg.title}</span>
								<span class="meter-stat">
									{formatMB(seg.acceptedBytes)} / {formatMB(seg.bytes)} &middot;
									<b>{formatPct(seg.acceptedBytes, seg.bytes)}</b>
								</span>
							</div>
							<div
								class="steel-bar"
								role="progressbar"
								aria-label="{seg.title} accepted bytes"
								aria-valuenow={seg.acceptedBytes}
								aria-valuemin={0}
								aria-valuemax={seg.bytes}
							>
								<div
									class="steel-bar-fill"
									style="width: {barPct(seg.acceptedBytes, seg.bytes)}%"
								></div>
							</div>
							<span class="mt-1 block text-xs text-[#8d98a3]">
								{seg.accepted.toLocaleString('en-US')} of {seg.functions.toLocaleString('en-US')} functions
								accepted
							</span>
						</li>
					{/each}
				</ul>
			</section>

			<section aria-labelledby="status-heading" class="panel-card">
				<h2 id="status-heading" class="section-heading">Pipeline status</h2>
				<p class="mt-1 text-xs text-[#9aa5b0]">
					Mutually exclusive stages of measured functions (naming is tracked separately).
				</p>
				<ul class="m-0 mt-5 list-none space-y-4 p-0">
					{#each pipelineRows as row (row.label)}
						<li class="meter-row">
							<div class="meter-meta">
								<span class="meter-label">{row.label}</span>
								<span class="meter-stat">
									{row.value.toLocaleString('en-US')} &middot; <b>{row.note}</b>
								</span>
							</div>
							<div
								class="steel-bar"
								role="progressbar"
								aria-label={row.label}
								aria-valuenow={row.value}
								aria-valuemin={0}
								aria-valuemax={denominator.functions}
							>
								<div
									class="steel-bar-fill"
									style="width: {barPct(row.value, denominator.functions)}%"
								></div>
							</div>
						</li>
					{/each}
				</ul>
			</section>
		</div>

		<!-- Engine Areas -->
		<section aria-labelledby="areas-heading" class="panel-card">
			<h2 id="areas-heading" class="section-heading">Progress by engine area</h2>
			<p class="mt-1 text-xs text-[#9aa5b0]">
				Accepted share of each subsystem measured on the pinned executable.
			</p>
			<ul class="m-0 mt-5 grid list-none gap-x-8 gap-y-4 p-0 md:grid-cols-2">
				{#each areas as area (area.label)}
					{@const detail = getDecompArea(area.label).current ?? area}
					<li class="meter-row">
						<div class="meter-meta">
							<span class="meter-label">{detail.label}</span>
							<span class="meter-stat">
								{detail.left.toLocaleString('en-US')} left &middot;
								<b>{formatPct(detail.accepted, detail.functions)}</b>
							</span>
						</div>
						<div
							class="steel-bar"
							role="progressbar"
							aria-label="{detail.label} accepted share"
							aria-valuenow={detail.accepted}
							aria-valuemin={0}
							aria-valuemax={detail.functions}
						>
							<div
								class="steel-bar-fill"
								style="width: {barPct(detail.accepted, detail.functions)}%"
							></div>
						</div>
						{#if area.topClasses && area.topClasses.length > 0}
							<details class="mt-2">
								<summary class="cursor-pointer text-xs text-[#91bdd3] hover:text-[#dbefff]">
									Top {area.topClasses.length} classes
								</summary>
								<ul class="m-0 mt-1.5 list-none space-y-1 border-l border-white/15 pl-3 text-xs text-[#b9c4cf]">
									{#each area.topClasses as cls (cls.name)}
										<li class="flex justify-between gap-2 font-mono">
											<span class="truncate">{cls.name}</span>
											<span class="shrink-0 text-[#8d98a3]">
												{cls.functions} fn &middot; {formatMB(cls.bytes)}
											</span>
										</li>
									{/each}
								</ul>
							</details>
						{/if}
					</li>
				{/each}
			</ul>
		</section>

		<!-- Compute & Token Costs -->
		{#if costs}
			<section aria-labelledby="costs-heading" class="panel-card">
				<div class="flex flex-wrap items-baseline justify-between gap-2">
					<h2 id="costs-heading" class="section-heading">Compute &amp; token ledger</h2>
					<span class="text-xs text-[#9aa5b0]">
						{costs.orchestratorIncluded ? 'Includes orchestrator + subagents' : 'Subagents only'}
						{#if costs.incompleteRuns > 0}
							&middot; {costs.incompleteRuns} in progress
						{/if}
					</span>
				</div>
				<div class="kpi-grid mt-5">
					<div class="kpi-cell">
						<p class="kpi-label">Input tokens (incl. cache)</p>
						<strong class="kpi-value">{formatTokens(costs.inputTokens)}</strong>
						<small class="kpi-note">{costs.inputTokens.toLocaleString('en-US')}</small>
					</div>
					<div class="kpi-cell">
						<p class="kpi-label">Output tokens</p>
						<strong class="kpi-value">{formatTokens(costs.outputTokens)}</strong>
						<small class="kpi-note">{costs.outputTokens.toLocaleString('en-US')}</small>
					</div>
					<div class="kpi-cell">
						<p class="kpi-label">Boat verifier compute</p>
						<strong class="kpi-value">{costs.boatHours.toFixed(2)} h</strong>
						<small class="kpi-note">partly estimated</small>
					</div>
					<div class="kpi-cell">
						<p class="kpi-label">Avg / accepted function</p>
						<strong class="kpi-value">{costs.avgInputPerFunc.toLocaleString('en-US')} in</strong>
						<small class="kpi-note">
							{costs.avgOutputPerFunc.toLocaleString('en-US')} out &middot; {costs.avgBoatSeconds}s
							Boat
						</small>
					</div>
				</div>
			</section>
		{/if}

		<!-- Contributor Leaderboard -->
		<section aria-labelledby="leaderboard-heading" class="panel-card">
			<div class="flex flex-wrap items-center justify-between gap-3">
				<div>
					<h2 id="leaderboard-heading" class="section-heading">Contributor leaderboard</h2>
					<p class="mt-1 text-xs text-[#9aa5b0]">
						Showing {sortedContributors.length} of {leaderboard.totalContributors} recorded contributors.
						Credit is a recorded claim, not proof of authorship.
					</p>
				</div>
				<div class="flex flex-wrap items-center gap-2">
					<div class="relative">
						<Search
							size={14}
							class="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-[#8d98a3]"
							aria-hidden="true"
						/>
						<input
							type="search"
							bind:value={leaderSearch}
							placeholder="e.g. @schmuck176"
							aria-label="Filter contributors"
							class="w-40 border border-white/20 bg-[#080c12] py-1.5 pr-2.5 pl-8 text-xs text-[#e6ebf0] placeholder:text-[#7c8894]"
						/>
					</div>
					<div class="sort-group" role="group" aria-label="Sort leaderboard">
						<button
							type="button"
							class={['sort-btn', { 'is-active': sortBy === 'bytes' }]}
							aria-pressed={sortBy === 'bytes'}
							onclick={() => (sortBy = 'bytes')}
						>
							Sort by bytes
						</button>
						<button
							type="button"
							class={['sort-btn', { 'is-active': sortBy === 'functions' }]}
							aria-pressed={sortBy === 'functions'}
							onclick={() => (sortBy = 'functions')}
						>
							Sort by functions
						</button>
					</div>
				</div>
			</div>

			<div class="mt-5 max-h-[30rem] overflow-auto" role="region" aria-label="Leaderboard table">
				<table class="leader-table">
					<thead>
						<tr>
							<th class="w-12 text-right">#</th>
							<th>Contributor</th>
							<th class="text-right">Functions</th>
							<th class="text-right">Bytes</th>
							{#if hasRecentWindow}
								<th class="text-right">7d</th>
							{/if}
							<th class="text-right">Tier</th>
						</tr>
					</thead>
					<tbody>
						{#each sortedContributors as row, idx (row.handle)}
							<tr>
								<td class="text-right font-mono text-[#8d98a3]">{idx + 1}</td>
								<td>
									<a
										href="https://github.com/{row.handle.replace(/^@/, '')}"
										target="_blank"
										rel="noopener noreferrer"
										class="leader-link"
									>
										{row.handle}
									</a>
								</td>
								<td class="text-right font-mono">{row.functions.toLocaleString('en-US')}</td>
								<td class="text-right font-mono">{row.bytes.toLocaleString('en-US')}</td>
								{#if hasRecentWindow}
									<td class="text-right font-mono text-[#91bdd3]">
										{row.recent7d ? `+${row.recent7d}` : '—'}
									</td>
								{/if}
								<td class="text-right">
									<span class="tier-pill">{row.tier}</span>
								</td>
							</tr>
						{:else}
							<tr>
								<td colspan={hasRecentWindow ? 6 : 5} class="py-6 text-center text-sm text-[#9aa5b0]">
									No contributors match &ldquo;{leaderSearch.trim()}&rdquo;.
									<button
										type="button"
										class="ml-2 cursor-pointer border-0 bg-transparent p-0 text-sm text-[#91bdd3] underline hover:text-white"
										onclick={() => (leaderSearch = '')}
									>
										Clear filter
									</button>
								</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
		</section>

		<!-- Project Phase, Work Queue & Milestone Timeline -->
		{#if workItems.length > 0 || milestones.length > 0}
			<div class="grid gap-6 lg:grid-cols-2">
				{#if workItems.length > 0}
					<section aria-labelledby="work-heading" class="panel-card">
						<div class="flex flex-wrap items-baseline justify-between gap-2">
							<h2 id="work-heading" class="section-heading">
								Work queue{snapshot.phase ? ` · ${snapshot.phase}` : ''}
							</h2>
							<span class="text-xs text-[#9aa5b0]">
								{workCounts.active} active &middot; {workCounts.blocked} blocked &middot; {workCounts.planned}
								planned &middot; {workCounts.done} done
							</span>
						</div>
						<ul class="m-0 mt-5 list-none space-y-3 p-0">
							{#each workItems as item (item.id || item.title)}
								<li class="border border-white/10 bg-[#0b1118] p-3">
									<div class="flex flex-wrap items-center justify-between gap-2">
										<span class="tier-pill">{item.status}</span>
										{#if item.owner}
											<span class="font-mono text-xs text-[#8d98a3]">@{item.owner}</span>
										{/if}
									</div>
									<h3 class="mt-2 text-sm font-medium text-[#eef2f6]">
										{#if item.issueUrl}
											<a
												href={item.issueUrl}
												target="_blank"
												rel="noopener noreferrer"
												class="leader-link"
											>
												{item.title}
											</a>
										{:else}
											{item.title}
										{/if}
									</h3>
									{#if item.acceptance}
										<p class="mt-1 text-xs text-[#9aa5b0]">{item.acceptance}</p>
									{/if}
								</li>
							{/each}
						</ul>
					</section>
				{/if}

				{#if milestones.length > 0}
					<section aria-labelledby="milestones-heading" class="panel-card">
						<h2 id="milestones-heading" class="section-heading">Milestone timeline</h2>
						<ol class="m-0 mt-5 list-none space-y-4 border-l border-[#91bdd3]/30 pl-4">
							{#each milestones as ev (ev.date + ev.title)}
								<li>
									<time datetime={ev.date} class="font-mono text-xs text-[#91bdd3]">
										{formatFullDate(ev.date)}
									</time>
									<h3 class="mt-0.5 text-sm font-medium text-[#eef2f6]">{ev.title}</h3>
									<p class="mt-1 text-xs text-[#9aa5b0]">{ev.detail}</p>
								</li>
							{/each}
						</ol>
					</section>
				{/if}
			</div>
		{/if}

		<!-- How it works + Legal boundary -->
		<section aria-labelledby="how-heading" class="grid gap-5 md:grid-cols-3">
			<article class="panel-card">
				<h2 id="how-heading" class="card-step-title">1. Double-host compile</h2>
				<p class="mt-2 text-sm text-[#b9c4cf]">
					Each reconstructed C++ function is compiled on two separate machines: one compares bytes
					against your original executable, the other against published hashes.
				</p>
			</article>
			<article class="panel-card">
				<h3 class="card-step-title">2. Review &amp; provenance</h3>
				<p class="mt-2 text-sm text-[#b9c4cf]">
					An AI reviewer verifies the source is plausible and declares any reused code. Functions
					cannot pass by looking right — they must match byte-for-byte.
				</p>
			</article>
			<article class="panel-card">
				<h3 class="card-step-title">3. Clean-room boundary</h3>
				<p class="mt-2 text-sm text-[#b9c4cf]">
					No game files, assets, disassembly, or proprietary SDKs are shipped or committed. Rebuilds
					remain independent fan research unaffiliated with Bethesda.
				</p>
			</article>
		</section>
	</div>
</main>

<style>
	.nordic-page { background: #0a0f14; color: #e6ebf0; }
	.masthead-art { filter: saturate(0.55) brightness(0.42) contrast(1.08); }
	.masthead-veil { background: linear-gradient(180deg, rgb(8 12 18 / 0.65), rgb(10 15 20 / 0.35) 55%, #0a0f14), linear-gradient(90deg, rgb(8 12 18 / 0.72), transparent 65%); }
	.page-container { width: min(100% - 2rem, 74rem); margin-inline: auto; }
	.page-title { font: 500 clamp(2.1rem, 4.8vw, 3.25rem) / 1.05 var(--font-display); letter-spacing: 0.08em; text-transform: uppercase; color: #f4f6f8; margin: 0; }
	.page-rule { height: 1px; max-width: 14rem; background: linear-gradient(90deg, rgb(211 140 38 / 0.8), rgb(145 189 211 / 0.4), transparent); }
	.page-lead { font-size: clamp(1rem, 1.8vw, 1.15rem); line-height: 1.55; color: #c2ccd6; margin: 0; }
	.ext-pill { display: inline-flex; align-items: center; gap: 0.45rem; padding: 0.45rem 0.9rem; border: 1px solid rgb(145 189 211 / 0.45); background: rgb(20 30 42 / 0.8); color: #eaf2f8; text-decoration: none; border-radius: 3px; }
	.ext-pill-ghost { border-color: rgb(255 255 255 / 0.22); background: transparent; color: #cfd7df; }
	.panel-card { position: relative; border: 1px solid rgb(180 198 214 / 0.2); background: linear-gradient(180deg, rgb(16 23 32 / 0.92), rgb(11 16 22 / 0.94)); padding: 1.5rem; border-radius: 3px; }
	.corners { pointer-events: none; position: absolute; inset: -1px; }
	.c { position: absolute; width: 10px; height: 10px; border: 0 solid rgb(211 140 38 / 0.65); }
	.tl { top: 0; left: 0; border-width: 1.5px 0 0 1.5px; }
	.tr { top: 0; right: 0; border-width: 1.5px 1.5px 0 0; }
	.bl { bottom: 0; left: 0; border-width: 0 0 1.5px 1.5px; }
	.br { bottom: 0; right: 0; border-width: 0 1.5px 1.5px 0; }
	.section-heading, .card-step-title { font: 500 1.05rem var(--font-display); letter-spacing: 0.09em; text-transform: uppercase; color: #eef2f6; margin: 0; }
	.kpi-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(11rem, 1fr)); gap: 1px; background: rgb(180 198 214 / 0.18); border: 1px solid rgb(180 198 214 / 0.18); }
	.kpi-cell { background: rgb(10 15 21 / 0.95); padding: 1.05rem 0.9rem; text-align: center; }
	.kpi-label { font-size: 0.72rem; letter-spacing: 0.12em; text-transform: uppercase; color: #9aa5b0; margin: 0; }
	.kpi-value { display: block; margin-top: 0.35rem; font: 600 clamp(1.45rem, 2.4vw, 1.95rem) var(--font-display); font-variant-numeric: tabular-nums; color: #f4f6f8; }
	.kpi-note { display: block; margin-top: 0.2rem; font-size: 0.78rem; color: #8d98a3; font-variant-numeric: tabular-nums; }
	.meter-meta { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 0.5rem; align-items: baseline; margin-bottom: 0.4rem; }
	.meter-label { font-size: 0.94rem; color: #e6ebf0; }
	.meter-stat { font-size: 0.82rem; color: #9aa5b0; font-variant-numeric: tabular-nums; }
	.meter-stat b { color: #e6ebf0; font-weight: 600; }
	.steel-bar { height: 12px; background: #141720; border: 1px solid rgb(180 190 202 / 0.45); box-shadow: inset 0 1px 3px rgb(0 0 0 / 0.65); padding: 1.5px; }
	.steel-bar-fill { height: 100%; background: linear-gradient(180deg, rgb(255 255 255 / 0.34), transparent 50%), linear-gradient(90deg, #91bdd3, #69b4cf 24%, #667eb1 62%, #4c4e84); }
	.readout-pill { display: inline-flex; flex-wrap: wrap; align-items: center; gap: 0.35rem; margin: 0; padding: 0.25rem 0.7rem; border: 1px solid rgb(145 189 211 / 0.3); background: rgb(14 22 31 / 0.9); font-size: 0.82rem; color: #c8d2dc; font-variant-numeric: tabular-nums; }
	.sep { color: #5c6a78; }
	.delta { color: #8cc0b4; }
	.chart-card { margin: 0; padding: 1.25rem; }
	.chart-caption { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: baseline; gap: 0.5rem; font: 400 0.85rem var(--font-display); letter-spacing: 0.08em; text-transform: uppercase; color: #e6ebf0; margin-bottom: 0.9rem; }
	.chart-caption small { font: 400 0.78rem var(--font-mono); letter-spacing: 0; text-transform: none; color: #91bdd3; }
	.chart-field { position: relative; height: 170px; padding-left: 3.9rem; }
	.chart-field-bars { height: 150px; }
	.y-label { position: absolute; left: 0; width: 3.4rem; text-align: right; font-size: 0.72rem; color: #8d98a3; font-variant-numeric: tabular-nums; }
	.y-top { top: 0; }
	.y-mid { top: 50%; transform: translateY(-50%); }
	.y-bot { bottom: -2px; }
	.chart-area, .bars-area { position: relative; height: 100%; border-left: 1px solid rgb(180 198 214 / 0.25); }
	.grid-line { fill: none; stroke: rgb(180 198 214 / 0.16); stroke-width: 1; }
	.area-fill { fill: rgb(145 189 211 / 0.16); }
	.area-fill-alt { fill: rgb(105 180 207 / 0.15); }
	.line-stroke { fill: none; stroke: #dbefff; stroke-width: 2; stroke-linejoin: round; }
	.line-stroke-alt { stroke: #91bdd3; }
	.cursor-line { position: absolute; top: 0; bottom: 0; width: 1px; background: rgb(211 140 38 / 0.55); pointer-events: none; }
	.end-dot { position: absolute; width: 9px; height: 9px; background: #fff; border: 1.5px solid #0e1318; transform: translate(-50%, -50%) rotate(45deg); pointer-events: none; }
	.hit-grid { position: absolute; inset: 0; display: flex; }
	.hit-col, .bar-slot { flex: 1 1 0; min-width: 0; background: transparent; border: 0; padding: 0; cursor: pointer; }
	.bars-area { display: flex; align-items: flex-end; gap: 2px; border-bottom: 1px solid rgb(180 198 214 / 0.25); padding-left: 2px; }
	.bar-slot { height: 100%; display: flex; align-items: flex-end; }
	.bar-slot.is-active { background: rgb(255 255 255 / 0.08); }
	.bar-col { display: block; width: 100%; background: linear-gradient(180deg, #b8dcf0, #5c8db8); border-radius: 1px 1px 0 0; }
	.bar-slot.is-active .bar-col { background: linear-gradient(180deg, #f3c46b, #d38c26); }
	.x-axis { position: relative; height: 1.25rem; margin: 0.45rem 0 0 3.9rem; }
	.x-axis span { position: absolute; transform: translateX(-50%); font-size: 0.72rem; color: #8d98a3; white-space: nowrap; }
	.x-axis span:first-child { transform: translateX(0); }
	.x-axis span:last-child { transform: translateX(-100%); }
	.scrubber-row { display: flex; align-items: center; gap: 0.75rem; }
	.day-scrubber { flex: 1 1 auto; accent-color: #91bdd3; cursor: pointer; }
	.sort-group { display: inline-flex; border: 1px solid rgb(180 198 214 / 0.28); border-radius: 3px; overflow: hidden; }
	.sort-btn { background: transparent; border: 0; padding: 0.38rem 0.75rem; font-size: 0.78rem; color: #b4c0cc; cursor: pointer; }
	.sort-btn + .sort-btn { border-left: 1px solid rgb(180 198 214 / 0.22); }
	.sort-btn.is-active { background: rgb(145 189 211 / 0.18); color: #f4f6f8; }
	.leader-table { width: 100%; border-collapse: collapse; font-size: 0.9rem; font-variant-numeric: tabular-nums; }
	.leader-table th { font-size: 0.72rem; letter-spacing: 0.1em; text-transform: uppercase; color: #8d98a3; font-weight: 500; padding: 0.55rem 0.65rem; border-bottom: 1px solid rgb(180 198 214 / 0.22); text-align: left; }
	.leader-table td { padding: 0.55rem 0.65rem; border-bottom: 1px solid rgb(180 198 214 / 0.1); color: #d8e1ea; }
	.leader-link { color: #b9d7ea; text-decoration: none; }
	.tier-pill { display: inline-block; padding: 0.12rem 0.45rem; border: 1px solid rgb(211 140 38 / 0.4); color: #ecc075; font-size: 0.72rem; border-radius: 2px; }
	.ext-pill:focus-visible, .day-scrubber:focus-visible, .sort-btn:focus-visible, summary:focus-visible { outline: 2px solid #91bdd3; outline-offset: 2px; }
</style>
