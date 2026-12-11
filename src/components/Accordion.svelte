<script lang="ts">
	import { onMount, untrack, type Snippet } from 'svelte';
	import ChevronDown from '@lucide/svelte/icons/chevron-down';
	import { Accordion } from 'bits-ui';
	import { disclosure } from '#lib/motion.ts';

	type AccordionItem = {
		value: string;
		title: string;
		subtitle?: string;
		content?: string;
		snippet?: Snippet;
		disabled?: boolean;
		probe?: string;
	};

	let {
		items,
		type = 'single',
		collapsible = true,
		defaultValue,
		desktopOnlyDefault = false,
		flush = false,
		class: className = '',
		contentSnippet
	}: {
		items: AccordionItem[];
		type?: 'single' | 'multiple';
		collapsible?: boolean;
		defaultValue?: string | string[];
		desktopOnlyDefault?: boolean;
		flush?: boolean;
		class?: string;
		contentSnippet?: Snippet<[AccordionItem]>;
	} = $props();

	let singleValue = $state<string | undefined>(
		untrack(() =>
			type === 'single' && typeof defaultValue === 'string' ? defaultValue : undefined
		)
	);
	let multipleValue = $state<string[]>(
		untrack(() => (type === 'multiple' && Array.isArray(defaultValue) ? defaultValue : []))
	);
	let animateOpen = $state(false);
	onMount(() => {
		if (desktopOnlyDefault && !window.matchMedia('(min-width: 768px)').matches) {
			singleValue = undefined;
			multipleValue = [];
		}
		requestAnimationFrame(() => {
			animateOpen = true;
		});
	});
</script>

{#snippet itemsMarkup()}
	{#each items as item (item.value)}
		<Accordion.Item
			value={item.value}
			disabled={item.disabled}
			class="accordion-item"
			data-probe={item.probe ? `${item.probe}-panel` : undefined}
		>
			<Accordion.Header
				class="accordion-header"
				data-probe={item.probe ? `${item.probe}-header` : undefined}
			>
				<Accordion.Trigger class="accordion-trigger">
					<span class="min-w-0">
						<span class="text-body block font-semibold text-base-content">{item.title}</span>
						{#if item.subtitle}
							<span class="text-caption block font-normal text-base-content/80">
								{item.subtitle}
							</span>
						{/if}
					</span>
					<ChevronDown class="accordion-chevron" size={17} strokeWidth={1.75} aria-hidden="true" />
				</Accordion.Trigger>
			</Accordion.Header>
			<Accordion.Content class="accordion-content">
				<div use:disclosure={{ duration: animateOpen ? 0.26 : 0 }}>
					{#if item.snippet}
						{@render item.snippet()}
					{:else if contentSnippet}
						{@render contentSnippet(item)}
					{:else if item.content}
						{item.content}
					{/if}
				</div>
			</Accordion.Content>
		</Accordion.Item>
	{/each}
{/snippet}

{#if type === 'single'}
	<Accordion.Root
		type="single"
		bind:value={singleValue}
		onValueChange={(nextValue) => {
			if (collapsible || nextValue !== undefined) singleValue = nextValue;
		}}
		class={['accordion', flush ? 'accordion-flush' : '', className].filter(Boolean).join(' ')}
	>
		{@render itemsMarkup()}
	</Accordion.Root>
{:else}
	<Accordion.Root
		type="multiple"
		bind:value={multipleValue}
		onValueChange={(nextValue) => {
			if (collapsible || nextValue.length > 0) multipleValue = nextValue;
		}}
		class={['accordion', flush ? 'accordion-flush' : '', className].filter(Boolean).join(' ')}
	>
		{@render itemsMarkup()}
	</Accordion.Root>
{/if}

<style>
	:global(.accordion) {
		display: grid;
		border-top: 1px solid var(--color-border);
	}
	:global(.accordion-flush) {
		border-top: 0;
	}
	:global(.accordion-item) {
		border-bottom: 1px solid var(--color-border);
	}
	:global(.accordion-flush .accordion-item:last-child) {
		border-bottom: 0;
	}
	:global(.accordion-trigger) {
		display: flex;
		align-items: center;
		justify-content: space-between;
		width: 100%;
		min-height: 3.5rem;
		gap: 1rem;
		padding: 0.5rem 1rem;
		border: 0;
		outline: none;
		background: transparent;
		color: var(--color-text-muted);
		font: 600 var(--text-body) var(--font-body);
		text-align: left;
		cursor: pointer;
		transition:
			color var(--duration-normal) var(--ease-standard),
			background-color var(--duration-fast) var(--ease-standard);
	}
	@media (hover: hover) {
		:global(.accordion-trigger:hover:not(:disabled)) {
			color: var(--color-text);
			background-color: color-mix(in oklab, var(--color-secondary) 18%, transparent);
		}
	}
	:global(.accordion-trigger[data-state='open']) {
		color: var(--color-text);
		box-shadow: inset 3px 0 0 var(--color-primary);
		background-color: color-mix(in oklab, var(--color-secondary) 16%, transparent);
	}
	:global(.accordion-trigger:focus-visible) {
		color: var(--color-interactive);
		box-shadow: var(--focus-ring);
	}
	:global(.accordion-trigger:disabled) {
		cursor: not-allowed;
		opacity: 0.45;
	}
	:global(.accordion-chevron) {
		flex: 0 0 auto;
		color: var(--color-info);
		transition: transform var(--duration-normal) var(--ease-standard);
	}
	:global(.accordion-trigger[data-state='open'] .accordion-chevron) {
		transform: rotate(180deg);
		color: var(--color-interactive);
	}
	:global(.accordion-content) {
		overflow: hidden;
		color: var(--color-text-muted);
		font-size: var(--text-body);
		line-height: 1.62;
	}
	:global(.accordion-content > div) {
		padding: 0.75rem 1rem 1.25rem;
	}
</style>
