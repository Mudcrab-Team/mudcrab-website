<script lang="ts">
	import Menu from '@lucide/svelte/icons/menu';
	import X from '@lucide/svelte/icons/x';
	import type { Snippet } from 'svelte';
	import { fade } from 'svelte/transition';
	import { page } from '$app/state';
	import { rise } from '#lib/motion.ts';
	import { DISCORD_URL, GITHUB_URL } from '#lib/site.ts';
	import Button from './Button.svelte';
	import DiscordIcon from './icons/DiscordIcon.svelte';
	import GithubIcon from './icons/GithubIcon.svelte';

	type NavItem = { label: string; href: string; active?: boolean };

	let {
		brand,
		items = [],
		actions,
		hero = false
	}: { brand: Snippet; items?: NavItem[]; actions?: Snippet; hero?: boolean } = $props();

	let menuOpen = $state(false);
	let scrolled = $state(false);
	let toggleBtnEl = $state<HTMLElement | null>(null);
	let mobileMenuEl = $state<HTMLDivElement>();
	let heroNavEl = $state<HTMLUListElement>();
	let indicatorX = $state(0);
	let indicatorW = $state(0);
	let indicatorVisible = $state(false);
	let indicatorReady = $state(false);
	let wasMenuOpen = false;

	function updateIndicator() {
		if (!heroNavEl) return;
		const activeLink = heroNavEl.querySelector<HTMLAnchorElement>('a[aria-current="page"]');
		if (!activeLink) {
			indicatorVisible = false;
			return;
		}
		const navRect = heroNavEl.getBoundingClientRect();
		const linkRect = activeLink.getBoundingClientRect();
		indicatorX = linkRect.left - navRect.left - 4;
		indicatorW = linkRect.width + 8;
		indicatorVisible = true;
		if (!indicatorReady) {
			requestAnimationFrame(() => {
				indicatorReady = true;
			});
		}
	}

	// At the top of a page the bar floats over dark key art, so it keeps the dark theme.
	const solid = $derived(scrolled || menuOpen);
	const heroTop = $derived(hero && !solid);

	function updateScrollState() {
		scrolled = window.scrollY > 12;
	}

	function getMenuFocusables(): HTMLElement[] {
		const drawerItems = mobileMenuEl
			? Array.from(
					mobileMenuEl.querySelectorAll<HTMLElement>(
						'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
					)
				).filter((el) => el.getClientRects().length > 0)
			: [];
		return toggleBtnEl ? [toggleBtnEl, ...drawerItems] : drawerItems;
	}

	function handleKeydown(event: KeyboardEvent) {
		if (!menuOpen) return;

		if (event.key === 'Escape') {
			event.preventDefault();
			menuOpen = false;
			return;
		}

		if (event.key !== 'Tab') return;

		const focusables = getMenuFocusables();
		if (focusables.length === 0) return;

		event.preventDefault();
		const active = document.activeElement as HTMLElement | null;
		const index = active ? focusables.indexOf(active) : -1;

		if (index === -1) {
			(event.shiftKey ? focusables[focusables.length - 1] : focusables[0]).focus();
			return;
		}

		const nextIndex = event.shiftKey
			? (index - 1 + focusables.length) % focusables.length
			: (index + 1) % focusables.length;
		focusables[nextIndex].focus();
	}

	$effect(() => {
		updateScrollState();
	});

	$effect(() => {
		// Re-measure whenever the active route or nav items change.
		void page.url.pathname;
		void items;
		void hero;
		updateIndicator();
	});

	// The page behind the open menu stays put, and focus moves into / back to the trigger.
	$effect(() => {
		document.documentElement.style.overflow = menuOpen ? 'hidden' : '';

		if (menuOpen && !wasMenuOpen) {
			const firstLink = mobileMenuEl?.querySelector<HTMLAnchorElement>('a[href]');
			firstLink?.focus();
		} else if (!menuOpen && wasMenuOpen) {
			toggleBtnEl?.focus();
		}
		wasMenuOpen = menuOpen;
	});
</script>

<svelte:window onkeydown={handleKeydown} onscroll={updateScrollState} onresize={updateIndicator} />

