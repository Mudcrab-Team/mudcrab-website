<script lang="ts">
	import ArrowRight from '@lucide/svelte/icons/arrow-right';
	import ArrowUpRight from '@lucide/svelte/icons/arrow-up-right';
	import Camera from '@lucide/svelte/icons/camera';
	import DoorOpen from '@lucide/svelte/icons/door-open';
	import Footprints from '@lucide/svelte/icons/footprints';
	import Hammer from '@lucide/svelte/icons/hammer';
	import Layers from '@lucide/svelte/icons/layers';
	import Play from '@lucide/svelte/icons/play';
	import { resolve } from '$app/paths';
	import { reveal, staggerReveal } from '#lib/motion.ts';
	import {
		CONTRIBUTING_URL,
		DISCORD_URL,
		GITHUB_URL,
		INSTAGRAM_URL,
		YOUTUBE_URL
	} from '#lib/site.ts';
	import Badge from '../components/Badge.svelte';
	import Button from '../components/Button.svelte';
	import Card from '../components/Card.svelte';
	import FeatureList from '../components/FeatureList.svelte';
	import FeatureRow from '../components/FeatureRow.svelte';
	import Figure from '../components/Figure.svelte';
	import Hero from '../components/Hero.svelte';
	import Link from '../components/Link.svelte';
	import Prose from '../components/Prose.svelte';
	import Section from '../components/Section.svelte';
	import Seo from '../components/Seo.svelte';
	import SectionHeader from '../components/SectionHeader.svelte';
	import DiscordIcon from '../components/icons/DiscordIcon.svelte';
	import GithubIcon from '../components/icons/GithubIcon.svelte';

	const showcase = [
		{
			src: '/images/showcase-02.webp',
			pr: 1011,
			caption: 'A thatched roof, pine trees and snowy mountains on a bright day',
			alt: 'A thatched roof in the foreground, with pine trees and snowy mountains behind.'
		},
		{
			src: '/images/showcase-04.webp',
			pr: 1110,
			caption: 'Whiterun at dusk, with warm window lights',
			alt: 'Whiterun from the air at dusk, with warm window lights under a brown-pink sky.'
		}
	];

	const principles = [
		{
			title: 'Plays like the original',
			body: 'The goal is full 1:1 parity, so the game looks, plays and feels like the Skyrim you know. That target comes before anything else.'
		},
		{
			title: 'Enhancements stay optional',
			body: "Features built on Bevy's modern renderer install like any other mod. Leave them out for the original experience. Ray-traced lighting is planned for Phase 5."
		},
		{
			title: 'Your mods come with you',
			body: 'Mods that do not need SKSE (the Skyrim Script Extender) are supported. SKSE plugins are not supported yet; broader support will be explored after release.'
		}
	];

	const worksToday = [
		{
			icon: Hammer,
			title: 'Convert your install',
			detail:
				'Models become glTF (open 3D models), textures become KTX2 (compressed GPU textures), scripts become Luau, and game data a SQLite database. Your original files stay untouched.'
		},
		{
			icon: Footprints,
			title: 'Walk the world',
			detail: 'First person with collision, the open world streaming around you.'
		},
		{
			icon: DoorOpen,
			title: 'Pass through doors',
			detail: 'Load doors fade through black while the destination loads.'
		},
		{
			icon: Layers,
			title: 'Bring a mod profile',
			detail: 'A Mod Organizer 2 profile is overlaid on your Data folder, in place.'
		}
	];

	type PhaseState = 'acceptance' | 'planned';
	const phases: { name: string; summary: string; state: PhaseState }[] = [
		{
			name: 'Asset modernization pipeline',
			summary: 'Convert every Skyrim SE format into modern equivalents.',
			state: 'acceptance'
		},
		{
			name: 'Core engine and renderer',
			summary: 'Stream the world and draw static geometry efficiently on Bevy.',
			state: 'acceptance'
		},
		{
			name: 'Scripting, UI and launcher',
			summary: 'Sandboxed Luau, native Bevy menus, and a setup wizard.',
			state: 'planned'
		},
		{
			name: 'Gameplay, physics and saves',
			summary: 'Animation blending, combat, quests, and save-state snapshots.',
			state: 'planned'
		},
		{
			name: 'Ray tracing, platforms and co-op',
			summary: 'Ray-traced lighting, co-op multiplayer, Android and OpenXR VR.',
			state: 'planned'
		}
	];

	const roads = [
		{
			href: '/play' as const,
			title: 'Set out on foot',
			body: 'Convert your Skyrim install once, then explore it in first person.',
			action: 'Get started'
		},
		{
			href: '/modding' as const,
			title: 'Bring your load order',
			body: 'Convert a Mod Organizer 2 profile in place, check format support, and repair failed assets without rebuilding the world.',
			action: 'Modding guide'
		}
	];
</script>

<Seo
	title="Mudcrab · An open-source engine for Skyrim Special Edition"
	description="Mudcrab is an open-source engine reimplementation for Skyrim Special Edition, written in Rust on Bevy. Convert your game once into modern formats and walk the world on a modern engine."
	path="/"
