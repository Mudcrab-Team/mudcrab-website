<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { onMount, tick } from 'svelte';
	import Cpu from '@lucide/svelte/icons/cpu';
	import GitBranch from '@lucide/svelte/icons/git-branch';
	import HardDrive from '@lucide/svelte/icons/hard-drive';
	import Monitor from '@lucide/svelte/icons/monitor';
	import Mountain from '@lucide/svelte/icons/mountain';
	import Terminal from '@lucide/svelte/icons/terminal';
	import Wrench from '@lucide/svelte/icons/wrench';
	import { animate } from 'motion';
	import { buildResponsiveSrcset } from '#lib/images.ts';
	import {
		DURATION,
		EASE,
		holdHeight,
		prefersReducedMotion,
		reveal,
		staggerReveal
	} from '#lib/motion.ts';
	import { DISCORD_URL, ENGINE_GUIDE_URL, ISSUES_URL, REQUIREMENTS_URL } from '#lib/site.ts';
	import Accordion from '../../components/Accordion.svelte';
	import CodeBlock from '../../components/CodeBlock.svelte';
	import FeatureList from '../../components/FeatureList.svelte';
	import FeatureRow from '../../components/FeatureRow.svelte';
	import Link from '../../components/Link.svelte';
	import Prose from '../../components/Prose.svelte';
	import Seo from '../../components/Seo.svelte';

	const heroSrc = '/images/play-hero.webp';
	const heroSrcset = buildResponsiveSrcset(heroSrc);

	type Source = 'skyrim' | 'synthetic';
	const choices: { id: Source; title: string; body: string }[] = [
		{
			id: 'skyrim',
			title: 'I own Skyrim Special Edition',
			body: 'A launcher window converts your game and starts it.'
		},
		{
			id: 'synthetic',
			title: 'I do not have the game',
			body: 'Terminal only, with a small made-up test world.'
		}
	];
	const PLAY_SOURCE_KEY = 'mudcrab:play-source';
	let source = $state<Source>('skyrim');

	onMount(() => {
		const param = new URLSearchParams(location.search).get('source');
		if (param === 'synthetic' || param === 'skyrim') {
			source = param;
			sessionStorage.setItem(PLAY_SOURCE_KEY, param);
		} else {
			const saved = sessionStorage.getItem(PLAY_SOURCE_KEY);
			if (saved === 'synthetic' || saved === 'skyrim') source = saved;
		}
	});

	let column = $state<HTMLDivElement>();

	async function selectSource(next: Source) {
		const moving = column && !prefersReducedMotion();
		if (moving)
			await animate(column!, { opacity: 0, y: -10 }, { duration: DURATION.quick, ease: EASE });
		source = next;
		sessionStorage.setItem(PLAY_SOURCE_KEY, next);
		await tick();
		if (moving)
			animate(
				column!,
				{ opacity: [0, 1], y: [18, 0] },
				{ duration: DURATION.standard, ease: EASE }
			);
		const url = new URL(location.href);

		if (next === 'synthetic') url.searchParams.set('source', next);
		else url.searchParams.delete('source');

		goto(url, { shallow: true, replace: true });
	}

	const cloneAndBuild = `git clone https://github.com/Mudcrab-Team/mudcrab.git
cd mudcrab
cargo build --release --bin engine --bin launcher`;

	const runLauncher = `cargo run --release -p launcher`;

	const directEngine = `# Tamriel (form ID 60), cell (0, 0)
cargo run --release -p engine \\
  --bin engine -- \\
  --assets modern_assets

# A specific worldspace and cell
cargo run --release -p engine \\
  --bin engine -- \\
  --assets modern_assets \\
  --worldspace 60 \\
  --grid-x 5 --grid-y -2`;

	type Step = { title: string; body: string; code: string; filename: string };
	const steps: Step[] = [
		{
			title: 'Clone and build',
			body: 'The first build takes a while.',
			code: cloneAndBuild,
			filename: 'Build'
		},
		{
			title: 'Start the launcher',
			body: 'It finds a Steam install; otherwise drop your Skyrim Data folder onto the window.',
			code: runLauncher,
			filename: 'Launch'
		},
		{
			title: 'Convert, then play',
			body: 'Press Start. The first conversion takes a while. Then press PLAY MUDCRAB.',
			code: '',
			filename: ''
		}
	];

	const syntheticSteps: Step[] = [
		{
			title: 'Clone the repository',
			body: 'Get the source.',
			code: `git clone https://github.com/Mudcrab-Team/mudcrab.git
cd mudcrab`,
			filename: 'Clone'
		},
		{
			title: 'Generate and convert a synthetic world',
			body: 'Make a small test game and convert it. Takes a couple of minutes.',
			code: `cargo run -p dummy-content -- gen Data
cargo run -p converter --bin converter -- Data modern_assets`,
			filename: 'Generate and convert'
		},
		{
			title: 'Run the engine',
			body: 'Keep --worldspace 1: the test game has no Tamriel, the default.',
			code: `cargo run -p engine --bin engine -- --assets modern_assets --worldspace 1`,
			filename: 'Run'
		}
	];

	type Seg = string | { code: string } | { href: string; text: string };
	const requirements: {
		icon: typeof Cpu;
		title: string;
		detail: Seg[];
		group: 'required' | 'platform';
	}[] = [
		{
			icon: Mountain,
			title: 'Skyrim Special Edition',
			group: 'required',
			detail: [
				'A legally owned copy. Its Data folder, about 15 GB, is only read and never changed.'
			]
		},
		{
			icon: GitBranch,
			title: 'Git',
			group: 'required',
			detail: ['Downloads the source code.']
		},
		{
			icon: Terminal,
			title: 'Rust tools (toolchain)',
			group: 'required',
			detail: [
				'Install with ',
				{ href: 'https://rustup.rs', text: 'rustup' },
				'. The right version downloads on the first build.'
			]
		},
		{
			icon: Wrench,
			title: 'C and C++ compiler',
			group: 'required',
			detail: [
				'Windows: Visual Studio Build Tools. macOS: Xcode Command Line Tools. Linux: GCC or Clang.'
			]
		},
		{
			icon: Monitor,
			title: 'A modern graphics card',
			group: 'platform',
			detail: ['Vulkan, DirectX 12 or Metal, with support for BC compressed textures.']
		},
		{
			icon: HardDrive,
			title: '20 to 30 GB of free disk',
			group: 'platform',
			detail: [
				'For building the program; your converted game needs more on top. See ',
				{ href: REQUIREMENTS_URL, text: 'build and conversion requirements' },
				'.'
			]
		},
		{
			icon: Cpu,
			title: 'Linux system libraries',
			group: 'platform',
			detail: [
				'On Linux only, install Bevy ',
				{
					href: 'https://github.com/bevyengine/bevy/blob/main/docs/linux_dependencies.md',
					text: 'system dependencies'
				},
				', or with ',
				{ href: 'https://devenv.sh', text: 'devenv' },
				' run ',
				{ code: 'devenv shell' },
				' to provide them.'
			]
		}
	];

	const options = [
		{
			action: 'Switch between walking and noclip',
			usage: 'Press V, or run tcl',
			effect: 'Swaps between walking and flying freely. Also retries walking if it could not start.'
		},
		{
			action: 'Start in another worldspace',
			usage: '--worldspace <id>',
			effect: 'Defaults to Tamriel (form ID 60, 0x3c). Use 1 for the synthetic test world.'
		},
		{
			action: 'Start in another cell',
			usage: '--grid-x <cell> --grid-y <cell>',
			effect: 'Spawns at those exterior cell coordinates instead of (0, 0).'
		},
		{
			action: 'Use your Skyrim settings',
			usage: '--ini <path>',
			effect:
				'Reads view distance settings from your Skyrim INI file (uGridsToLoad and distant terrain).'
		},
		{
			action: 'See every option',
			usage: '--help',
			effect: 'Lists every other option, including performance measurement.'
		}
	];

	type TSeg = string | { code: string } | { key: string } | { href: string; text: string };
	const troubleshooting: { id: string; q: string; a: TSeg[] }[] = [
		{
			id: 'not-found',
			q: 'The launcher did not find my Skyrim install',
			a: [
				'Automatic detection covers Steam installs. For any other location, drop your Skyrim Data folder onto the launcher window before pressing Start.'
			]
		},
		{
			id: 'noclip',
			q: 'The engine started in noclip instead of walking',
			a: [
				'At startup the engine waits up to 30 seconds of game time for the ground to load. If it does not, or your starting spot is blocked, you fly freely (noclip) and the screen says why. Press ',
				{ key: 'V' },
				' or run ',
				{ code: 'tcl' },
				' to retry walking.'
			]
		},
		{
			id: 'slow-debug',
			q: 'The engine is slow while I test a code change',
			a: [
				'Debug builds are slow. Run ',
				{ code: 'cargo build --profile quick --bin engine' },
				' for an optimized build in about 40 seconds instead of 4 to 5 minutes. Use ',
				{ code: '--release' },
				' for anything you measure.'
			]
		},
		{
			id: 'gpu-encoder',
			q: 'Can conversion go faster?',
			a: [
				'Pass ',
				{ code: '--texture-encoder gpu' },
				" to the converter to encode textures on your GPU. On the author's machine this cut a full conversion from 28 minutes 8 seconds to 8 minutes 55 seconds. Distant terrain images already use the GPU by default."
			]
		},
		{
			id: 'repair-failed',
			q: 'A few assets failed to convert',
			a: [
				'You do not need to rebuild the whole pack. The converter ',
				{ code: 'repair-failed' },
				' command re-converts only what failed, writes a preview first, and publishes with a rollback journal. See the ',
				{ href: '/modding', text: 'modding page' },
				' for the exact commands.'
			]
		}
	];

	const shownRequirements = $derived(
		requirements.filter((r) => source === 'skyrim' || r.title !== 'Skyrim Special Edition')
	);
	const essentialRequirements = $derived(
		shownRequirements.filter((r) => r.group === 'required').slice(0, 3)
	);
	const extraRequirements = $derived(
		shownRequirements.filter((r) => !essentialRequirements.includes(r))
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

{#snippet segs(
	list: Seg[]
)}{#each list as seg, i (i)}{#if typeof seg === 'string'}{seg}{:else if 'code' in seg}<code
				class="nordic-inline-code"
			>
				{seg.code}
			</code>{:else}<Link href={seg.href} variant="inline" external>
				{seg.text}
			</Link>{/if}{/each}{/snippet}

{#snippet moreNeeds()}
	<FeatureList>
		{#each extraRequirements as item (item.title)}
			<FeatureRow title={item.title}>
				{#snippet icon()}<item.icon size={20} />{/snippet}
				<p>{@render segs(item.detail)}</p>
			</FeatureRow>
		{/each}
	</FeatureList>
{/snippet}

{#snippet skipLauncher()}
	<div class="space-y-4">
		<Prose>
			<p>Start the engine directly on an existing asset pack.</p>
		</Prose>
		<CodeBlock code={directEngine} language="bash" filename="Direct engine" nordic />
	</div>
{/snippet}

{#snippet troubleBody(answer: TSeg[])}
	<Prose>
		<p>
			{#each answer as seg, i (i)}{#if typeof seg === 'string'}{seg}{:else if 'code' in seg}<code
						class="nordic-inline-code"
					>
						{seg.code}
					</code>{:else if 'key' in seg}<kbd class="kbd">{seg.key}</kbd>{:else}<Link
						href={seg.href}
					>
						{seg.text}
					</Link>{/if}{/each}
		</p>
	</Prose>
{/snippet}

<Seo
	title="Get started"
	description="Build Mudcrab from source, convert your Skyrim Special Edition install once, and walk the world. No copy of Skyrim? Use synthetic data."
	path="/play"
/>

<main id="main" tabindex="-1" data-theme="mudcrab" class="play-page min-h-[100svh] text-[#e6ebf0]">
	<!-- Full-bleed dark Nordic mountain masthead -->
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
					height="500"
					fetchpriority="high"
					decoding="async"
					class="h-full w-full object-cover object-center"
				/>
			</picture>
			<div class="masthead-veil absolute inset-0"></div>
		</div>

		<div class="play-container">
			<h1 class="play-title">Get started</h1>
			<div class="play-rule mt-3.5" aria-hidden="true"></div>
			<p class="play-lead mt-3.5">Build it, convert your game once, and walk the world.</p>
		</div>
	</header>

	<!-- Main content column -->
	<div class="play-container pb-16">
		<!-- Path selector -->
		<fieldset class="mt-4">
			<legend class="sr-only">Choose your path</legend>
			<div class="grid gap-3.5 md:grid-cols-2 md:gap-4">
				{#each choices as c (c.id)}
					<label class={['choice-card', { 'is-active': source === c.id }]}>
						<input
							type="radio"
							name="source"
							class="sr-only"
							checked={source === c.id}
							onchange={() => selectSource(c.id)}
						/>
						<span class="choice-frame" aria-hidden="true">
							<span class="corner tl"></span>
							<span class="corner tr"></span>
							<span class="corner bl"></span>
							<span class="corner br"></span>
						</span>
						<span class="relative z-10 block min-w-0">
							<span class="choice-title flex items-center gap-2.5">
								{#if source === c.id}
									<span class="choice-diamond" aria-hidden="true"></span>
								{/if}
								<span>{c.title}</span>
							</span>
							<span class="choice-body mt-1.5 block">{c.body}</span>
						</span>
					</label>
				{/each}
			</div>
			<p class="choice-note mt-3 text-center">
				Your choice only changes which commands are shown below.
			</p>
		</fieldset>

		<!-- Steps & prerequisites -->
		<div use:holdHeight={source} class="mt-12 min-w-0">
			<div bind:this={column}>
				{#snippet stepList(items: Step[])}
					<ol class="step-rail m-0 list-none space-y-8 p-0">
						{#each items as step, i (step.title)}
							<li use:reveal={{ y: 12, duration: 0.26 }} class="step-item relative grid gap-4">
								<div class="flex items-start gap-5">
									<span class="step-diamond" aria-hidden="true">
										<span>{i + 1}</span>
									</span>
									<div class="min-w-0">
										<h3 class="step-title">{step.title}</h3>
										<p class="step-body mt-1">
											{step.body}
											{#if step.title === 'Start the launcher'}
												For Mod Organizer 2, see
												<Link href={resolve('modding')} variant="inline">modding</Link>.
											{/if}
										</p>
									</div>
								</div>
								{#if step.code}
									<div class="min-w-0 pl-0 sm:pl-14">
										<CodeBlock code={step.code} language="bash" filename={step.filename} nordic />
									</div>
								{/if}
							</li>
						{/each}
					</ol>
				{/snippet}

				<section id="install" aria-labelledby="install-heading">
					<div class="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
						<h2 id="install-heading" class="section-heading">Install and run</h2>
						<p class="section-aside">
							Mudcrab is not playable as a full game yet:
							<a href={resolve('roadmap')} class="aside-link">see what is planned &rarr;</a>
						</p>
					</div>

					<!-- Prerequisite cards -->
					<ul
						use:staggerReveal={{ selector: 'li', y: 12, scale: 1, duration: 0.26 }}
						class="m-0 mt-5 grid list-none grid-cols-1 gap-4 p-0 sm:grid-cols-3"
						data-testid="prerequisite-cards"
					>
						{#each essentialRequirements as item (item.title)}
							<li class="req-card relative">
								<span class="req-corners" aria-hidden="true">
									<span class="c tl"></span>
									<span class="c tr"></span>
									<span class="c bl"></span>
									<span class="c br"></span>
								</span>
								<div class="flex items-center gap-2.5 text-[#cfd6dd]">
									<item.icon size={18} strokeWidth={1.6} aria-hidden="true" />
									<h3 class="req-title">{item.title}</h3>
								</div>
								<p class="req-body mt-2">
									{@render segs(item.detail)}
								</p>
							</li>
						{/each}
					</ul>

					<!-- Steps -->
					<div class="mt-10">
						<div data-testid="commands-skyrim" hidden={source !== 'skyrim'}>
							{@render stepList(steps)}
							<div use:reveal={{ y: 12, duration: 0.26 }} class="mt-8 nordic-accordion">
								<Accordion
									items={[{ value: 'skip', title: 'Skip the launcher', snippet: skipLauncher }]}
								/>
							</div>
						</div>
						<div data-testid="commands-synthetic" hidden={source !== 'synthetic'}>
							{@render stepList(syntheticSteps)}
						</div>
					</div>

					<!-- More requirements disclosure (preserves probe hooks) -->
					<div class="mt-8 nordic-accordion">
						<Accordion
							items={[
								{
									value: 'more',
									title: 'More requirements',
									subtitle: 'Graphics card, disk space and Linux libraries',
									snippet: moreNeeds,
									probe: 'before-start'
								}
							]}
						/>
					</div>
				</section>

				<section id="controls" aria-labelledby="controls-heading" class="mt-16">
					<h2 id="controls-heading" class="section-heading">In the world</h2>
					<div class="mt-4 space-y-6">
						<p class="text-[0.95rem] text-[#b4bec8]">
							You start on foot, in first person. Press <kbd class="kbd">V</kbd> to switch between walking
							and flying.
						</p>
						<div use:staggerReveal={{ selector: 'li', y: 12, scale: 1, duration: 0.26 }}>
							<FeatureList columns={2} class="md:grid-cols-1 lg:grid-cols-2">
								{#each options as row (row.action)}
									<FeatureRow title={row.action} body={row.effect}>
										{#snippet meta()}
											<code class="nordic-inline-code">{row.usage}</code>
										{/snippet}
									</FeatureRow>
								{/each}
							</FeatureList>
						</div>
						<div>
							<Link href={ENGINE_GUIDE_URL} external>Engine guide</Link>
						</div>
					</div>
				</section>

				<section id="trouble" aria-labelledby="trouble-heading" class="mt-16">
					<h2 id="trouble-heading" class="section-heading">Troubleshooting</h2>
					<div class="mt-5 space-y-6 nordic-accordion">
						<Accordion
							type="multiple"
							items={troubleshooting.map((item) => ({
								value: item.id,
								title: item.q
							}))}
						>
							{#snippet contentSnippet(item)}
								{@const entry = troubleshooting.find((t) => t.id === item.value)}
								{#if entry}
									{@render troubleBody(entry.a)}
								{/if}
							{/snippet}
						</Accordion>
						<div class="flex flex-wrap items-center gap-6 pt-2">
							<a
								href={DISCORD_URL}
								target="_blank"
								rel="noopener noreferrer"
								class="nordic-cta"
							>
								Ask on Discord
							</a>
							<p class="text-sm text-[#9aa5b0]">
								Report a problem: <Link href={ISSUES_URL} external>issue tracker</Link> or
								<Link href="/feedback">feedback form</Link>.
							</p>
						</div>
					</div>
				</section>
			</div>
		</div>
	</div>

	<!-- Minimal Nordic footer bar -->
	<footer class="border-t border-white/10 bg-[#070a0d] py-5">
		<div class="play-container">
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
	.play-page {
		background-color: #070a0d;
	}

	.play-container {
		width: calc(100% - (var(--page-gutter) * 2));
		max-width: 62rem;
		margin-inline: auto;
	}

	/* Panoramic dark mountain masthead */
	.masthead-media {
		mask-image: linear-gradient(180deg, black 0%, black 72%, transparent 100%);
	}
	.masthead-veil {
		background:
			linear-gradient(180deg, rgb(7 10 13 / 0.35) 0%, rgb(7 10 13 / 0.55) 60%, #070a0d 100%),
			linear-gradient(90deg, rgb(7 10 13 / 0.65) 0%, rgb(7 10 13 / 0.25) 50%, rgb(7 10 13 / 0.5) 100%);
	}

	.play-title {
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

	.play-rule {
		height: 1px;
		background: linear-gradient(
			90deg,
			rgb(255 255 255 / 0.24) 0%,
			rgb(255 255 255 / 0.14) 70%,
			transparent 100%
		);
	}

	.play-lead {
		margin-bottom: 0;
		font-family: var(--font-body);
		font-size: clamp(1rem, 1.3vw, 1.1rem);
		font-weight: 400;
		color: #c2cbd4;
		text-shadow: 0 1px 12px rgb(0 0 0 / 0.85);
	}

	/* Path selector cards */
	.choice-card {
		position: relative;
		display: flex;
		align-items: center;
		min-height: 5.5rem;
		padding: 1.15rem 1.5rem;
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
	.choice-card:has(input:focus-visible) {
		outline: 2px solid #e6ebf0;
		outline-offset: 3px;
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
		width: 0.55rem;
		height: 0.55rem;
		background: #d5dde5;
		transform: rotate(45deg);
	}

	.choice-title {
		font-family: var(--font-body);
		font-size: 1.0625rem;
		font-weight: 600;
		color: #edf1f5;
	}
	.choice-body {
		font-family: var(--font-body);
		font-size: 0.9rem;
		color: #9ba6b1;
	}
	.choice-note {
		font-family: var(--font-body);
		font-size: 0.8125rem;
		color: #7f8a96;
	}

	/* Section headings */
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

	/* Prerequisite cards */
	.req-card {
		background: #0e1318;
		border: 1px solid #28333e;
		padding: 1.15rem 1.25rem;
	}
	.req-corners {
		pointer-events: none;
		position: absolute;
		inset: 0;
	}
	.req-corners .c {
		position: absolute;
		width: 6px;
		height: 6px;
		border: 1px solid #4d5b68;
	}
	.req-corners .tl {
		top: -1px;
		left: -1px;
		border-right: 0;
		border-bottom: 0;
	}
	.req-corners .tr {
		top: -1px;
		right: -1px;
		border-left: 0;
		border-bottom: 0;
	}
	.req-corners .bl {
		bottom: -1px;
		left: -1px;
		border-right: 0;
		border-top: 0;
	}
	.req-corners .br {
		bottom: -1px;
		right: -1px;
		border-left: 0;
		border-top: 0;
	}
	.req-title {
		margin: 0;
		font-family: var(--font-body);
		font-size: 0.96rem;
		font-weight: 600;
		color: #e6ebf0;
	}
	.req-body {
		margin-bottom: 0;
		font-size: 0.875rem;
		line-height: 1.5;
		color: #9ba6b1;
	}

	/* Step rail with hollow diamond marker */
	.step-rail {
		position: relative;
	}
	.step-rail::before {
		content: '';
		position: absolute;
		left: 1.05rem;
		top: 2.3rem;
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
		width: 2.1rem;
		height: 2.1rem;
		margin-top: 0.15rem;
		background: #070a0d;
		border: 1px solid rgb(208 218 228 / 0.52);
		transform: rotate(45deg);
		font-family: Georgia, serif;
		font-size: 0.95rem;
		color: #e5ebf0;
	}
	.step-diamond > span {
		transform: rotate(-45deg);
	}
	.step-title {
		margin: 0;
		font-family: Georgia, 'Liberation Serif', 'DejaVu Serif', 'Times New Roman', serif;
		font-size: 1.3rem;
		font-weight: 400;
		line-height: 1.25;
		color: #eef2f6;
	}
	.step-body {
		margin-bottom: 0;
		font-size: 0.9375rem;
		color: #9aa5b0;
	}

	.nordic-inline-code {
		padding: 0.1rem 0.35rem;
		border: 1px solid #2b3641;
		background: #10161d;
		color: #dce3ea;
		font-size: 0.85em;
	}

	.nordic-cta {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		min-height: 2.75rem;
		padding: 0.55rem 1.35rem;
		background: #e6ebf0;
		color: #11161c;
		border: 1px solid #d4dbe2;
		font-size: 0.9375rem;
		font-weight: 500;
		text-decoration: none;
		transition: background-color 150ms ease;
	}
	.nordic-cta:hover {
		background: #f5f8fa;
	}

	/* Restyle nested accordions to cold Nordic monochrome */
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

	@media (max-width: 639px) {
		.step-rail::before {
			display: none;
		}
	}
</style>
