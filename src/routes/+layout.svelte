<script lang="ts">
	import './layout.css';
	import { page } from '$app/state';
	import favicon from '$lib/assets/favicon.svg';
	import Logo from '../components/Logo.svelte';
	import BrandMark from '../components/BrandMark.svelte';
	import SiteHeader from '../components/SiteHeader.svelte';
	import ThemeSwitcher from '../components/ThemeSwitcher.svelte';
	import PageShell from '../components/PageShell.svelte';
	import SiteFooter from '../components/SiteFooter.svelte';

	let { children } = $props();
	const navigation = $derived([
		{ label: 'Home', href: '/', active: page.url.pathname === '/' },
		{ label: 'Releases', href: '/releases', active: page.url.pathname === '/releases' },
		{ label: 'Roadmap', href: '/roadmap', active: page.url.pathname === '/roadmap' },
		{ label: 'Components', href: '/components', active: page.url.pathname === '/components' }
	]);
</script>

<svelte:head><link rel="icon" href={favicon} /></svelte:head>

<header class="z-10 fixed top-0 w-full">
    <nav class="navbar bg-base-300/20 px-6 shadow-sm">
      <div class="flex flex-row gap-x-4 items-center flex-1">
          <Logo/>
          <span class="font-serif font-bold uppercase">
              Mudcrab
          </span>
      </div>
      <div class="flex-none">
        <ul class="menu menu-horizontal px-1">
         {#each navigation as {href, active, label} (href)}
             <li class={['underline-offset-4',active ? 'underline' : '']}>
                <a {href}>{label}</a>
             </li>
         {/each}
        </ul>
      </div>
    </nav>
</header>

<main class="min-h-dvh">
	{@render children()}
</main>

<SiteFooter />
