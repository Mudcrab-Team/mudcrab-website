<script lang="ts">
	import { GitBranch } from '@lucide/svelte';
	import Accordion from '../components/Accordion.svelte';
	import Card from '../components/Card.svelte';
	import Constellation from '../components/Constellation.svelte';
	import Divider from '../components/Divider.svelte';
	import Link from '../components/Link.svelte';
	import SectionHeader from '../components/SectionHeader.svelte';
	import Icon from '@iconify/svelte';

	const features = [
		{
			title: 'No loading screens',
			description:
				'Stream interiors, exteriors, and cities in real time with libSQL spatial R-Tree indexing and rkyv zero-copy memory mapping.'
		},
		{
			title: 'High-FPS rendering',
			description:
				'Batched instanced indirect draw calls reduce 5,000+ individual draws to under 100 per frame on Bevy 0.19.'
		},
		{
			title: 'JIT scripting for modders',
			description:
				'Sandboxed Luau via mlua replaces single-threaded Papyrus with high-performance execution and async HTTP networking.'
		},
		{
			title: 'glTF 2.0 & KTX2',
			description:
				'Legacy .nif, .dds, and .esm records are converted into GPU-native glTF 2.0, KTX2 Basis Universal, and SQLite 3 formats.'
		}
	];

	const pipeline = [
		{
			title: 'Game data',
			text: 'Your legally owned Skyrim Special Edition installation.'
		},
		{
			title: 'Converter',
			text: 'Assets and records are prepared for Mudcrab’s runtime.'
		},
		{
			title: 'Modern formats',
			text: 'Stream-friendly data for graphics, world state, and scripts.'
		},
		{
			title: 'Bevy engine',
			text: 'A connected world powered by the new Mudcrab runtime.'
		}
	];

	// Statuses are a snapshot for display; the live board at /roadmap is the source of truth.
	const stages = [
		{
			id: 'assets',
			title: 'Asset modernization',
			description: 'Convert legacy game formats into modern runtime data.',
			status: 'active' as const
		},
		{
			id: 'engine',
			title: 'Core engine',
			description: 'Build the Bevy runtime, renderer, streaming, and profiling foundations.',
			status: 'planned' as const
		},
		{
			id: 'scripting',
			title: 'Scripting and launcher',
			description: 'Develop Luau integration, modern UI, and a built-in setup experience.',
			status: 'planned' as const
		},
		{
			id: 'gameplay',
			title: 'Gameplay and persistence',
			description: 'Implement core systems for physics, animation, combat, and save states.',
			status: 'planned' as const
		},
		{
			id: 'platforms',
			title: 'Platforms and networking',
			description: 'Extend the engine across devices and explore future multiplayer support.',
			status: 'planned' as const
		}
	];

	const faqItems = [
		{
			value: 'assets',
			title: 'Does Mudcrab include Skyrim game assets?',
			content:
				'No. Mudcrab does not distribute proprietary game assets, artwork, audio, or game data. You supply data from your own legally purchased copy of The Elder Scrolls V: Skyrim Special Edition.'
		},
		{
			value: 'copy',
			title: 'Do I need a copy of Skyrim Special Edition?',
			content:
				'Yes. A legally purchased copy is required to provide the original game data that Mudcrab converts for use with the engine.'
		},
		{
			value: 'affiliation',
			title: 'Is Mudcrab affiliated with Bethesda?',
			content:
				'No. Mudcrab is an independent, open-source project and is not affiliated with, endorsed by, or connected to Bethesda Softworks, ZeniMax Media, or Microsoft.'
		}
	];
</script>

<section
	class="hero min-h-[95dvh] bg-center"
	style="background-image: url(/wallpapers/0.jpg);"
	aria-labelledby="hero-title"
