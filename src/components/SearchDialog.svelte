<script lang="ts">
	import Search from '@lucide/svelte/icons/search';
	import X from '@lucide/svelte/icons/x';
	import { Dialog, Tooltip as TooltipPrimitive } from 'bits-ui';
	import { tick } from 'svelte';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { plural } from '#lib/plural.ts';
	import { SUGGESTED_ENTRY_IDS, searchEntries, type SearchEntry } from '#lib/search/entries.ts';
	import { search, type HighlightRange, type SearchResult } from '#lib/search/search.ts';
	import Badge from './Badge.svelte';
	import Button from './Button.svelte';

	let open = $state(false);
	let query = $state('');
	let activeIndex = $state(0);
	let inputEl = $state<HTMLInputElement | null>(null);
	let listEl = $state<HTMLUListElement | null>(null);

	const listboxId = 'site-search-listbox';
	const inputId = 'site-search-input';
	const titleId = 'site-search-title';

	const suggestedResults: SearchResult[] = SUGGESTED_ENTRY_IDS.map((id) =>
		searchEntries.find((entry) => entry.id === id)
	)
		.filter((entry): entry is SearchEntry => Boolean(entry))
		.map((entry) => ({ entry, score: 0, matches: [] }));

	const topSections = [
		{ label: 'Play', query: 'install' },
		{ label: 'Modding', query: 'mo2' },
		{ label: 'Roadmap', query: 'phases' }
	] as const;

	const trimmedQuery = $derived(query.trim());
	const results = $derived(
		trimmedQuery ? search(trimmedQuery, searchEntries, 8) : suggestedResults
	);
	const isEmptyQuery = $derived(trimmedQuery.length === 0);

	const activeOptionId = $derived(
		results[activeIndex] ? `search-option-${results[activeIndex].entry.id}` : undefined
	);

	const liveAnnouncement = $derived.by(() => {
		if (!open || !trimmedQuery) return '';
		if (results.length === 0) return `No results for ${trimmedQuery}`;
		return `${results.length} ${plural(results.length, 'result', 'results')}`;
	});

	$effect(() => {
		if (!open || !listEl || !activeOptionId) return;
		const el = document.getElementById(activeOptionId);
		el?.scrollIntoView({ block: 'nearest' });
	});

	function isEditableTarget(target: EventTarget | null): boolean {
		if (!(target instanceof HTMLElement)) return false;
		const tag = target.tagName;
		return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
	}

	async function openDialog() {
		open = true;
		await tick();
		inputEl?.focus();
	}

	function handleGlobalKeydown(event: KeyboardEvent) {
		if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
			event.preventDefault();
			if (open) {
				open = false;
			} else {
				void openDialog();
			}
			return;
		}
		if (event.key === '/' && !event.ctrlKey && !event.metaKey && !event.altKey) {
			if (open || isEditableTarget(event.target)) return;
			event.preventDefault();
			void openDialog();
		}
	}

	async function selectEntry(entry: SearchEntry) {
		open = false;
		query = '';
		activeIndex = 0;
		await goto(resolve(entry.path));
		if (entry.anchor) {
			location.hash = entry.anchor;
			document.getElementById(entry.anchor.slice(1))?.scrollIntoView();
		}
	}

	function handleInputKeydown(event: KeyboardEvent) {
		if (results.length === 0) return;
		if (event.key === 'ArrowDown') {
			event.preventDefault();
			activeIndex = (activeIndex + 1) % results.length;
		} else if (event.key === 'ArrowUp') {
			event.preventDefault();
			activeIndex = (activeIndex - 1 + results.length) % results.length;
		} else if (event.key === 'Home') {
			event.preventDefault();
			activeIndex = 0;
		} else if (event.key === 'End') {
			event.preventDefault();
			activeIndex = results.length - 1;
		} else if (event.key === 'Enter') {
			const selected = results[activeIndex];
			if (selected) {
				event.preventDefault();
				void selectEntry(selected.entry);
			}
		}
	}

	function splitTitle(title: string, ranges: HighlightRange[]): { text: string; hit: boolean }[] {
		if (ranges.length === 0) return [{ text: title, hit: false }];
		const parts: { text: string; hit: boolean }[] = [];
		let cursor = 0;
		for (const range of ranges) {
			if (range.start > cursor) {
				parts.push({ text: title.slice(cursor, range.start), hit: false });
			}
			parts.push({ text: title.slice(range.start, range.end), hit: true });
			cursor = range.end;
		}
		if (cursor < title.length) {
			parts.push({ text: title.slice(cursor), hit: false });
		}
		return parts;
	}
</script>

<svelte:window onkeydown={handleGlobalKeydown} />