/>

<main id="main" tabindex="-1">
	<Hero />

	<Section
		id="engine"
		heading="Showcase"
		lead="Real frames from the Mudcrab engine, taken from the project's pull requests."
	>
		<div class="grid gap-6 sm:grid-cols-2">
			{#each showcase as shot, i (shot.src)}
				<div use:reveal={{ y: 24, delay: i * 0.06 }}>
					<Figure
						src={shot.src}
						alt={shot.alt}
						width="1600"
						height="900"
						aspect="16/9"
						loading="lazy"
					>
						{#snippet caption()}
							<span class="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
								<span>{shot.caption}</span>
								<Link href={`${GITHUB_URL}/pull/${shot.pr}`} external>PR #{shot.pr}</Link>
							</span>
						{/snippet}
					</Figure>
				</div>
			{/each}
		</div>
		<div class="mt-4">
			<Link href={`${GITHUB_URL}/pulls?q=is%3Apr+is%3Amerged`} external>View on GitHub</Link>
		</div>
	</Section>

	<Section
		id="status"
		heading="What you can do today"
		lead="Mudcrab is early: quests, combat and saving do not work yet."
	>
		{#snippet action()}
			<Link href={resolve('roadmap')} arrow>See what comes next</Link>
		{/snippet}
		<div use:staggerReveal={{ y: 14 }}>
			<FeatureList columns={2}>
				{#each worksToday as item (item.title)}
					<FeatureRow title={item.title} body={item.detail}>
						{#snippet icon()}
							<item.icon size={24} />
						{/snippet}
					</FeatureRow>
				{/each}
			</FeatureList>
		</div>
	</Section>

	<Section
		id="guides"
		heading="Choose your path"
		lead="Two ways to start depending on how you use Skyrim."
	>
		<div class="grid gap-6 lg:grid-cols-2">
			{#each roads as road, i (road.href)}
				<div use:reveal={{ y: 24, delay: i * 0.06 }}>
					<Card variant="feature" title={road.title} description={road.body}>
						{#snippet footer()}
							<Button href={resolve(road.href)} variant={i === 0 ? 'primary' : 'secondary'}>
								{road.action}
								{#snippet trailing()}
									<ArrowRight size={17} />
								{/snippet}
							</Button>
						{/snippet}
					</Card>
				</div>
			{/each}
		</div>
	</Section>

	<div class="sky text-base-content">
		<Section
			id="road"
			heading="The road ahead"
			lead="Gold waystones are built and in testing; the rest are planned."
		>
			{#snippet action()}
				<Link href={resolve('roadmap')} arrow>Full roadmap</Link>
			{/snippet}
			<ol
				class="m-0 grid list-none gap-6 p-0 sm:grid-cols-5 sm:gap-4 lg:gap-8"
				aria-label="Development phases"
			>
				{#each phases as phase, i (phase.name)}
					<li
						use:reveal={{ y: 12, duration: 0.25, delay: i * 0.05 }}
						class={['waystone relative', { built: phases[i + 1]?.state === 'acceptance' }]}
						style="--i: {i}"
					>
						<a
							href={`${resolve('roadmap')}?phase=${i + 1}#phases`}
							class="group flex min-h-12 items-start gap-6 pb-4 no-underline sm:flex-col sm:gap-0 sm:pr-2 sm:pb-0"
						>
							<span
								class="star relative z-10 {phase.state === 'acceptance' ? 'is-lit' : ''}"
								aria-hidden="true"
							></span>
							<span class="block space-y-2 text-balance sm:pt-6">
								<h3
									class="text-h3 leading-snug font-semibold text-balance group-hover:text-primary"
								>
									<span class="sr-only">Phase {i + 1}: </span>{phase.name}
								</h3>
								<span class="text-body block text-balance text-base-content/85">
									{phase.summary}
								</span>
								<Badge
									tone={phase.state === 'acceptance' ? 'acceptance' : 'planned'}
									uppercase={false}
									class="mt-1"
								>
									{phase.state === 'acceptance' ? 'In testing' : 'Planned'}
								</Badge>
							</span>
						</a>
					</li>
				{/each}
			</ol>
		</Section>
	</div>

	<div class="border-y border-base-300/60 bg-base-200/70 text-base-content">
		<Section id="principles" heading="Parity first">
			<div use:staggerReveal>
				<FeatureList columns={3}>
					{#each principles as item (item.title)}
						<FeatureRow title={item.title} body={item.body} />
					{/each}
				</FeatureList>
			</div>
		</Section>
	</div>

	<section id="community" aria-labelledby="community-heading" class="section-y wrap scroll-mt-4">
		<div class="grid items-stretch gap-8 lg:grid-cols-12">
			<div class="flex flex-col justify-between gap-4 lg:col-span-6">
				<div class="space-y-4">
					<SectionHeader
						id="community-heading"
						title="Built in the open"
						description="Converter fixes, rendering work, tests and documentation are welcome."
					/>
					<Prose>
						<p>
							You do not need a copy of Skyrim to contribute. Build and test with synthetic data,
							help with documentation, or join the conversation.
						</p>
					</Prose>
				</div>
				<div>
					<Button href={DISCORD_URL} target="_blank" variant="secondary" size="lg">
						{#snippet leading()}
							<DiscordIcon size={19} />
						{/snippet}
						Join the Discord
						{#snippet trailing()}
							<ArrowUpRight size={15} strokeWidth={1.75} aria-hidden="true" />
						{/snippet}
					</Button>
				</div>
			</div>
			<div class="lg:col-span-6 lg:self-end">
				<ul class="m-0 list-none border-t border-secondary/40 p-0">
					<li class="flex min-h-14 items-center border-b border-base-300 py-2">
						<Link href={GITHUB_URL} external>
							<span class="inline-flex items-center gap-2">
								<GithubIcon size={16} /> GitHub repository
							</span>
						</Link>
					</li>
					<li class="flex min-h-14 items-center border-b border-base-300 py-2">
						<Link href={CONTRIBUTING_URL} external>
							<span class="inline-flex items-center gap-2">
								<Hammer size={16} aria-hidden="true" /> Contributing guide
							</span>
						</Link>
					</li>

					<li class="flex min-h-14 items-center border-b border-secondary/40 py-2">
						<Link href={resolve('feedback')} arrow>Report mod compatibility or bugs</Link>
					</li>
				</ul>
				<div class="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2">
					<span class="text-small text-base-content/75">Follow updates</span>
					<ul class="m-0 flex list-none flex-wrap items-center gap-x-6 gap-y-2 p-0">
						<li>
							<Link href={YOUTUBE_URL} variant="muted" class="min-h-12" external>
								<span class="inline-flex items-center gap-2">
									<Play size={16} aria-hidden="true" /> YouTube
								</span>
							</Link>
						</li>
						<li>
							<Link href={INSTAGRAM_URL} variant="muted" class="min-h-12" external>
								<span class="inline-flex items-center gap-2">
									<Camera size={16} aria-hidden="true" /> Instagram
								</span>
							</Link>
						</li>
					</ul>
				</div>
			</div>
		</div>
	</section>
</main>

<style>
	.waystone:not(:last-child)::before {
		content: '';
		position: absolute;
		left: 1.25rem;
		top: 1.25rem;
		bottom: -1rem;
		border-left: 2px dashed var(--color-secondary);
		transform-origin: top;
	}
	.waystone.built:not(:last-child)::before {
		border-left: 3px solid var(--color-primary);
	}
	@media (min-width: 640px) {
		.waystone:not(:last-child)::before {
			left: 1.25rem;
			top: calc(1.45rem - 1px);
			bottom: auto;
			width: calc(100% + 1rem);
			border-left: 0 !important;
			border-top: 2px dashed var(--color-secondary);
			transform-origin: left;
		}
		.waystone.built:not(:last-child)::before {
			border-top: 3px solid var(--color-primary);
		}
	}
	@media (min-width: 1024px) {
		.waystone:not(:last-child)::before {
			width: calc(100% + 2rem);
		}
	}
	:global([data-theme='mudcrab-light']) .sky {
		background-color: var(--color-base-200);
		background-image: var(--tex-page);
		background-size: 512px;
	}
	.sky {
		background-color: var(--color-scrim);
		background-image:
			radial-gradient(1px 1px at 20% 30%, rgb(233 231 224 / 0.7), transparent),
			radial-gradient(1.5px 1.5px at 70% 65%, rgb(233 231 224 / 0.55), transparent),
			radial-gradient(1px 1px at 40% 80%, rgb(233 231 224 / 0.45), transparent),
			radial-gradient(1px 1px at 85% 15%, rgb(233 231 224 / 0.6), transparent),
			radial-gradient(1.5px 1.5px at 55% 12%, rgb(146 193 218 / 0.6), transparent),
			radial-gradient(ellipse 60% 45% at 30% 20%, rgb(52 85 122 / 0.55), transparent 70%),
			radial-gradient(ellipse 50% 40% at 80% 75%, rgb(74 125 156 / 0.28), transparent 70%);
		background-size:
			190px 170px,
			260px 230px,
			310px 290px,
			230px 260px,
			370px 310px,
			100% 100%,
			100% 100%;
	}
	.star {
		flex: 0 0 auto;
		width: 2.5rem;
		height: 2.5rem;
		margin-top: 0.2rem;
		border: 1px solid var(--color-info);
		background: var(--color-base-200);
		transform: rotate(45deg);
		box-shadow:
			0 0 0 5px var(--color-base-200),
			0 0 0 6px color-mix(in oklab, var(--color-secondary) 60%, transparent);
	}
	.star.is-lit {
		border-color: #fff2da;
		background: var(--color-primary);
		box-shadow:
			0 0 0 5px var(--color-base-200),
			0 0 0 6px var(--color-primary),
			0 0 28px 8px color-mix(in oklab, var(--color-primary) 55%, transparent);
	}
</style>
