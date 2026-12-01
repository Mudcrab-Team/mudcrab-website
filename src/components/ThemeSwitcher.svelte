<script lang="ts" module>
	type ThemeId = 'mudcrab' | 'frost';
	let sharedTheme = $state<ThemeId>('mudcrab');
</script>

<script lang="ts">
	import Moon from '@lucide/svelte/icons/moon';
	import Sun from '@lucide/svelte/icons/sun';
	import { animate } from 'motion';
	import { onMount } from 'svelte';
	import { prefersReducedMotion, SPRING_TACTILE } from '$lib/motion';

	const storageKey = 'mudcrab-theme';

	function readDocumentTheme(): ThemeId {
		return document.documentElement.getAttribute('data-theme') === 'frost' ? 'frost' : 'mudcrab';
	}

	function apply(next: ThemeId) {
		sharedTheme = next;
		document.documentElement.setAttribute('data-theme', next);
		try {
			localStorage.setItem(storageKey, next);
		} catch {
			// Ignore storage failures
		}
	}

	let iconWrap = $state<HTMLSpanElement | undefined>();

	function toggle() {
		const current = readDocumentTheme();
		apply(current === 'mudcrab' ? 'frost' : 'mudcrab');
		if (iconWrap && !prefersReducedMotion()) {
			animate(iconWrap, { rotate: [-30, 0], scale: [0.85, 1] }, SPRING_TACTILE);
		}
	}

	onMount(() => {
		sharedTheme = readDocumentTheme();
	});
</script>

<button
	type="button"
	class="btn btn-square btn-ghost text-current btn-sm"
	aria-label={sharedTheme === 'mudcrab'
		? 'Switch to Frost light theme'
		: 'Switch to Mudcrab dark theme'}
	title={sharedTheme === 'mudcrab' ? 'Switch to light theme' : 'Switch to dark theme'}
	onclick={toggle}
>
	<span
		bind:this={iconWrap}
		class="swap swap-rotate {sharedTheme === 'frost' ? 'swap-active' : ''}"
	>
		<Sun size={18} class="swap-on text-primary" aria-hidden="true" />
		<Moon size={18} class="swap-off text-primary" aria-hidden="true" />
	</span>
</button>
