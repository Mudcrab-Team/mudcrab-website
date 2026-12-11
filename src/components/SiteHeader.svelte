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
		actions
	}: { brand: Snippet; items?: NavItem[]; actions?: Snippet } = $props();

	let menuOpen = $state(false);
	let scrolled = $state(false);
	let toggleBtnEl = $state<HTMLElement | null>(null);
	let mobileMenuEl = $state<HTMLDivElement>();
	let wasMenuOpen = false;

	// At the top of a page the bar floats over dark key art, so it keeps the dark theme.
	const solid = $derived(scrolled || menuOpen);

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

<svelte:window onkeydown={handleKeydown} onscroll={updateScrollState} />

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
	class="fixed inset-x-0 top-0 z-40 border-b text-base-content {solid
		? 'border-secondary/40 bg-base-100/95 backdrop-blur-md'
		: 'border-transparent bg-gradient-to-b from-(--color-scrim)/90 to-transparent'}"
>
	<div class="wrap navbar min-h-18 gap-4 px-0">
		<div class="navbar-start w-auto flex-1">
			{@render brand()}
		</div>

		<nav class="navbar-center hidden lg:flex" aria-label="Main navigation">
			<ul class="compass">
				{#each items as item (item.href)}
					<li>
						<a href={item.href} aria-current={item.active ? 'page' : undefined}>{item.label}</a>
					</li>
				{/each}
			</ul>
		</nav>

		<div class="navbar-end w-auto flex-1 gap-1">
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
</style>