{#if menuOpen}
	<button
		type="button"
		transition:fade={{ duration: 180 }}
		tabindex="-1"
		aria-label="Dismiss menu"
		class="fixed inset-0 z-30 cursor-default bg-black/70 backdrop-blur-sm lg:hidden"
		onclick={() => (menuOpen = false)}
	></button>
{/if}

<header
	data-site-header
	data-theme={solid ? undefined : 'mudcrab'}
	class="site-header fixed inset-x-0 top-0 z-40 border-b text-base-content {heroTop
		? 'hero-bar border-white/15 bg-[#0e1318]/45 backdrop-blur-md'
		: solid
			? 'border-secondary/40 bg-base-100/95 backdrop-blur-md'
			: 'border-transparent bg-gradient-to-b from-(--color-scrim)/90 to-transparent'}"
>
	<div class="wrap navbar min-h-18 gap-4 px-0">
		<div class="navbar-start w-auto flex-1">
			{@render brand()}
		</div>

		<nav class="navbar-center hidden lg:flex" aria-label="Main navigation">
			{#if hero}
				<ul bind:this={heroNavEl} class="hero-nav">
					{#each items as item (item.href)}
						<li>
							<a href={item.href} aria-current={item.active ? 'page' : undefined}>{item.label}</a>
						</li>
					{/each}
					<li
						class={['nav-indicator', { 'is-visible': indicatorVisible, 'is-ready': indicatorReady }]}
						style="transform: translateX({indicatorX}px); width: {indicatorW}px"
						aria-hidden="true"
					></li>
				</ul>
			{:else}
				<ul class="compass">
					{#each items as item (item.href)}
						<li>
							<a href={item.href} aria-current={item.active ? 'page' : undefined}>{item.label}</a>
						</li>
					{/each}
				</ul>
			{/if}
		</nav>

		<div class="navbar-end w-auto flex-1 gap-1 {hero ? 'sm:gap-5' : ''}">
			{#if hero}
				<a
					href={GITHUB_URL}
					target="_blank"
					rel="noopener noreferrer"
					class="hero-ext hidden items-center gap-2 text-[0.9375rem] font-normal text-[#cfd5db] no-underline transition-colors hover:text-white sm:inline-flex"
				>
					<GithubIcon size={17} />
					<span>GitHub</span>
				</a>
				<a
					href={DISCORD_URL}
					target="_blank"
					rel="noopener noreferrer"
					class="hero-ext hidden items-center gap-2 text-[0.9375rem] font-normal text-[#cfd5db] no-underline transition-colors hover:text-white sm:inline-flex"
				>
					<DiscordIcon size={17} />
					<span>Discord</span>
				</a>
			{:else}
				<span class="hidden sm:inline-flex">
					<Button
						variant="ghost"
						iconOnly
						href={GITHUB_URL}
						target="_blank"
						label="Mudcrab on GitHub (opens in new tab)"
						class="text-current"
					>
						<GithubIcon size={19} />
					</Button>
				</span>
				<span class="hidden sm:inline-flex">
					<Button
						variant="ghost"
						iconOnly
						href={DISCORD_URL}
						target="_blank"
						label="Mudcrab Discord server (opens in new tab)"
						class="text-current"
					>
						<DiscordIcon size={19} />
					</Button>
				</span>
				{#if actions}{@render actions()}{/if}
			{/if}
			<span class="lg:hidden">
				<Button
					bind:ref={toggleBtnEl}
					variant="ghost"
					iconOnly
					class="text-current"
					label={menuOpen ? 'Close menu' : 'Open menu'}
					aria-expanded={menuOpen}
					aria-controls="mobile-site-menu"
					onclick={() => (menuOpen = !menuOpen)}
				>
					{#if menuOpen}<X size={22} aria-hidden="true" />{:else}<Menu
							size={22}
							aria-hidden="true"
						/>{/if}
				</Button>
			</span>
		</div>
	</div>

	{#if menuOpen}
		<div
			bind:this={mobileMenuEl}
			id="mobile-site-menu"
			transition:rise={{ y: -10, duration: 220 }}
			class="material max-h-[calc(100dvh-4.5rem)] overflow-y-auto border-y-4 border-double border-secondary/60 pb-4 shadow-2xl lg:hidden"
		>
			<nav aria-label="Mobile navigation">
				<ul class="m-0 list-none divide-y divide-base-300 p-0">
					{#each [{ label: 'Home', href: '/', active: page.url.pathname === '/' }, ...items] as item (item.href)}
						<li>
							<a
								href={item.href}
								aria-current={item.active ? 'location' : undefined}
								class="select-row text-h3 block py-3.5 text-center font-display font-semibold tracking-[0.1em] uppercase no-underline"
								onclick={() => (menuOpen = false)}
							>
								{item.label}
							</a>
						</li>
					{/each}
				</ul>
			</nav>
			<div class="mt-3 flex justify-center gap-2 sm:hidden">
				<Button
					variant="ghost"
					iconOnly
					href={GITHUB_URL}
					target="_blank"
					label="Mudcrab on GitHub (opens in new tab)"
					class="text-current"
				>
					<GithubIcon size={20} />
				</Button>
				<Button
					variant="ghost"
					iconOnly
					href={DISCORD_URL}
					target="_blank"
					label="Mudcrab Discord server (opens in new tab)"
					class="text-current"
				>
					<DiscordIcon size={20} />
				</Button>
			</div>
		</div>
	{/if}
</header>

<style>
	/* Compass strip: two tapered rules and a marker over the current heading */
	.compass {
		position: relative;
		display: flex;
		isolation: isolate;
		margin: 0;
		padding: 0 2rem;
		list-style: none;
	}
	.compass::before {
		content: '';
		position: absolute;
		inset: 0;
		z-index: -1;
		border-block: 1px solid color-mix(in oklab, var(--color-base-content) 35%, transparent);
		mask: linear-gradient(90deg, transparent, black 25%, black 75%, transparent);
	}
	.compass a {
		position: relative;
		display: flex;
		align-items: center;
		min-height: 3rem;
		padding: 0.75rem 1.15rem;
		font-family: var(--font-display);
		font-size: var(--text-caption);
		font-weight: 600;
		letter-spacing: 0.14em;
		text-transform: uppercase;
		text-decoration: none;
		white-space: nowrap;
		transition: color 160ms var(--ease-standard);
	}
	.compass a::before {
		content: '';
		position: absolute;
		top: -0.35rem;
		left: 50%;
		width: 0.6rem;
		height: 0.6rem;
		background: var(--color-primary);
		transform: translateX(-50%) rotate(45deg) scale(0);
		transition: transform 160ms var(--ease-standard);
	}
	.compass a[aria-current='page'] {
		color: var(--color-primary);
	}

	@media (hover: hover) {
		.compass a:hover {
			color: var(--color-primary);
		}
	}
	.compass a[aria-current='page']::before {
		transform: translateX(-50%) rotate(45deg) scale(1);
	}

	@media (hover: hover) {
		.compass a:hover::before {
			transform: translateX(-50%) rotate(45deg) scale(1);
		}
	}

	.site-header {
		transition:
			background-color 220ms cubic-bezier(0.22, 1, 0.36, 1),
			border-color 220ms cubic-bezier(0.22, 1, 0.36, 1);
	}

	/* Clean minimal horizontal nav with gliding active indicator */
	.hero-nav {
		position: relative;
		display: flex;
		align-items: center;
		gap: 2.25rem;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.hero-nav a {
		position: relative;
		display: inline-flex;
		align-items: center;
		min-height: 2.75rem;
		font-family: var(--font-body);
		font-size: 0.9375rem;
		font-weight: 400;
		letter-spacing: 0.02em;
		color: #cbd2d9;
		text-decoration: none;
		white-space: nowrap;
		transition:
			color 150ms ease-out,
			transform 150ms ease-out;
	}
	.hero-nav a:not(:disabled):active {
		transform: scale(0.96);
	}
	.hero-nav a[aria-current='page'],
	.hero-nav a:hover {
		color: #ffffff;
	}
	.nav-indicator {
		position: absolute;
		left: 0;
		bottom: -0.78rem;
		height: 1px;
		background: rgb(230 236 242 / 0.72);
		opacity: 0;
		pointer-events: none;
	}
	.nav-indicator::before {
		content: '';
		position: absolute;
		left: 50%;
		top: -3px;
		width: 7px;
		height: 7px;
		background: #141a21;
		border: 1px solid rgb(230 236 242 / 0.88);
		transform: translateX(-50%) rotate(45deg);
		z-index: 1;
	}
	.nav-indicator.is-visible {
		opacity: 1;
	}
	.nav-indicator.is-ready {
		transition:
			transform 320ms cubic-bezier(0.22, 1, 0.36, 1),
			width 320ms cubic-bezier(0.22, 1, 0.36, 1),
			opacity 180ms ease-out;
	}
	.hero-bar {
		box-shadow: inset 0 1px 0 rgb(255 255 255 / 0.1);
	}
</style>
