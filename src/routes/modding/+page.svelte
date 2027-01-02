<script lang="ts">
	import Archive from '@lucide/svelte/icons/archive';
	import Box from '@lucide/svelte/icons/box';
	import Database from '@lucide/svelte/icons/database';
	import FolderOpen from '@lucide/svelte/icons/folder-open';
	import Hammer from '@lucide/svelte/icons/hammer';
	import Image from '@lucide/svelte/icons/image';
	import Mountain from '@lucide/svelte/icons/mountain';
	import Package from '@lucide/svelte/icons/package';
	import { resolve } from '$app/paths';
	import { buildResponsiveSrcset } from '#lib/images.ts';
	import { tabKeydown } from '#lib/tabs.ts';
	import {
		CONVERTER_GUIDE_URL,
		DISCORD_URL,
		MODDING_SPECS_URL,
		ROADMAP_PHASE_URLS
	} from '#lib/site.ts';
	import Accordion from '../../components/Accordion.svelte';
	import CodeBlock from '../../components/CodeBlock.svelte';
	import Figure from '../../components/Figure.svelte';
	import Link from '../../components/Link.svelte';
	import Prose from '../../components/Prose.svelte';
	import Seo from '../../components/Seo.svelte';

	const heroSrc = '/images/path-mod.webp';
	const heroSrcset = buildResponsiveSrcset(heroSrc);

	const sections = [
		{ id: 'compatibility', label: 'What converts' },
		{ id: 'mo2', label: 'Mod Organizer 2' },
		{ id: 'repair', label: 'Repair and later' }
	];

	const highlights = [
		{
			title: 'Reads in place',
			body: 'Original Skyrim Data folder and MO2 profile are left untouched.'
		},
		{
			title: 'Open formats',
			body: 'Outputs glTF 2.0 models, KTX2 textures, and one world database.'
		},
		{
			title: 'Incremental runs',
			body: 'Re-runs skip unchanged assets automatically.'
		}
	];

	const words = [
		{
			term: 'Plugin',
			meaning:
				'An .esm, .esp or .esl file that adds or changes things in the game world, such as places, items and characters.'
		},
		{
			term: 'Archive',
			meaning: 'A .bsa or .ba2 bundle that packs many game files into one.'
		},
		{
			term: '3D model and texture',
			meaning:
				'A .nif file is a 3D model; a .dds file is a picture wrapped onto it. Mudcrab turns them into glTF and KTX2.'
		},
		{
			term: 'LOD',
			meaning: 'Level of detail: simpler stand-in models and textures shown for far-away things.'
		},
		{
			term: 'Load order',
			meaning: 'The order your plugins are applied in. Later ones override earlier ones.'
		},
		{
			term: 'Mod Organizer 2',
			meaning:
				'A mod manager that keeps each mod in its own folder and groups your choices into profiles.'
		},
		{
			term: 'Papyrus and Luau',
			meaning:
				"Papyrus is Skyrim's scripting language. Mudcrab translates it into Luau, another scripting language."
		},
		{
			term: 'SKSE',
			meaning: 'Skyrim Script Extender, an add-on that some mods require.'
		}
	];

	let mo2Way = $state<'launcher' | 'cli'>('launcher');

	const works = [
		{
			name: 'Plugins',
			text: 'Plugin files (.esm, .esp, .esl) that add to the game, merged in your load order into one world database.'
		},
		{
			name: 'Archives',
			text: 'Archives (.bsa, .ba2) layered in priority order, including Mod Organizer 2 priority and loose files.'
		},
		{
			name: '3D models',
			text: 'Static and animated-body models (.nif) become glTF 2.0, a common open 3D format.'
		},
		{
			name: 'Textures',
			text: 'Textures (.dds) wrapped onto models become KTX2, a compact format for graphics cards. Formats your card already reads are copied unchanged.'
		}
	];

	const limits = [
		{
			name: 'Scripts (.pex)',
			text: 'Translated from Papyrus to Luau scripts, but nothing runs them until Phase 3.'
		},
		{
			name: 'Animations (.hkx)',
			text: 'Selected character idle and walking animations convert. Blending is planned for Phase 4.'
		},
		{
			name: 'Menus (.swf, .gfx)',
			text: 'Not yet. Planned for Phase 3.'
		},
		{
			name: 'Script extender (SKSE)',
			text: 'Not supported. Broader SKSE support will be explored after release.'
		}
	];

	const pipeline = [
		{
			label: 'Input',
			title: 'Your Data',
			detail: 'Skyrim Data folder and an optional MO2 profile, read in place.'
		},
		{
			label: 'Convert',
			title: 'Converter',
			detail: 'Runs offline, ahead of play. Re-runs reuse unchanged assets.'
		},
		{
			label: 'Pack',
			title: 'Asset pack',
			detail: 'Game data, models, textures and scripts.'
		},
		{
			label: 'Engine',
			title: 'Bevy engine',
			detail: 'In development. Streams the converted world today.'
		}
	];

	const phase3 = [
		'Scripts that actually run, in a sandbox without access to your files, with live reloading.',
		'Web requests from scripts without stalling the game.',
		"Skyrim's menus rebuilt as native menus."
	];

	const mo2Steps = [
		'In the Mudcrab launcher, choose MO2 profile as the source instead of Skyrim Data.',
		"Open the launcher's MO2 settings panel and drop the instance folder that contains ModOrganizer.ini.",
		"Select a detected profile from the dropdown. MO2's active profile is selected by default. Your Skyrim Data folder is still required as the base.",
		'Close the settings panel, then drop an output folder if you do not want the default modern_assets.',
		'Press Start.'
	];

	const head = `cargo run --release \\
  -p converter \\
  --bin converter -- \\`;
	const mo2Flags = `  --mo2-instance "<MO2 instance>" \\
  --mo2-profile "<profile>"`;

	const mo2Cli = `${head}
  "<Skyrim Data>" modern_assets \\
${mo2Flags}`;

	const checkCli = `${head}
  check modern_assets --full`;

	const previewCli = `${head}
  repair-failed \\
  "<Skyrim Data>" modern_assets \\
${mo2Flags}`;

	const publishCli = `${previewCli} \\
  --apply`;

	const repairSteps = [
		{
			value: 'check',
			label: 'Check',
			note: 'Validate the existing pack.',
			code: checkCli
		},
		{
			value: 'preview',
			label: 'Preview',
			note: 'Stage the repair, then read repair-report.json. The published pack is left as it is.',
			code: previewCli
		},
		{
			value: 'apply',
			label: 'Publish',
			note: 'Validate hashes and publish with a rollback journal.',
			code: publishCli
		}
	];
	let repair = $state<'check' | 'preview' | 'apply'>('check');

	const icons = [FolderOpen, Hammer, Package, Mountain];
	const formatIcons: Record<string, typeof Box> = {
		Plugins: Database,
		Archives: Archive,
		'3D models': Box,
		Textures: Image
	};

	const activeRepair = $derived(repairSteps.find((r) => r.value === repair) ?? repairSteps[0]);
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
	title="Modding"
	description="Bring your Skyrim Special Edition mods to Mudcrab: format support, Mod Organizer 2 profile conversion, repairing a conversion, and the planned Luau scripting runtime."
	path="/modding"
