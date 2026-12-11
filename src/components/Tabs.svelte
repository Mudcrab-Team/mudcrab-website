<script lang="ts">
	import { untrack, type Snippet } from 'svelte';
	import { Tabs } from 'bits-ui';

	export type TabItem = {
		value: string;
		label: string;
		content?: string;
		snippet?: Snippet;
		disabled?: boolean;
	};

	let {
		items,
		value = $bindable<string | undefined>(undefined),
		orientation = 'horizontal',
		variant = 'underline',
		activation = 'automatic',
		disabled = false,
		class: className = '',
		contentSnippet,
		tabSnippet,
		aside
	}: {
		items: TabItem[];
		value?: string;
		orientation?: 'horizontal' | 'vertical';
		variant?: 'underline' | 'segmented';
		activation?: 'automatic' | 'manual';
		disabled?: boolean;
		class?: string;
		contentSnippet?: Snippet<[TabItem]>;
		tabSnippet?: Snippet<[TabItem]>;
		aside?: Snippet;
	} = $props();

	let internalValue = $state(untrack(() => items[0]?.value ?? ''));
	const activeValue = $derived(value ?? internalValue);
	let stageEl = $state<HTMLDivElement | null>(null);
	let minStageHeight = $state(0);

	function lockStageHeight() {
		if (!stageEl) return;
		const h = stageEl.scrollHeight;
		if (h > minStageHeight) minStageHeight = h;
	}

	function handleListKeydown(e: KeyboardEvent) {
		if (orientation !== 'vertical') return;
		if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
		const enabled = items.filter((item) => !item.disabled);
		if (enabled.length < 2) return;
		const idx = enabled.findIndex((item) => item.value === activeValue);
		if (idx === -1) return;
		const delta = e.key === 'ArrowRight' ? 1 : -1;
		const next = enabled[(idx + delta + enabled.length) % enabled.length];
		e.preventDefault();
		lockStageHeight();
		internalValue = next.value;
		value = next.value;
		const list = e.currentTarget as HTMLElement | null;
		const targetBtn = list?.querySelector<HTMLButtonElement>(
			`[data-value="${CSS.escape(next.value)}"]`
		);
		targetBtn?.focus();
	}
</script>

<Tabs.Root
	value={activeValue}
	onValueChange={(next) => {
		lockStageHeight();
		internalValue = next;
		value = next;
	}}
	{orientation}
	activationMode={activation}
	{disabled}
	class={['tabs', orientation, `tabs-${variant}`, aside ? 'has-aside' : '', className]
		.filter(Boolean)
		.join(' ')}
