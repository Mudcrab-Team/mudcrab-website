<script lang="ts">
	import { rise } from '#lib/motion.ts';
	import Mist from './Mist.svelte';

	let { path }: { path: string } = $props();

	// Each tip restates a documented behaviour from the Mudcrab repository.
	const tips = [
		'The converter only reads your Data folder. It never writes into it.',
		'No copy of Skyrim? A small synthetic world can be generated to try the whole pipeline.',
		'Convert once. Later runs reuse the assets that have not changed.',
		'Load doors fade through black while the destination loads.',
		'A failed asset can be repaired without rebuilding the world.',
		'If the engine cannot start you on foot, it lets you fly and tells you why.',
		'A roadmap phase marked in testing is built and is being checked against its specification.'
	];
	const start: Record<string, number> = {
		'/play': 0,
		'/modding': 4,
		'/roadmap': 6,
		'/releases': 2
	};

	let offset = $state(0);
	const index = $derived(((start[path] ?? 0) + offset) % tips.length);
</script>

<!-- Loading-screen tip: mist, one line of advice, and a way to turn the page -->
<aside
	class="material relative overflow-hidden py-4 text-center text-base-content sm:py-8"
	aria-label="Tip"
>
	<Mist />
	<div class="wrap relative">
		<div aria-hidden="true"><div class="rule-diamond"><span></span></div></div>
		<button
			type="button"
			class="mx-auto block min-h-20 max-w-[60ch] cursor-pointer rounded-sm px-4 py-2 hover:bg-secondary/15 active:bg-secondary/30 max-sm:text-left sm:mt-2"
			onclick={() => offset++}
		>
			<span class="grid" aria-live="polite">
				{#key index}
					<span
						in:rise={{ y: 8, duration: 360, delay: 120 }}
						out:rise={{ y: -6, duration: 160 }}
						class="col-start-1 row-start-1 block text-xl leading-snug text-balance sm:text-2xl"
					>
						{tips[index]}
					</span>
				{/key}
			</span>
			<span
				class="mt-2 inline-flex min-h-12 items-center text-base text-base-content underline decoration-secondary/60 underline-offset-4"
			>
				Show another tip
			</span>
		</button>
	</div>
</aside>
