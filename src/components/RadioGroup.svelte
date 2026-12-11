<script lang="ts">
	import Check from '@lucide/svelte/icons/check';
	import { RadioGroup, useId } from 'bits-ui';

	type RadioItem = {
		label: string;
		value: string;
		description?: string;
		disabled?: boolean;
	};

	let {
		id = useId(),
		name,
		label,
		items,
		value = $bindable<string | undefined>(undefined),
		orientation = 'vertical',
		disabled = false,
		required = false,
		error
	}: {
		id?: string;
		name?: string;
		label: string;
		items: RadioItem[];
		value?: string;
		orientation?: 'horizontal' | 'vertical';
		disabled?: boolean;
		required?: boolean;
		error?: string;
	} = $props();

	let labelId = $derived(`${id}-label`);
	let errorId = $derived(error ? `${id}-error` : undefined);
</script>

<div class="field" class:error-state={error}>
	<span class="label" id={labelId}>{label}</span>
	<RadioGroup.Root
		{id}
		{name}
		bind:value
		{orientation}
		{disabled}
		{required}
		aria-labelledby={labelId}
		aria-invalid={error ? 'true' : undefined}
		aria-describedby={errorId}
		class="radio-group {orientation}"
	>
		{#each items as item (item.value)}
			{@const itemId = `${id}-${item.value}`}
			<label for={itemId} class="radio-card" class:disabled={item.disabled || disabled}>
				<RadioGroup.Item class="rg-radio" id={itemId} value={item.value} disabled={item.disabled}>
					{#snippet children({ checked }: { checked: boolean })}
						{#if checked}
							<span class="check" aria-hidden="true">
								<Check size={13} strokeWidth={2.75} />
							</span>
						{/if}
					{/snippet}
				</RadioGroup.Item>
				<span class="copy">
					<span class="title">{item.label}</span>
					{#if item.description}<span class="desc">{item.description}</span>{/if}
				</span>
			</label>
		{/each}
	</RadioGroup.Root>
	{#if error}<p class="error" id={errorId}>{error}</p>{/if}
</div>

<style>
	.field {
		display: grid;
		gap: 0.65rem;
		min-width: 0;
	}
	.label {
		color: var(--color-text-muted);
		font-size: var(--text-sm);
	}
	:global(.radio-group) {
		display: grid;
		gap: 0.85rem;
	}
	:global(.radio-group.horizontal) {
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 1rem;
	}
	.radio-card {
		display: flex;
		align-items: flex-start;
		gap: 0.75rem;
		min-width: 0;
		min-height: 3rem;
		padding: 0.75rem 0.9rem;
		border: 1px solid var(--color-border-control);
		border-radius: var(--radius-md);
		background: var(--color-surface);
		cursor: pointer;
		transition:
			border-color var(--duration-normal) var(--ease-standard),
			background-color var(--duration-normal) var(--ease-standard),
			box-shadow var(--duration-normal) var(--ease-standard);
	}
	@media (hover: hover) {
		.radio-card:hover:not(.disabled) {
			border-color: var(--color-secondary-muted);
		}
	}
	.radio-card:has(:global(.rg-radio:focus-visible)) {
		border-color: var(--color-border-focus);
		box-shadow: var(--focus-ring);
	}
	.radio-card:has(:global(.rg-radio[data-state='checked'])) {
		border-color: var(--color-accent);
		background: color-mix(in srgb, var(--color-accent) 8%, var(--color-surface));
	}
	.radio-card.disabled {
		cursor: not-allowed;
		opacity: 0.45;
	}
	:global(.rg-radio) {
		display: inline-flex;
		flex: 0 0 auto;
		align-items: center;
		justify-content: center;
		width: 1.5rem;
		height: 1.5rem;
		margin-top: 0.1rem;
		padding: 0;
		border: 1px solid var(--color-border-control);
		border-radius: 50%;
		outline: none;
		background: var(--color-surface);
		cursor: pointer;
		transition:
			border-color var(--duration-normal) var(--ease-standard),
			background-color var(--duration-normal) var(--ease-standard);
	}
	:global(.rg-radio[data-state='checked']) {
		border-color: var(--color-accent);
		background: var(--color-accent);
		color: var(--color-accent-ink);
	}
	:global(.rg-radio[data-disabled]),
	:global(.rg-radio:disabled) {
		cursor: not-allowed;
	}
	.check {
		display: inline-flex;
		align-items: center;
		justify-content: center;
	}
	.copy {
		display: grid;
		gap: 0.2rem;
		min-width: 0;
	}
	.title {
		color: var(--color-text);
		font-size: var(--text-body);
		font-weight: 500;
		line-height: 1.35;
	}
	.desc {
		color: var(--color-text-muted);
		font-size: var(--text-caption);
		line-height: 1.45;
	}
	.error {
		max-width: none;
		font-size: var(--text-xs);
		line-height: 1.45;
		color: var(--color-danger);
	}
	@media (max-width: 700px) {
		:global(.radio-group.horizontal) {
			grid-template-columns: 1fr;
		}
	}
</style>