>
	<div class="hero-overlay"></div>
	<div class="hero-content h-full flex-col">
		<div class="flex h-full flex-col items-center justify-center gap-6">
			<div class="text-center">
				<h1 class="font-serif text-7xl font-bold">Mudcrab</h1>
				<h2 class="font-serif text-2xl">The same game, rebuilt for a seamless new world.</h2>
			</div>
			<p class="max-w-prose">
				Mudcrab is a new Bevy engine for Skyrim Special Edition: built in Rust, scripted with Luau,
				and designed to stream one open world without loading screens.
			</p>
		</div>
		<div>
			<a class="btn btn-secondary" href="https://github.com/Mudcrab-Team/mudcrab" target="_blank">
				<Icon icon="mdi:github" class="size-4" />
				View on GitHub
			</a>
			<a class="btn bg-purple-600 btn-ghost" href="https://discord.gg/29GRf8QShH" target="_blank">
				<Icon icon="mdi:discord" class="size-4" />
				Join Discord
			</a>
		</div>
	</div>
</section>

<main>
	<section class="section intro-section" aria-labelledby="intro-heading">
		<SectionHeader
			id="intro-heading"
			title="An engine made for the world beyond the loading screen."
			description="Mudcrab rethinks the runtime beneath Skyrim Special Edition while respecting the game and modding ecosystem people already know. It modernizes legacy formats for a fast, stream-friendly engine without shipping any proprietary game data."
		/>
		<div class="intro-grid">
			<div class="intro-copy">
				<p>
					The project translates original data into modern runtime formats, then runs it in a
					Bevy-powered engine with a focus on performance, extensibility, and seamless exploration.
				</p>
				<Link href="https://github.com/Mudcrab-Team/mudcrab/blob/main/LEGAL.md" external
					>Read the legal notice</Link
				>
			</div>
			<Card
				variant="feature"
				title="Bring your own data"
				description="Mudcrab does not include or distribute copyrighted game assets. A legally purchased copy of Skyrim Special Edition supplies the source data."
			/>
		</div>
	</section>

	<Divider ornament spacing="lg" label="Mudcrab capabilities" />

	<section class="section" aria-labelledby="features-heading">
		<SectionHeader
			id="features-heading"
			title="Built to make the old world feel new."
			description="A modern engine architecture replaces historical constraints with systems designed for performance, modding, and long-running exploration."
		/>
		<ul class="menu-list">
			{#each features as feature, i (i)}
				<li>
					<h3>{feature.title}</h3>
					<p>{feature.description}</p>
				</li>
			{/each}
		</ul>
	</section>

	<section class="section pipeline-section" aria-labelledby="pipeline-heading">
		<SectionHeader
			id="pipeline-heading"
			title="A modern path from original files to the game."
			description="Mudcrab keeps game data separate from the engine and transforms it into formats suited to a contemporary renderer and runtime."
			align="center"
		/>
		<ol class="pipeline">
			{#each pipeline as step, i (i)}
				<li>
					<span class="node" aria-hidden="true"></span>
					<span class="step-number">Step {i + 1}</span>
					<h3>{step.title}</h3>
					<p>{step.text}</p>
				</li>
			{/each}
		</ol>
	</section>

	<section class="section full-bleed roadmap-section" aria-labelledby="roadmap-heading">
		<SectionHeader
			id="roadmap-heading"
			title="Building the engine, one system at a time."
			description="Mudcrab is actively developed in focused milestones that move from data conversion and runtime foundations to gameplay and platform support."
		/>
		<Constellation {stages} label="Mudcrab milestones" />
		<div class="roadmap-actions">
			<a href="/roadmap">Explore the live project board</a>
		</div>
	</section>

	<section class="section community-section" aria-labelledby="community-heading">
		<SectionHeader
			id="community-heading"
			title="Help shape the next engine."
			description="Whether you work in Rust, build mods, improve documentation, or test new systems, there is room to contribute to Mudcrab."
			align="center"
		/>
		<div class="community-actions">
			<a href="https://github.com/Mudcrab-Team/mudcrab" target="_blank">Explore the repository</a>
			<a href="https://github.com/Mudcrab-Team/mudcrab/blob/main/CONTRIBUTING.md" target="_blank"
				>Read the contribution guide</a
			>
		</div>
	</section>

	<section class="section faq-section" aria-labelledby="faq-heading">
		<SectionHeader
			id="faq-heading"
			title="Frequently asked questions"
			description="The important details about Mudcrab, game data, and the project’s independence."
		/>
		<Accordion items={faqItems} defaultValue="assets" />
	</section>
</main>