/>

{#snippet glossaryBody()}
	<dl class="grid gap-x-10 text-sm sm:grid-cols-2">
		{#each words as w (w.term)}
			<div class="py-3">
				<dt class="font-semibold text-[#e6ebf0]">{w.term}</dt>
				<dd class="mt-0.5 text-[#9ba6b1]">{w.meaning}</dd>
			</div>
		{/each}
	</dl>
{/snippet}

{#snippet repairDetailsBody()}
	<div class="space-y-4">
		<Prose>
			<p>
				<code class="nordic-inline-code">repair-failed</code> redoes only the files that failed. It
				shows a preview first; add <code class="nordic-inline-code">--apply</code> to publish.
			</p>
			<ul>
				<li>
					Use the same configuration as the original conversion, including any
					<code class="nordic-inline-code">--texture-encoder</code> options.
				</li>
				<li>Close the engine first: repair takes an exclusive lock on the output.</li>
				<li>
					For MO2, the profile name and enabled-mod list must match the original conversion. If the
					enabled mods changed, run a normal conversion first.
				</li>
				<li>Omit the MO2 flags if you converted a physical Data folder.</li>
			</ul>
		</Prose>

		<div class="flex flex-wrap gap-2" role="tablist" aria-label="Repair step">
			{#each repairSteps as r (r.value)}
				<button
					type="button"
					id="repair-tab-{r.value}"
					role="tab"
					aria-selected={repair === r.value}
					tabindex={repair === r.value ? 0 : -1}
					onclick={() => (repair = r.value as typeof repair)}
					onkeydown={(e) =>
						tabKeydown(
							e,
							repairSteps.map((s) => s.value),
							r.value,
							(id) => (repair = id as typeof repair),
							(id) => `repair-tab-${id}`
						)}
					class={['nordic-tab', { 'is-active': repair === r.value }]}
				>
					{r.label}
				</button>
			{/each}
		</div>

		<div class="space-y-3" role="tabpanel">
			<p class="text-sm text-[#a4afb9]">{activeRepair.note}</p>
			<CodeBlock
				code={activeRepair.code}
				language="bash"
				filename="{activeRepair.label} command"
				nordic
			/>
		</div>
	</div>
{/snippet}

{#snippet phase3Body()}
	<div class="space-y-4">
		<Prose>
			<p>Planned, not built. It aims to add:</p>
			<ul>
				{#each phase3 as item (item)}
					<li>{item}</li>
				{/each}
			</ul>
		</Prose>
		<div class="flex flex-wrap gap-x-8 gap-y-2">
			<Link href={ROADMAP_PHASE_URLS[2]} external>Phase 3 plan</Link>
			<Link href={MODDING_SPECS_URL} external>Modding details</Link>
		</div>
	</div>
{/snippet}

<main id="main" tabindex="-1" data-theme="mudcrab" class="nordic-page min-h-[100svh] text-[#e6ebf0]">
	<!-- Full-bleed dark cold-graded forge masthead -->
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
					width="1200"
					height="896"
					fetchpriority="high"
					decoding="async"
					class="masthead-art h-full w-full object-cover object-[center_45%]"
				/>
			</picture>
			<div class="masthead-veil absolute inset-0"></div>
		</div>

		<div class="page-container">
			<h1 class="page-title">Modding</h1>
			<div class="page-rule mt-3.5" aria-hidden="true"></div>
			<p class="page-lead mt-3.5 max-w-[44rem]">
				Convert your Skyrim load order, including a Mod Organizer 2 profile, into the modern formats
				Mudcrab reads.
			</p>
		</div>
	</header>

	<div class="page-container pb-16">
		<!-- Minimal inline jump navigation -->
		<nav
			aria-label="On this page"
			class="mt-2 flex flex-wrap gap-x-6 gap-y-2 border-b border-white/10 pb-3"
		>
			{#each sections as sec (sec.id)}
				<a href="#{sec.id}" class="jump-link">{sec.label}</a>
			{/each}
		</nav>

		<!-- What converts -->
		<section id="compatibility" aria-labelledby="compatibility-heading" class="mt-12 scroll-mt-24">
			<div class="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
				<h2 id="compatibility-heading" class="section-heading">What converts</h2>
				<p class="section-aside">
					Mudcrab is not a playable game yet:
					<a href={CONVERTER_GUIDE_URL} target="_blank" rel="noopener noreferrer" class="aside-link">
						converter guide &rarr;
					</a>
				</p>
			</div>

			<!-- 3 highlight cards -->
			<ul class="m-0 mt-5 grid list-none grid-cols-1 gap-4 p-0 sm:grid-cols-3">
				{#each highlights as h (h.title)}
					<li class="slab-card relative">
						<span class="corners" aria-hidden="true">
							<span class="c tl"></span>
							<span class="c tr"></span>
							<span class="c bl"></span>
							<span class="c br"></span>
						</span>
						<h3 class="slab-title">{h.title}</h3>
						<p class="slab-body mt-1.5">{h.body}</p>
					</li>
				{/each}
			</ul>

			<!-- 4 format cards -->
			<ul class="m-0 mt-4 grid list-none grid-cols-1 gap-4 p-0 sm:grid-cols-2">
				{#each works as row (row.name)}
					{@const Icon = formatIcons[row.name]}
					<li class="slab-card relative">
						<span class="corners" aria-hidden="true">
							<span class="c tl"></span>
							<span class="c tr"></span>
							<span class="c bl"></span>
							<span class="c br"></span>
						</span>
						<div class="flex items-center gap-2.5 text-[#cfd6dd]">
							<Icon size={18} strokeWidth={1.6} aria-hidden="true" />
							<h3 class="slab-title">{row.name}</h3>
						</div>
						<p class="slab-body mt-2">{row.text}</p>
					</li>
				{/each}
			</ul>

			<!-- Conversion pipeline -->
			<ol
				class="pipeline-grid m-0 mt-10 grid list-none grid-cols-1 gap-6 p-0 md:grid-cols-4"
				aria-label="Conversion pipeline"
			>
				{#each pipeline as stage, i (stage.title)}
					{@const Icon = icons[i]}
					{@const isLast = i === pipeline.length - 1}
					<li class="relative flex items-start gap-4 md:flex-col md:pr-3">
						<span
							class={['pipeline-node', { 'is-final': isLast }]}
							aria-hidden="true"
						>
							<Icon size={18} strokeWidth={1.6} />
						</span>
						{#if !isLast}
							<span class="pipeline-line hidden md:block" aria-hidden="true"></span>
						{/if}
						<div class="min-w-0">
							<h3 class="text-[0.95rem] font-semibold text-[#edf1f5]">
								<span class="sr-only">{stage.label}: </span>{stage.title}
							</h3>
							<p class="mt-1 text-sm leading-relaxed text-[#9aa5b0]">{stage.detail}</p>
						</div>
					</li>
				{/each}
			</ol>

			<!-- Limits and gaps -->
			<div class="mt-12">
				<h3 id="limits-heading" class="sub-heading">Limits and gaps</h3>
				<ul
					class="m-0 mt-4 grid list-none grid-cols-1 gap-x-8 border-y border-white/10 p-0 lg:grid-cols-2"
					aria-labelledby="limits-heading"
				>
					{#each limits as row (row.name)}
						<li
							class="flex items-start gap-3 border-b border-white/8 py-3.5 last:border-b-0 lg:[&:nth-last-child(-n+2)]:border-b-0"
						>
							<span
								class="mt-2 h-2 w-2 shrink-0 rotate-45 border border-[#b7c2cd] bg-transparent"
								aria-hidden="true"
							></span>
							<p class="m-0 text-sm leading-relaxed text-[#a7b2bc]">
								<strong class="font-semibold text-[#e6ebf0]">{row.name}:</strong>
								{' '}{row.text}
							</p>
						</li>
					{/each}
				</ul>
			</div>
		</section>

		<!-- Mod Organizer 2 -->
		<section id="mo2" aria-labelledby="mo2-heading" class="mt-16 scroll-mt-24">
			<h2 id="mo2-heading" class="section-heading">Mod Organizer 2</h2>
			<p class="mt-2 max-w-[56ch] text-[0.95rem] text-[#9faab5]">
				Mods are read in place; nothing is copied out of your MO2 instance. Have ready your Skyrim
				Data folder, your MO2 instance folder (with ModOrganizer.ini) and the profile name.
			</p>

			<!-- Choice-style Nordic tab switch -->
			<div class="mt-6 grid gap-3.5 sm:grid-cols-2" role="tablist" aria-label="MO2 conversion method">
				<button
					type="button"
					id="mo2-tab-launcher"
					role="tab"
					aria-selected={mo2Way === 'launcher'}
					tabindex={mo2Way === 'launcher' ? 0 : -1}
					onclick={() => (mo2Way = 'launcher')}
					onkeydown={(e) =>
						tabKeydown(
							e,
							['launcher', 'cli'] as const,
							'launcher',
							(id) => (mo2Way = id),
							(id) => `mo2-tab-${id}`
						)}
					class={['choice-card text-left', { 'is-active': mo2Way === 'launcher' }]}
				>
					<span class="choice-frame" aria-hidden="true">
						<span class="corner tl"></span>
						<span class="corner tr"></span>
						<span class="corner bl"></span>
						<span class="corner br"></span>
					</span>
					<span class="relative z-10 block">
						<span class="choice-title flex items-center gap-2.5">
							{#if mo2Way === 'launcher'}
								<span class="choice-diamond" aria-hidden="true"></span>
							{/if}
							<span>Launcher</span>
						</span>
						<span class="choice-body mt-1 block">Guided window with automatic profile detection.</span>
					</span>
				</button>

				<button
					type="button"
					id="mo2-tab-cli"
					role="tab"
					aria-selected={mo2Way === 'cli'}
					tabindex={mo2Way === 'cli' ? 0 : -1}
					onclick={() => (mo2Way = 'cli')}
					onkeydown={(e) =>
						tabKeydown(
							e,
							['launcher', 'cli'] as const,
							'cli',
							(id) => (mo2Way = id),
							(id) => `mo2-tab-${id}`
						)}
					class={['choice-card text-left', { 'is-active': mo2Way === 'cli' }]}
				>
					<span class="choice-frame" aria-hidden="true">
						<span class="corner tl"></span>
						<span class="corner tr"></span>
						<span class="corner bl"></span>
						<span class="corner br"></span>
					</span>
					<span class="relative z-10 block">
						<span class="choice-title flex items-center gap-2.5">
							{#if mo2Way === 'cli'}
								<span class="choice-diamond" aria-hidden="true"></span>
							{/if}
							<span>Command line</span>
						</span>
						<span class="choice-body mt-1 block">Scriptable converter command for terminal users.</span>
					</span>
				</button>
			</div>

			<div class="mt-8" role="tabpanel">
				{#if mo2Way === 'launcher'}
					<div class="grid gap-8 lg:grid-cols-2 lg:items-start">
						<div class="space-y-6">
							<ol class="step-rail m-0 list-none space-y-6 p-0">
								{#each mo2Steps as step, i (i)}
									<li class="relative flex items-start gap-5">
										<span class="step-diamond" aria-hidden="true">
											<span>{i + 1}</span>
										</span>
										<p class="m-0 pt-1 text-sm leading-relaxed text-[#b2bcc6]">{step}</p>
									</li>
								{/each}
							</ol>
							<div class="flex flex-wrap items-center gap-x-6 gap-y-2 pl-0 sm:pl-14 text-sm">
								<span class="text-[#9aa5b0]">
									Build the launcher: <Link href={resolve('play')}>Get started</Link>
								</span>
								<Link href={CONVERTER_GUIDE_URL} external>Full MO2 steps</Link>
							</div>
						</div>

						<Figure
							src="/images/showcase-05.webp"
							width="1600"
							height="900"
							aspect="16/9"
							alt="Inside a timber hall rendered by the Mudcrab engine (work-in-progress interior lighting): tables with food, shelves with candles, a double door and a wooden floor with rugs."
						>
							{#snippet caption()}
								<span>
									Converted interior scene rendered by the Mudcrab engine (<Link
										href="https://github.com/Mudcrab-Team/mudcrab/pull/1110"
										external
									>
										PR #1110
									</Link>); character and interior rendering are still a work in progress.
								</span>
							{/snippet}
						</Figure>
					</div>
				{:else}
					<div class="space-y-4">
						<p class="text-sm text-[#a4afb9]">
							Replace the three values in angle brackets with your own. The result is written to
							<code class="nordic-inline-code">modern_assets</code>. In PowerShell, replace each
							trailing <code class="nordic-inline-code">\</code> with a backtick.
						</p>
						<CodeBlock code={mo2Cli} language="bash" filename="Convert with an MO2 profile" nordic />
						<Link href={CONVERTER_GUIDE_URL} external>Full MO2 steps</Link>
					</div>
				{/if}
			</div>

			<div class="mt-8 nordic-accordion">
				<Accordion
					items={[{ value: 'glossary', title: 'What do these words mean?', snippet: glossaryBody }]}
				/>
			</div>
		</section>

		<!-- Repair and later -->
		<section id="repair" aria-labelledby="repair-heading" class="mt-16 scroll-mt-24">
			<h2 id="repair-heading" class="section-heading">Repair and later</h2>
			<p class="mt-2 max-w-[56ch] text-[0.95rem] text-[#9faab5]">
				<code class="nordic-inline-code">repair-failed</code> redoes only the files that failed. It
				shows a preview first, so nothing changes until you add
				<code class="nordic-inline-code">--apply</code> to publish.
			</p>

			<div class="mt-5">
				<CodeBlock code={previewCli} language="bash" filename="Preview repair" nordic />
			</div>

			<div class="mt-8 nordic-accordion">
				<Accordion
					type="multiple"
					items={[
						{ value: 'repair-files', title: 'Repair failed files', snippet: repairDetailsBody },
						{ value: 'phase-3', title: 'Coming in Phase 3', snippet: phase3Body }
					]}
				/>
			</div>

			<p class="mt-6 text-sm text-[#9aa5b0]">
				Stuck on a load order? <Link href={DISCORD_URL} external>Ask on Discord</Link> · Something
				broken? <Link href="/feedback">Tell us</Link>
			</p>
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

	/* Cold-graded forge masthead matching the dark Nordic atmosphere */
	.masthead-media {
		mask-image: linear-gradient(180deg, black 0%, black 70%, transparent 100%);
	}
	.masthead-art {
		filter: saturate(0.28) brightness(0.68) contrast(1.12);
	}
	.masthead-veil {
		background:
			linear-gradient(180deg, rgb(7 10 13 / 0.42) 0%, rgb(7 10 13 / 0.62) 65%, #070a0d 100%),
			linear-gradient(90deg, rgb(7 10 13 / 0.72) 0%, rgb(7 10 13 / 0.35) 55%, rgb(7 10 13 / 0.62) 100%);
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

	.jump-link {
		font-size: 0.875rem;
		color: #9ba6b1;
		text-decoration: none;
		transition: color 150ms ease;
	}
	.jump-link:hover {
		color: #f2f5f8;
	}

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
	.sub-heading {
		margin: 0;
		font-family: Georgia, 'Liberation Serif', 'DejaVu Serif', 'Times New Roman', serif;
		font-size: 1.25rem;
		font-weight: 400;
		color: #e6ebf0;
	}
	.section-aside {
		margin: 0;
		font-size: 0.875rem;
		color: #a4afb9;
	}
	.aside-link {
		color: #dce3ea;
		text-decoration: none;
		border-bottom: 1px solid rgb(220 227 234 / 0.35);
		padding-bottom: 1px;
		transition: color 150ms ease, border-color 150ms ease;
	}
	.aside-link:hover {
		color: #ffffff;
		border-color: #ffffff;
	}

	/* Corner-bracketed dark slab cards */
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
	.slab-title {
		margin: 0;
		font-size: 0.96rem;
		font-weight: 600;
		color: #e6ebf0;
	}
	.slab-body {
		margin-bottom: 0;
		font-size: 0.875rem;
		line-height: 1.5;
		color: #9ba6b1;
	}

	/* Pipeline nodes */
	.pipeline-node {
		position: relative;
		z-index: 1;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: 2.5rem;
		height: 2.5rem;
		flex: 0 0 auto;
		background: #0e1318;
		border: 1px solid #404e5b;
		color: #cfd6dd;
	}
	.pipeline-node.is-final {
		border-color: #cbd5df;
		background: #17202a;
		color: #ffffff;
	}
	.pipeline-line {
		position: absolute;
		left: 2.5rem;
		right: -1.5rem;
		top: 1.25rem;
		height: 1px;
		background: linear-gradient(90deg, rgb(208 218 228 / 0.42), rgb(208 218 228 / 0.14));
	}

	/* Nordic choice-style tab cards */
	.choice-card {
		position: relative;
		display: flex;
		align-items: center;
		min-height: 4.8rem;
		padding: 1rem 1.35rem;
		cursor: pointer;
		background: #0e1318;
		border: 1px solid #26303a;
		transition:
			background-color 160ms var(--ease-standard),
			border-color 160ms var(--ease-standard);
	}
	.choice-card:hover {
		background: #131a21;
		border-color: #3f4d5b;
	}
	.choice-card.is-active {
		background: #10161d;
		border-color: rgb(208 218 228 / 0.62);
	}
	.choice-frame {
		pointer-events: none;
		position: absolute;
		inset: 4px;
		border: 1px solid transparent;
	}
	.choice-card.is-active .choice-frame {
		border-color: rgb(208 218 228 / 0.34);
	}
	.corner {
		position: absolute;
		width: 6px;
		height: 6px;
		border: 1px solid transparent;
	}
	.choice-card.is-active .corner {
		border-color: rgb(225 232 238 / 0.72);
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
	.choice-diamond {
		flex: 0 0 auto;
		width: 0.5rem;
		height: 0.5rem;
		background: #d5dde5;
		transform: rotate(45deg);
	}
	.choice-title {
		font-size: 1rem;
		font-weight: 600;
		color: #edf1f5;
	}
	.choice-body {
		font-size: 0.875rem;
		color: #9ba6b1;
	}

	/* Step rail with hollow diamond markers */
	.step-rail {
		position: relative;
	}
	.step-rail::before {
		content: '';
		position: absolute;
		left: 1rem;
		top: 2.2rem;
		bottom: 0.5rem;
		width: 1px;
		background: linear-gradient(180deg, rgb(200 210 220 / 0.35) 0%, rgb(200 210 220 / 0.08) 100%);
	}
	.step-diamond {
		position: relative;
		z-index: 1;
		flex: 0 0 auto;
		display: grid;
		place-items: center;
		width: 2rem;
		height: 2rem;
		margin-top: 0.1rem;
		background: #070a0d;
		border: 1px solid rgb(208 218 228 / 0.52);
		transform: rotate(45deg);
		font-family: Georgia, serif;
		font-size: 0.9rem;
		color: #e5ebf0;
	}
	.step-diamond > span {
		transform: rotate(-45deg);
	}

	.nordic-tab {
		padding: 0.4rem 1rem;
		border: 1px solid #2b3641;
		background: #0e1318;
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

	.nordic-inline-code {
		padding: 0.1rem 0.35rem;
		border: 1px solid #2b3641;
		background: #10161d;
		color: #dce3ea;
		font-size: 0.85em;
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
