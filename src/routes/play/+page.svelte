<script lang="ts">
	import { replaceState } from '$app/navigation';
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
	import {
		DURATION,
		EASE,
		holdHeight,
		prefersReducedMotion,
		reveal,
		staggerReveal
	} from '$lib/motion';
	import { DISCORD_URL, ENGINE_GUIDE_URL, ISSUES_URL, REQUIREMENTS_URL } from '$lib/site';
	import Accordion from '../../components/Accordion.svelte';
	import Button from '../../components/Button.svelte';
	import CodeBlock from '../../components/CodeBlock.svelte';
	import FeatureList from '../../components/FeatureList.svelte';
	import FeatureRow from '../../components/FeatureRow.svelte';
	import Figure from '../../components/Figure.svelte';
	import Link from '../../components/Link.svelte';
	import PageHero from '../../components/PageHero.svelte';
	import Prose from '../../components/Prose.svelte';
	import Section from '../../components/Section.svelte';
	import Seo from '../../components/Seo.svelte';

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
		replaceState(url, {});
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

{#snippet segs(
	list: Seg[]
)}{#each list as seg, i (i)}{#if typeof seg === 'string'}{seg}{:else if 'code' in seg}<code
				>{seg.code}</code
			>{:else}<Link href={seg.href} variant="inline" external>{seg.text}</Link
			>{/if}{/each}{/snippet}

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

{#snippet beforeNote()}
	<div data-probe="before-start-body">
		<Prose>
			<p>Mudcrab is built from source, so you need Rust tools (free). Three things come first:</p>
		</Prose>
	</div>
{/snippet}

{#snippet skipLauncher()}
	<div class="space-y-4">
		<Prose>
			<p>Start the engine directly on an existing asset pack.</p>
		</Prose>
		<CodeBlock code={directEngine} language="bash" filename="Direct engine" />
	</div>
{/snippet}

{#snippet troubleBody(answer: TSeg[])}
	<Prose>
		<p>
			{#each answer as seg, i (i)}{#if typeof seg === 'string'}{seg}{:else if 'code' in seg}<code
						>{seg.code}</code
					>{:else if 'key' in seg}<kbd class="kbd">{seg.key}</kbd>{:else}<Link href={seg.href}
						>{seg.text}</Link
					>{/if}{/each}
		</p>
	</Prose>
{/snippet}

<Seo
	title="Get started"
	description="Build Mudcrab from source, convert your Skyrim Special Edition install once, and walk the world. No copy of Skyrim? Use synthetic data."
	path="/play"
/>

<main id="main" tabindex="-1">
	<PageHero
		compact
		fx="torch"
		title="Get started"
		image="/images/path-play.webp"
		position="center 45%"
		mobilePosition="66% 60%"
	>
		<p>Build it, convert your game once, and walk the world.</p>
	</PageHero>

	<fieldset class="mt-4">
		<legend class="sr-only">Choose your path</legend>
		<div class="grid gap-3 md:grid-cols-2 md:gap-4">
			{#each choices as c (c.id)}
				<label
					data-theme="mudcrab"
					class="choice choice-{c.id} relative isolate flex h-full min-h-14 cursor-pointer items-center gap-3 overflow-hidden bg-base-200/70 px-4 py-2.5 pr-12 text-left text-base-content sm:px-5 sm:pr-12"
				>
					<input
						type="radio"
						name="source"
						class="sr-only"
						checked={source === c.id}
						onchange={() => selectSource(c.id)}
					/>
					<span class="block min-w-0 flex-1">
						<span class="text-lead block font-semibold text-base-content">
							{c.title}
						</span>
						<span class="text-body block text-base-content/85">{c.body}</span>
					</span>
					<span class="choice-tag" aria-hidden="true"></span>
				</label>
			{/each}
		</div>
		<p class="text-caption mt-2 text-base-content/75">
			Your choice only changes which commands are shown below.
		</p>
	</fieldset>

	<div class="mt-6 space-y-6">
		{#snippet stepList(items: Step[])}
			<ol class="quest-rail list-none space-y-6 p-0 sm:space-y-8">
				{#each items as step, i (step.title)}
					<li use:reveal={{ y: 12, duration: 0.26 }} class="grid gap-3">
						<div class="flex gap-4">
							<span
								class="diamond-marker mt-1 mr-1 !h-8 !w-8 !border-(--route) !bg-base-200"
								aria-hidden="true"
							>
								<span>{i + 1}</span>
							</span>
							<div>
								<h3 class="text-h3 text-base-content">{step.title}</h3>
								<p class="text-body mt-1">
									{step.body}
									{#if step.title === 'Start the launcher'}
										For Mod Organizer 2, see <Link href={resolve('/modding')} variant="inline"
											>modding</Link
										>.
									{/if}
								</p>
							</div>
						</div>
						{#if step.code}
							<div class="min-w-0 sm:pl-16">
								<CodeBlock code={step.code} language="bash" filename={step.filename} />
							</div>
						{/if}
					</li>
				{/each}
			</ol>
		{/snippet}
		<div use:holdHeight={source} class="min-w-0">
			<div bind:this={column}>
				<Section id="install" heading="Install and run" wrap={false}>
					<p class="text-body mb-4 text-base-content/90">
						Mudcrab is not playable as a full game yet:
						<Link href={resolve('/roadmap')} variant="inline" arrow>see what is planned</Link>.
					</p>
					<Accordion
						defaultValue="before"
						items={[
							{
								value: 'before',
								title: 'Before you start',
								subtitle: `${source === 'skyrim' ? 'Skyrim SE, ' : ''}Git, Rust tools and a C/C++ compiler`,
								snippet: beforeNote,
								probe: 'before-start'
							}
						]}
					/>

					<ul
						use:staggerReveal={{ selector: 'li', y: 12, scale: 1, step: 0.06, duration: 0.26 }}
						class="m-0 mt-6 grid list-none grid-cols-1 divide-y divide-base-300 border-y border-secondary/40 p-0 sm:grid-cols-3 sm:gap-4 sm:divide-y-0 sm:border-y-0"
						data-testid="prerequisite-cards"
					>
						{#each essentialRequirements as item (item.title)}
							<li
								class="flex items-start gap-3 py-3 sm:h-full sm:rounded-[var(--radius-md)] sm:border sm:border-secondary/40 sm:bg-base-200/70 sm:p-5"
							>
								<span class="mt-0.5 shrink-0 text-primary" aria-hidden="true">
									<item.icon size={20} />
								</span>
								<div class="min-w-0">
									<h3 class="text-h3 font-semibold text-base-content">{item.title}</h3>
									<p class="text-body mt-0.5 break-words text-base-content/90 sm:mt-1">
										{@render segs(item.detail)}
									</p>
								</div>
							</li>
						{/each}
					</ul>

					<div class="mt-4">
						<Accordion
							items={[{ value: 'more', title: 'More requirements', snippet: moreNeeds }]}
						/>
					</div>

					<div class="route route-{source} mt-8">
						<div data-testid="commands-skyrim" hidden={source !== 'skyrim'}>
							{@render stepList(steps)}
							<div use:reveal={{ y: 12, duration: 0.26 }} class="mt-6">
								<Accordion
									items={[{ value: 'skip', title: 'Skip the launcher', snippet: skipLauncher }]}
								/>
							</div>
						</div>
						<div data-testid="commands-synthetic" hidden={source !== 'synthetic'}>
							{@render stepList(syntheticSteps)}
						</div>
					</div>
				</Section>

				<Section id="controls" heading="In the world" wrap={false}>
					<div class="space-y-6">
						<div use:reveal={{ y: 12, duration: 0.26 }}>
							<Prose>
								<p>
									You start on foot, in first person. Press <kbd class="kbd">V</kbd> to switch between
									walking and flying.
								</p>
							</Prose>
						</div>

						<div
							use:staggerReveal={{ selector: 'li', y: 12, scale: 1, step: 0.06, duration: 0.26 }}
						>
							<FeatureList columns={2} class="md:grid-cols-1 lg:grid-cols-2">
								{#each options as row (row.action)}
									<FeatureRow title={row.action} body={row.effect}>
										{#snippet meta()}
											<code
												class="text-caption rounded-[var(--radius-sm)] border border-base-300 bg-base-200 px-2 py-0.5 text-base-content"
												>{row.usage}</code
											>
										{/snippet}
									</FeatureRow>
								{/each}
							</FeatureList>
						</div>

						<div use:reveal={{ y: 12, duration: 0.26 }}>
							<Link href={ENGINE_GUIDE_URL} external>Engine guide</Link>
						</div>
					</div>
				</Section>

				<Section id="trouble" heading="Troubleshooting" wrap={false} class="pb-0">
					<div
						use:staggerReveal={{ selector: '.accordion-item', y: 12, step: 0.06, duration: 0.26 }}
						class="space-y-6"
					>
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
						<div use:reveal={{ y: 12, duration: 0.26 }} class="flex flex-wrap items-center gap-6">
							<Button href={DISCORD_URL} target="_blank" variant="primary">Ask on Discord</Button>
						</div>
						<p use:reveal={{ y: 12, duration: 0.26 }} class="text-body">
							Report a problem: <Link href={ISSUES_URL} external>issue tracker</Link> or
							<Link href="/feedback">feedback form</Link>.
						</p>
					</div>
				</Section>
			</div>
		</div>
	</div>
</main>

<style>
	.choice {
		border: 1px solid color-mix(in oklab, var(--color-secondary) 45%, transparent);
		border-radius: var(--radius-sm);
		transition:
			scale 130ms var(--ease-standard),
			translate 160ms var(--ease-standard),
			box-shadow 220ms var(--ease-standard),
			border-color 220ms var(--ease-standard);
	}
	.choice-skyrim {
		--route: var(--color-primary);
	}
	.choice-synthetic {
		--route: var(--color-info);
	}
	@media (hover: hover) {
		.choice:hover {
			translate: 0 -2px;
		}
	}
	.choice:active {
		translate: 0 1px;
		scale: 0.975;
		box-shadow: inset 0 4px 18px rgb(0 0 0 / 0.65);
	}
	.choice:has(input:checked) {
		border-color: var(--color-primary);
	}
	.choice-tag {
		position: absolute;
		top: 0.75rem;
		right: 0.85rem;
		display: grid;
		place-items: center;
		width: 1.5rem;
		height: 1.5rem;
		border: 2px solid color-mix(in oklab, var(--color-primary) 65%, transparent);
		border-radius: var(--radius-pill);
	}
	.choice-tag::after {
		content: '';
		width: 0.45rem;
		height: 0.45rem;
		border-radius: var(--radius-pill);
		background: color-mix(in oklab, var(--color-primary) 55%, transparent);
	}
	.choice:has(input:checked) .choice-tag {
		background: var(--color-primary);
		border-color: var(--color-primary);
	}
	.choice:has(input:checked) .choice-tag::after {
		width: 0.35rem;
		height: 0.65rem;
		margin-top: -0.15rem;
		border-radius: 0;
		background: transparent;
		border: solid #080c12;
		border-width: 0 2px 2px 0;
		rotate: 45deg;
	}
	.choice:has(input:focus-visible) {
		outline: 2px solid var(--color-primary);
		outline-offset: 4px;
	}
	.route-skyrim {
		--route: var(--color-primary);
	}
	.route-synthetic {
		--route: var(--color-info);
	}
	.route .quest-rail::before {
		background: linear-gradient(var(--route), transparent);
	}
	@media (max-width: 639px) {
		.route .quest-rail::before {
			display: none;
		}
	}
</style>