>
	<Tabs.List class="tabs-list" onkeydown={handleListKeydown}>
		{#each items as item (item.value)}
			<Tabs.Trigger class="tabs-trigger" value={item.value} disabled={item.disabled}>
				{#if tabSnippet}
					{@render tabSnippet(item)}
				{:else}
					{item.label}
				{/if}
			</Tabs.Trigger>
		{/each}
	</Tabs.List>

	<div
		bind:this={stageEl}
		class="tabs-stage"
		style:min-height={minStageHeight > 0 ? `${minStageHeight}px` : undefined}
	>
		<div class="tabs-stage-grid">
			{#each items as item (item.value)}
				{@const isActive = activeValue === item.value}
				<Tabs.Content class="tabs-content" value={item.value}>
					{#snippet child({ props })}
						<div
							{...props}
							hidden={undefined}
							inert={!isActive || undefined}
							aria-hidden={!isActive || undefined}
						>
							<div class="tabs-panel">
								{#if item.snippet}
									{@render item.snippet()}
								{:else if contentSnippet}
									{@render contentSnippet(item)}
								{:else if item.content}
									{item.content}
								{/if}
							</div>
						</div>
					{/snippet}
				</Tabs.Content>
			{/each}
		</div>
	</div>

	{#if aside}
		<div class="tabs-aside">
			{@render aside()}
		</div>
	{/if}
</Tabs.Root>

<style>
	:global(.tabs) {
		display: grid;
		gap: 1.25rem;
	}
	:global(.tabs.vertical) {
		grid-template-columns: minmax(11rem, 0.35fr) minmax(0, 1fr);
		align-items: start;
		gap: 1.5rem;
	}
	:global(.tabs.vertical.has-aside) {
		grid-template-columns: minmax(13rem, 250px) minmax(0, 1fr) minmax(13rem, 280px);
	}
	:global(.tabs-list) {
		display: flex;
		gap: 0.25rem;
		border-bottom: 1px solid var(--color-border);
		overflow-x: auto;
		overflow-y: hidden;
		scroll-snap-type: x proximity;
		scrollbar-width: none;
	}
	:global(.tabs-list::-webkit-scrollbar) {
		display: none;
	}
	:global(.tabs.vertical .tabs-list) {
		display: grid;
		border-right: 1px solid var(--color-border);
		border-bottom: 0;
		overflow-x: visible;
	}
	:global(.tabs-trigger) {
		position: relative;
		flex: 0 0 auto;
		scroll-snap-align: start;
		min-height: 3rem;
		padding: 0.75rem 1rem;
		border: 0;
		outline: none;
		background: transparent;
		color: var(--color-text-muted);
		font: 600 0.875rem var(--font-body);
		letter-spacing: 0.03em;
		text-transform: none;
		white-space: nowrap;
		cursor: pointer;
		transition: color var(--duration-normal) var(--ease-standard);
	}
	:global(.tabs-trigger::after) {
		position: absolute;
		right: 0.9rem;
		bottom: -1px;
		left: 0.9rem;
		height: 2px;
		background: transparent;
		content: '';
		transition: background var(--duration-normal) var(--ease-standard);
	}
	:global(.tabs-trigger[data-state='active']) {
		color: var(--color-text);
	}

	@media (hover: hover) {
		:global(.tabs-trigger:hover:not(:disabled)) {
			color: var(--color-text);
		}
	}
	:global(.tabs.tabs-segmented .tabs-list) {
		display: inline-flex;
		flex-wrap: nowrap;
		width: fit-content;
		max-width: 100%;
		overflow-x: auto;
		overflow-y: hidden;
		scroll-snap-type: x proximity;
		scrollbar-width: none;
		gap: 0.25rem;
		padding: 0.25rem;
		border: 1px solid var(--color-border);
		border-radius: var(--radius-sm);
		background: var(--color-surface);
	}
	:global(.tabs.tabs-segmented .tabs-trigger) {
		border-radius: var(--radius-sm);
	}
	:global(.tabs.tabs-segmented .tabs-trigger::after) {
		display: none;
	}
	:global(.tabs.tabs-segmented .tabs-trigger[data-state='active']) {
		background: var(--color-surface-hover);
		color: var(--color-text);
		box-shadow: inset 0 0 0 1px var(--color-border-strong);
	}
	:global(.tabs-trigger[data-state='active']::after) {
		background: var(--color-interactive);
	}
	:global(.tabs-trigger:focus-visible) {
		color: var(--color-interactive);
		box-shadow: var(--focus-ring);
	}
	:global(.tabs-trigger:disabled) {
		cursor: not-allowed;
		opacity: 0.45;
	}
	:global(.tabs.vertical .tabs-trigger) {
		text-align: left;
	}
	:global(.tabs.vertical .tabs-trigger::after) {
		top: 0;
		right: -1px;
		bottom: 0;
		left: auto;
		width: 2px;
		height: auto;
	}
	:global(.tabs-stage) {
		min-width: 0;
	}
	.tabs-stage-grid {
		display: grid;
	}
	:global(.tabs-content) {
		grid-area: 1 / 1;
		min-width: 0;
		color: var(--color-text-muted);
		font-size: var(--text-body);
		line-height: 1.62;
	}
	:global(.tabs-content[data-state='inactive']) {
		visibility: hidden;
		opacity: 0;
		pointer-events: none;
		transition:
			opacity 120ms var(--ease-standard),
			visibility 0s linear 120ms;
	}
	:global(.tabs-content[data-state='active']) {
		visibility: visible;
		opacity: 1;
		pointer-events: auto;
	}
	@media (prefers-reduced-motion: no-preference) {
		:global(.tabs-content[data-state='active']) .tabs-panel {
			animation: tabs-fade-in 180ms var(--ease-standard) both;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		:global(.tabs-content[data-state='inactive']) {
			transition: none;
		}
	}
	@keyframes tabs-fade-in {
		from {
			opacity: 0;
			translate: 0 8px;
		}
	}
	@media (max-width: 900px) {
		:global(.tabs.vertical),
		:global(.tabs.vertical.has-aside) {
			grid-template-columns: 1fr;
		}
		:global(.tabs-list) {
			scroll-padding-inline-end: 3rem;
			padding-inline-end: 3rem;
			-webkit-mask-image: linear-gradient(to right, black calc(100% - 3rem), transparent);
			mask-image: linear-gradient(to right, black calc(100% - 3rem), transparent);
		}
		:global(.tabs.vertical .tabs-list) {
			display: flex;
			border-right: 0;
			border-bottom: 1px solid var(--color-border);
			overflow-x: auto;
			overflow-y: hidden;
			scroll-snap-type: x proximity;
		}
		:global(.tabs.vertical .tabs-trigger::after) {
			top: auto;
			right: 0.9rem;
			bottom: -1px;
			left: 0.9rem;
			width: auto;
			height: 2px;
		}
	}
	@media (max-width: 400px) {
		:global(.tabs.vertical .tabs-list) {
			display: grid;
			grid-template-columns: repeat(2, minmax(0, 1fr));
			gap: 0.25rem;
			overflow-x: visible;
			padding-inline-end: 0;
			-webkit-mask-image: none;
			mask-image: none;
		}
		:global(.tabs.vertical .tabs-trigger) {
			white-space: normal;
			padding: 0.65rem 0.75rem;
			min-height: 3rem;
			line-height: 1.25;
		}
		:global(.tabs.vertical .tabs-trigger:last-child:nth-child(odd)) {
			grid-column: 1 / -1;
		}
		:global(.tabs:not(.vertical) .tabs-trigger) {
			padding: 0.75rem 0.65rem;
		}
	}
</style>
