<script lang="ts" module>
	type ThemeId = 'mudcrab' | 'mudcrab-light';
	let sharedTheme = $state<ThemeId>('mudcrab');
</script>

<script lang="ts">
	import Moon from '@lucide/svelte/icons/moon';
	import Sun from '@lucide/svelte/icons/sun';
	import { animate } from 'motion';
	import { onMount } from 'svelte';
	import { prefersReducedMotion, SPRING_TACTILE } from '#lib/motion.ts';
	import Button from './Button.svelte';

	const storageKey = 'mudcrab-theme';

	function readDocumentTheme(): ThemeId {
		return document.documentElement.getAttribute('data-theme') === 'mudcrab-light'
			? 'mudcrab-light'
			: 'mudcrab';
	}

	function apply(next: ThemeId) {
		sharedTheme = next;
		const root = document.documentElement;
		// Without this every colour transition fires at once and the switch smears.
		root.setAttribute('data-theme-switching', '');
		root.setAttribute('data-theme', next);
		void getComputedStyle(root).color;
		requestAnimationFrame(() => root.removeAttribute('data-theme-switching'));
		try {
			localStorage.setItem(storageKey, next);
		} catch {
			// Ignore storage failures
		}
	}

	let iconWrap = $state<HTMLSpanElement | undefined>();

	function toggle() {
		const current = readDocumentTheme();
		apply(current === 'mudcrab' ? 'mudcrab-light' : 'mudcrab');
		if (iconWrap && !prefersReducedMotion()) {
			animate(iconWrap, { rotate: [-30, 0], scale: [0.85, 1] }, SPRING_TACTILE);
		}
	}

	onMount(() => {
		sharedTheme = readDocumentTheme();
	});
</script>

<Button
	variant="ghost"
	iconOnly
	class="text-current"
	label={sharedTheme === 'mudcrab' ? 'Switch to light theme' : 'Switch to dark theme'}
	title={sharedTheme === 'mudcrab' ? 'Switch to light theme' : 'Switch to dark theme'}
	onclick={toggle}
>
	<span bind:this={iconWrap} class="inline-flex items-center justify-center">
		{#if sharedTheme === 'mudcrab-light'}
			<Moon size={18} aria-hidden="true" />
		{:else}
			<Sun size={18} aria-hidden="true" />
		{/if}
	</span>
</Button>
