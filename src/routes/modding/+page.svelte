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
	import { ambient, drawIn } from '#lib/motion.ts';
	import {
		CONVERTER_GUIDE_URL,
		DISCORD_URL,
		MODDING_SPECS_URL,
		ROADMAP_PHASE_URLS
	} from '#lib/site.ts';
	import Accordion from '../../components/Accordion.svelte';
	import CodeBlock from '../../components/CodeBlock.svelte';
	import FeatureList from '../../components/FeatureList.svelte';
	import FeatureRow from '../../components/FeatureRow.svelte';
	import Figure from '../../components/Figure.svelte';
	import Link from '../../components/Link.svelte';
	import PageHero from '../../components/PageHero.svelte';
	import Prose from '../../components/Prose.svelte';
	import Section from '../../components/Section.svelte';
	import Seo from '../../components/Seo.svelte';
	import SectionHeader from '../../components/SectionHeader.svelte';
	import SectionNav from '../../components/SectionNav.svelte';
	import Tabs from '../../components/Tabs.svelte';

	const sections = [
		{ id: 'compatibility', label: 'What converts', short: 'Converts' },
		{ id: 'mo2', label: 'Mod Organizer 2', short: 'MO2' },
		{ id: 'repair', label: 'Repair and later', short: 'Repair' }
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

	let mo2Way = $state('launcher');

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
	let repair = $state('check');

	const icons = [FolderOpen, Hammer, Package, Mountain];
	const formatIcons: Record<string, typeof Box> = {
		Plugins: Database,
		Archives: Archive,
		'3D models': Box,
		Textures: Image
	};
</script>

<Seo
	title="Modding"
	description="Bring your Skyrim Special Edition mods to Mudcrab: format support, Mod Organizer 2 profile conversion, repairing a conversion, and the planned Luau scripting runtime."
	path="/modding"
/>

{#snippet mo2LauncherPanel()}
	<div class="grid gap-8 lg:grid-cols-2 lg:items-stretch">
		<div class="flex flex-col justify-between gap-4">
			<ol class="quest-rail mo2-rail m-0 list-none space-y-6 p-0">
				{#each mo2Steps as step, i (i)}
					<li class="flex items-start gap-4">
						<span class="flex w-10 shrink-0 justify-center pt-1" aria-hidden="true">
							<span class="diamond-marker">
								<span>{i + 1}</span>
							</span>
						</span>
						<Prose><p>{step}</p></Prose>
					</li>
				{/each}
			</ol>
			<div class="flex flex-wrap items-center gap-x-6 gap-y-2 pt-2">
				<p class="text-body">
					Build the launcher:
					<Link href={resolve('play')}>Get started</Link>
				</p>
				<Link href={CONVERTER_GUIDE_URL} external>Full MO2 steps</Link>
			</div>
		</div>
		<Figure
			src="/images/showcase-05.webp"
			width="1600"
			height="900"
			aspect="16/9"
			class="h-full"
			imgClass="h-full flex-1 object-cover"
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
{/snippet}

{#snippet mo2CliPanel()}
	<div class="space-y-4">
		<Prose>
			<p>
				Replace the three values in angle brackets with your own. The result is written to
				<code>modern_assets</code>. In PowerShell, replace each trailing <code>\</code> with a
				backtick.
			</p>
		</Prose>
		<CodeBlock code={mo2Cli} language="bash" filename="Convert with an MO2 profile" />
		<Link href={CONVERTER_GUIDE_URL} external>Full MO2 steps</Link>
	</div>
{/snippet}

{#snippet glossaryBody()}
	<dl class="text-body grid gap-x-10 sm:grid-cols-2">
		{#each words as w (w.term)}
			<div class="py-3">
				<dt class="font-semibold text-base-content">{w.term}</dt>
				<dd class="text-base-content/85">{w.meaning}</dd>
			</div>
		{/each}
	</dl>
{/snippet}

{#snippet repairTabBody(step: (typeof repairSteps)[number])}
	<div class="space-y-4">
		<Prose><p>{step.note}</p></Prose>
		<CodeBlock code={step.code} language="bash" filename="{step.label} command" />
	</div>
{/snippet}

{#snippet repairDetailsBody()}
	<div class="space-y-4">
		<Prose>
			<p>
				<code>repair-failed</code> redoes only the files that failed. It shows a preview first; add
				<code>--apply</code> to publish.
			</p>
			<ul>
				<li>
					Use the same configuration as the original conversion, including any
					<code>--texture-encoder</code> options.
				</li>

				<li>Close the engine first: repair takes an exclusive lock on the output.</li>

				<li>
					For MO2, the profile name and enabled-mod list must match the original conversion. If the
					enabled mods changed, run a normal conversion first.
				</li>
				<li>Omit the MO2 flags if you converted a physical Data folder.</li>
			</ul>
		</Prose>
		<Tabs bind:value={repair} items={repairSteps.map((r) => ({ value: r.value, label: r.label }))}>
			{#snippet contentSnippet(item)}
				{@const step = repairSteps.find((r) => r.value === item.value) ?? repairSteps[0]}
				{@render repairTabBody(step)}
			{/snippet}
		</Tabs>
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

<main id="main" tabindex="-1" class="pb-12 lg:pb-16">
	<PageHero
		compact
		scrim
		fx="embers"
		title="Modding"
		image="/images/path-mod.webp"
		position="center 62%"
		mobilePosition="74% center"
	>
		<p>
			Convert your Skyrim load order, including a Mod Organizer 2 profile, into the modern formats
			Mudcrab reads. There are no prebuilt downloads yet, so you build the converter from source
			first.
		</p>
	</PageHero>

	<SectionNav {sections} />

	<Section id="compatibility" heading="What converts">
		<div class="mb-8 space-y-6">
			<Prose>
				<p class="text-lead">
					These formats convert today, and you can walk the converted world. Mudcrab is not a
					playable game yet.
				</p>
			</Prose>
			<FeatureList columns={3}>
				<FeatureRow
					title="Reads in place"
					body="Original Skyrim Data folder and MO2 profile are left untouched."
				/>
				<FeatureRow
					title="Open formats"
					body="Outputs glTF 2.0 models, KTX2 textures, and one world database."
				/>
				<FeatureRow title="Incremental runs" body="Re-runs skip unchanged assets automatically." />
			</FeatureList>
		</div>
		<FeatureList columns={2}>
			{#each works as row (row.name)}
				{@const Icon = formatIcons[row.name]}
				<FeatureRow title={row.name} body={row.text}>
					{#snippet icon()}
						<Icon size={24} />
					{/snippet}
				</FeatureRow>
			{/each}
		</FeatureList>

		<div class="mt-8">
			<ol
				use:drawIn
				class="pipeline m-0 grid list-none grid-cols-1 gap-6 p-0 md:grid-cols-4"
				aria-label="Conversion pipeline"
			>
				{#each pipeline as stage, i (stage.title)}
					{@const Icon = icons[i]}
					{@const isLast = i === pipeline.length - 1}
					<li style="--i: {i}" class="stage relative flex items-start gap-4 md:flex-col md:pr-4">
						<span
							class={[
								'relative z-10 flex h-12 w-12 shrink-0 items-center justify-center rounded-[var(--radius-sm)] border border-primary',
								isLast ? 'bg-primary/20' : 'bg-base-100'
							]}
							aria-hidden="true"
						>
							<Icon size={22} class="text-primary" />
						</span>
						{#if !isLast}
							<span use:ambient class="flow" aria-hidden="true"><i></i></span>
						{/if}
						<div class="min-w-0">
							<p class={['text-h3 font-semibold', isLast ? 'text-primary' : 'text-base-content']}>
								<span class="sr-only">{stage.label}: </span>{stage.title}
							</p>
							<p class="text-body mt-1 text-base-content/85">{stage.detail}</p>
						</div>
					</li>
				{/each}
			</ol>
		</div>

		<div class="mt-4">
			<Link href={CONVERTER_GUIDE_URL} external>Converter guide</Link>
		</div>

		<div class="mt-8 space-y-4">
			<SectionHeader id="limits-heading" title="Limits and gaps" />
			<ul
				class="m-0 grid list-none grid-cols-1 gap-x-8 border-y border-secondary/40 p-0 lg:grid-cols-2"
				aria-labelledby="limits-heading"
			>
				{#each limits as row (row.name)}
					<li
						class="flex items-start gap-3 border-b border-base-300 py-3 last:border-b-0 lg:[&:nth-last-child(-n+2)]:border-b-0"
					>
						<span class="mt-2 h-2 w-2 shrink-0 rotate-45 bg-primary" aria-hidden="true"></span>
						<p class="text-body text-base-content/90">
							<strong class="font-semibold text-base-content">{row.name}:</strong>
							{' '}{row.text}
						</p>
					</li>
				{/each}
			</ul>
		</div>
	</Section>

	<Section
		id="mo2"
		heading="Mod Organizer 2"
		lead="Mods are read in place; nothing is copied out of your MO2 instance. Have ready your Skyrim Data folder, your MO2 instance folder (with ModOrganizer.ini) and the profile name."
	>
		<Tabs
			bind:value={mo2Way}
			items={[
				{ value: 'launcher', label: 'Launcher', snippet: mo2LauncherPanel },
				{ value: 'cli', label: 'Command line', snippet: mo2CliPanel }
			]}
		/>

		<div class="mt-8">
			<Accordion
				items={[{ value: 'glossary', title: 'What do these words mean?', snippet: glossaryBody }]}
			/>
		</div>
	</Section>

	<Section id="repair" heading="Repair and later">
		<div class="space-y-4">
			<Prose>
				<p>
					<code>repair-failed</code> redoes only the files that failed. It shows a preview first, so
					nothing changes until you add <code>--apply</code> to publish.
				</p>
			</Prose>
			<CodeBlock code={previewCli} language="bash" filename="Preview repair" />
		</div>

		<div class="mt-8">
			<Accordion
				type="multiple"
				items={[
					{ value: 'repair-files', title: 'Repair failed files', snippet: repairDetailsBody },
					{ value: 'phase-3', title: 'Coming in Phase 3', snippet: phase3Body }
				]}
			/>
		</div>

		<p class="text-body mt-6">
			Stuck on a load order? <Link href={DISCORD_URL} external>Ask on Discord</Link> · Something
			broken?
			<Link href="/feedback">Tell us</Link>
		</p>
	</Section>
</main>

<style>
	.mo2-rail::before {
		left: 1.25rem;
	}
	/* The pipeline lights one waystone after another, then light keeps running along it. */
	:global(.pipeline[data-draw='pending']) .stage > * {
		opacity: 0;
	}
	:global(.pipeline[data-draw='run']) .stage > * {
		animation: light 400ms var(--ease-standard) both;
		animation-delay: calc(var(--i) * 220ms);
	}
	@keyframes light {
		from {
			opacity: 0;
			translate: -14px 0;
		}
	}
	.flow {
		position: absolute;
		left: calc(1.5rem - 1px);
		top: 3rem;
		bottom: -1.5rem;
		width: 2px;
		overflow: hidden;
		background: color-mix(in oklab, var(--color-primary) 55%, transparent);
	}
	.flow i {
		position: absolute;
		inset: 0;
		background: linear-gradient(transparent, var(--color-primary), transparent);
		animation: run-down 20s linear 3;
		animation-delay: calc(var(--i) * 0.55s);
		translate: 0 -100%;
	}
	@media (min-width: 768px) {
		.flow {
			left: 3rem;
			right: -1.5rem;
			top: calc(1.5rem - 1px);
			bottom: auto;
			width: auto;
			height: 2px;
		}
		.flow i {
			background: linear-gradient(90deg, transparent, var(--color-primary), transparent);
			animation-name: run-across;
			translate: -100% 0;
		}
	}
	@keyframes run-down {
		to {
			translate: 0 100%;
		}
	}
	@keyframes run-across {
		to {
			translate: 100% 0;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.flow i,
		:global(.pipeline[data-draw='run']) .stage > * {
			animation: none;
			opacity: 1;
			translate: none;
		}
	}
</style>
