<script lang="ts">
	import { onMount } from 'svelte';

	let { sections }: { sections: readonly { id: string; label: string; short: string }[] } =
		$props();

	let active = $state('');
	const current = $derived(
		Math.max(
			0,
			sections.findIndex((s) => s.id === active)
		)
	);
	// The last section whose top has passed under the header is current.
	$effect(() => {
		const update = () => {
			const passed = sections.filter(
				(s) => (document.getElementById(s.id)?.getBoundingClientRect().top ?? Infinity) < 220
			);
			active = passed.at(-1)?.id ?? '';
		};
		let frame = 0;
		const queue = () => {
			frame ||= requestAnimationFrame(() => {
				frame = 0;
				update();
			});
		};
		queue();
		window.addEventListener('scroll', queue, { passive: true });
		return () => {
			cancelAnimationFrame(frame);
			window.removeEventListener('scroll', queue);
		};
	});
</script>

<!-- Sticky jump bar -->
<nav
	aria-label="On this page"
	class="bleed sticky top-18 z-30 border-b border-secondary/50 bg-base-100/95 py-1 backdrop-blur-md"
>
	<div class="wrap flex flex-wrap items-center gap-x-4 gap-y-1">
		<span class="shrink-0 text-sm font-medium text-base-content/75">On this page:</span>
		<ul class="relative m-0 flex list-none flex-wrap items-center gap-x-6 gap-y-1 p-0">
			{#each sections as s, i (s.id)}
				<li class="relative min-w-0">
					<a
						href="#{s.id}"
						aria-current={i === current ? 'location' : undefined}
						class="text-caption inline-flex min-h-12 items-center border-b-[3px] px-1 leading-tight font-semibold tracking-[0.03em] no-underline transition-colors duration-150 hover:text-primary {i ===
						current
							? 'border-primary text-base-content'
							: 'border-transparent text-base-content/85'}"
					>
						<span class="whitespace-nowrap">{s.short}</span>
					</a>
				</li>
			{/each}
		</ul>
	</div>
</nav>
