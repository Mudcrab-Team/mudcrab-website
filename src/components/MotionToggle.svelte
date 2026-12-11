<script lang="ts">
	import { onMount } from 'svelte';
	import Button from './Button.svelte';

	const storageKey = 'mudcrab-motion';
	let paused = $state(false);

	onMount(() => {
		paused = document.documentElement.getAttribute('data-motion') === 'paused';
	});

	function toggle() {
		paused = !paused;
		if (paused) document.documentElement.setAttribute('data-motion', 'paused');
		else document.documentElement.removeAttribute('data-motion');
		try {
			if (paused) localStorage.setItem(storageKey, 'paused');
			else localStorage.removeItem(storageKey);
		} catch {
			// Ignore storage failures
		}
	}
</script>

<!-- WCAG 2.2.2: the looping background effects run longer than five seconds, so they can be paused. -->
<Button variant="ghost" size="sm" aria-pressed={paused} onclick={toggle}>Pause animations</Button>