<TooltipPrimitive.Provider delayDuration={300}>
	<TooltipPrimitive.Root>
		<TooltipPrimitive.Trigger>
			{#snippet child({ props })}
				<Button
					{...props}
					variant="button"
					label="Search"
					aria-keyshortcuts="/ Control+k"
					class="border-transparent bg-transparent hover:bg-base-200/70"
					onclick={() => openDialog()}
				>
					<Search size={19} aria-hidden="true" />
				</Button>
			{/snippet}
		</TooltipPrimitive.Trigger>
		<TooltipPrimitive.Portal>
			<TooltipPrimitive.Content class="search-tooltip" side="bottom" sideOffset={8}>
				Search <kbd class="kbd kbd-xs">/</kbd> or <kbd class="kbd kbd-xs">Ctrl+K</kbd>
			</TooltipPrimitive.Content>
		</TooltipPrimitive.Portal>
	</TooltipPrimitive.Root>
</TooltipPrimitive.Provider>

<Dialog.Root
	bind:open
	onOpenChange={(next) => {
		if (!next) query = '';
	}}
>
	<Dialog.Portal>
		<Dialog.Overlay class="search-overlay" />
		<Dialog.Content
			class="search-dialog"
			aria-labelledby={titleId}
			onOpenAutoFocus={(e) => {
				e.preventDefault();
				inputEl?.focus();
			}}
		>
			<div class="search-header">
				<Dialog.Title id={titleId} class="sr-only">Search site</Dialog.Title>
				<div class="search-input-wrap">
					<Search size={18} class="search-input-icon" aria-hidden="true" />
					<input
						bind:this={inputEl}
						id={inputId}
						type="search"
						role="combobox"
						aria-label="Search documentation and guides"
						aria-autocomplete="list"
						aria-expanded={results.length > 0}
						aria-controls={listboxId}
						aria-activedescendant={activeOptionId}
						placeholder="Search guides, flags, modding, roadmap…"
						class="search-input"
						bind:value={query}
						oninput={() => (activeIndex = 0)}
						onkeydown={handleInputKeydown}
					/>
					{#if query.length > 0}
						<button
							type="button"
							class="search-clear"
							aria-label="Clear search"
							onclick={() => {
								query = '';
								activeIndex = 0;
								inputEl?.focus();
							}}
						>
							<X size={16} strokeWidth={1.75} aria-hidden="true" />
						</button>
					{/if}
				</div>
				<Dialog.Close class="search-close" aria-label="Close search">
					<X size={18} strokeWidth={1.75} aria-hidden="true" />
				</Dialog.Close>
			</div>

			<div class="sr-only" role="status" aria-live="polite" aria-atomic="true">
				{liveAnnouncement}
			</div>

			<div class="search-body">
				{#if isEmptyQuery}
					<p class="search-section-label">Suggested</p>
				{/if}

				{#if results.length > 0}
					<ul
						bind:this={listEl}
						id={listboxId}
						role="listbox"
						aria-label="Search results"
						class="search-results"
					>
						{#each results as item, i (item.entry.id)}
							{@const selected = i === activeIndex}
							<li
								id="search-option-{item.entry.id}"
								role="option"
								tabindex="-1"
								aria-selected={selected}
								class={['search-option', { 'is-active': selected }]}
								onmouseenter={() => (activeIndex = i)}
								onclick={() => selectEntry(item.entry)}
								onkeydown={(e) => {
									if (e.key === 'Enter' || e.key === ' ') {
										e.preventDefault();
										void selectEntry(item.entry);
									}
								}}
							>
								<div class="search-option-top">
									<span class="search-option-title">
										{#each splitTitle(item.entry.title, item.matches) as part, idx (idx)}
											{#if part.hit}<mark class="search-mark">
													{part.text}
												</mark>{:else}{part.text}{/if}
										{/each}
									</span>
									<Badge tone="neutral">{item.entry.section}</Badge>
								</div>
								<p class="search-option-summary">{item.entry.summary}</p>
							</li>
						{/each}
					</ul>
				{:else}
					<div class="search-empty">
						<p class="text-body font-semibold text-base-content">
							No results for “{trimmedQuery}”.
						</p>
						<p class="text-caption mt-1 text-base-content/80">
							Try searching one of these sections:
						</p>
						<div class="mt-3 flex flex-wrap gap-2">
							{#each topSections as sec (sec.label)}
								<Button
									variant="secondary"
									size="sm"
									onclick={() => {
										query = sec.query;
										activeIndex = 0;
										inputEl?.focus();
									}}
								>
									{sec.label}
								</Button>
							{/each}
						</div>
					</div>
				{/if}
			</div>

			<div class="search-footer">
				<span><kbd class="kbd kbd-xs">↑</kbd> <kbd class="kbd kbd-xs">↓</kbd> to move</span>
				<span><kbd class="kbd kbd-xs">Enter</kbd> to open</span>
				<span><kbd class="kbd kbd-xs">Esc</kbd> to close</span>
			</div>
		</Dialog.Content>
	</Dialog.Portal>
</Dialog.Root>

<style>
	:global(.search-tooltip) {
		z-index: var(--z-tooltip);
		padding: 0.45rem 0.65rem;
		border: 1px solid var(--color-border-strong);
		border-radius: var(--radius-sm);
		background: var(--color-surface-raised);
		box-shadow: var(--shadow-md);
		color: var(--color-text-muted);
		font-size: var(--text-caption);
		line-height: 1.4;
	}
	@media (hover: none), (pointer: coarse) {
		:global(.search-tooltip) {
			display: none;
		}
	}

	:global(.search-overlay) {
		position: fixed;
		inset: 0;
		z-index: var(--z-modal);
		background: var(--color-overlay);
		backdrop-filter: blur(3px);
	}
	:global(.search-dialog) {
		position: fixed;
		top: 10vh;
		left: 50%;
		z-index: calc(var(--z-modal) + 1);
		display: grid;
		grid-template-rows: auto minmax(0, 1fr) auto;
		width: min(calc(100vw - 2rem), 40rem);
		max-height: 78vh;
		transform: translateX(-50%);
		border: 1px solid var(--color-border-strong);
		border-radius: var(--radius-md);
		outline: none;
		background: var(--color-surface-raised);
		color: var(--color-text);
		box-shadow: var(--shadow-lg);
		overflow: hidden;
	}

	.search-header {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		padding: 0.75rem 1rem;
		border-bottom: 1px solid var(--color-border);
	}
	.search-input-wrap {
		position: relative;
		display: flex;
		flex: 1;
		align-items: center;
		min-width: 0;
	}
	:global(.search-input-icon) {
		position: absolute;
		left: 0.75rem;
		color: var(--color-text-subtle);
		pointer-events: none;
	}
	.search-input {
		width: 100%;
		min-height: 3rem;
		padding: 0.5rem 2.75rem 0.5rem 2.4rem;
		border: 1px solid var(--color-border);
		border-radius: var(--radius-sm);
		outline: none;
		background: var(--color-background);
		color: var(--color-text);
		font: inherit;
		font-size: var(--text-body);
	}
	.search-input::-webkit-search-cancel-button {
		display: none;
	}
	.search-input:focus-visible {
		border-color: var(--color-border-focus);
		box-shadow: var(--focus-ring);
	}
	.search-clear {
		position: absolute;
		right: 0.25rem;
		display: grid;
		place-items: center;
		width: 2.5rem;
		height: 2.5rem;
		border: 0;
		border-radius: var(--radius-sm);
		outline: none;
		background: transparent;
		color: var(--color-text-subtle);
		cursor: pointer;
	}
	@media (hover: hover) {
		.search-clear:hover {
			background: var(--color-surface-hover);
			color: var(--color-text);
		}
	}
	.search-clear:focus-visible {
		box-shadow: var(--focus-ring);
		color: var(--color-interactive);
	}
	:global(.search-close) {
		display: grid;
		flex: 0 0 auto;
		place-items: center;
		width: 3rem;
		height: 3rem;
		border: 0;
		border-radius: var(--radius-sm);
		outline: none;
		background: transparent;
		color: var(--color-text-subtle);
		cursor: pointer;
	}
	@media (hover: hover) {
		:global(.search-close:hover) {
			background: var(--color-surface-hover);
			color: var(--color-text);
		}
	}
	:global(.search-close:focus-visible) {
		box-shadow: var(--focus-ring);
		color: var(--color-interactive);
	}

	.search-body {
		min-height: 0;
		overflow-y: auto;
		padding: 0.75rem;
	}
	.search-section-label {
		margin: 0 0 0.5rem;
		padding-inline: 0.5rem;
		color: var(--color-text-subtle);
		font-size: var(--text-caption);
		font-weight: 600;
	}
	.search-results {
		margin: 0;
		padding: 0;
		list-style: none;
		display: grid;
		gap: 0.25rem;
	}
	.search-option {
		padding: 0.75rem 0.85rem;
		border: 1px solid transparent;
		border-radius: var(--radius-sm);
		cursor: pointer;
	}
	.search-option.is-active {
		border-color: var(--color-border-strong);
		background: var(--color-surface-hover);
	}

	@media (hover: hover) {
		.search-option:hover {
			border-color: var(--color-border-strong);
			background: var(--color-surface-hover);
		}
	}
	.search-option-top {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 0.75rem;
	}
	.search-option-title {
		color: var(--color-text);
		font-size: var(--text-body);
		font-weight: 600;
	}
	.search-mark {
		background: color-mix(in oklab, var(--color-primary) 28%, transparent);
		color: inherit;
		border-radius: var(--radius-sm);
		padding-inline: 0.1em;
	}
	.search-option-summary {
		margin: 0.25rem 0 0;
		color: var(--color-text-muted);
		font-size: var(--text-caption);
		line-height: 1.45;
	}
	.search-empty {
		padding: 1.25rem 0.75rem;
	}
	.search-footer {
		display: flex;
		flex-wrap: wrap;
		gap: 1rem;
		padding: 0.65rem 1rem;
		border-top: 1px solid var(--color-border);
		color: var(--color-text-subtle);
		font-size: var(--text-caption);
	}

	@media (max-width: 639px) {
		:global(.search-dialog) {
			inset: 0;
			top: 0;
			left: 0;
			width: 100vw;
			max-width: 100vw;
			height: 100dvh;
			max-height: 100dvh;
			transform: none;
			border-radius: 0;
			border-inline: 0;
		}
		.search-footer {
			display: none;
		}
	}
</style>
