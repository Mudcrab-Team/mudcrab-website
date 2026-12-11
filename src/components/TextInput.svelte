<script lang="ts">
	import type { HTMLInputAttributes } from 'svelte/elements';

	let {
		id = 'text-input',
		name,
		label,
		value = $bindable(''),
		placeholder,
		type = 'text',
		description,
		error,
		disabled = false,
		required = false,
		maxlength,
		minlength,
		autocomplete,
		inputmode,
		autocorrect,
		autocapitalize,
		spellcheck,
		leading
	}: {
		id?: string;
		name?: string;
		label: string;
		value?: string;
		placeholder?: string;
		type?: 'text' | 'search' | 'password' | 'email';
		description?: string;
		error?: string;
		disabled?: boolean;
		required?: boolean;
		maxlength?: number;
		minlength?: number;
		autocomplete?: HTMLInputAttributes['autocomplete'];
		inputmode?: HTMLInputAttributes['inputmode'];
		autocorrect?: 'on' | 'off';
		autocapitalize?: 'none' | 'sentences' | 'words' | 'characters';
		spellcheck?: boolean;
		leading?: import('svelte').Snippet;
	} = $props();

	let descriptionId = $derived(description ? `${id}-description` : undefined);
	let errorId = $derived(error ? `${id}-error` : undefined);
	let describedBy = $derived([descriptionId, errorId].filter(Boolean).join(' ') || undefined);
</script>

<div class="field" class:error-state={error}>
	<label for={id}>
		{label}{#if required}<span class="required" aria-hidden="true">*</span>{/if}
	</label>
	<div class="input-wrap">
		{#if leading}
			<span class="input-leading" aria-hidden="true">{@render leading()}</span>
		{/if}
		<input
			{id}
			{name}
			{type}
			{placeholder}
			bind:value
			{disabled}
			{required}
			{maxlength}
			{minlength}
			{autocomplete}
			{inputmode}
			{autocorrect}
			{autocapitalize}
			{spellcheck}
			class:has-leading={Boolean(leading)}
			aria-invalid={error ? 'true' : undefined}
			aria-describedby={describedBy}
		/>
	</div>
	{#if description && !error}<p id={descriptionId}>{description}</p>{/if}
	{#if error}<p class="error" id={errorId}>{error}</p>{/if}
</div>

<style>
	.field {
		display: grid;
		align-content: start;
		gap: 0.45rem;
		min-width: 0;
	}
	label {
		color: var(--color-text-muted);
		font-size: var(--text-sm);
	}
	.required {
		margin-left: 0.2rem;
		color: var(--color-danger);
	}
	input {
		width: 100%;
		height: 3rem;
		min-height: 3rem;
		padding: 0.65rem 0.8rem;
		border: 1px solid var(--color-border-control);
		border-radius: var(--radius-sm);
		outline: none;
		background: var(--color-surface);
		color: var(--color-text);
		font-size: var(--text-sm);
		transition:
			border-color var(--duration-normal) var(--ease-standard),
			box-shadow var(--duration-normal) var(--ease-standard);
	}
	.input-wrap {
		position: relative;
		display: flex;
		align-items: center;
	}
	.input-leading {
		position: absolute;
		left: 0.8rem;
		display: inline-flex;
		color: var(--color-text-muted);
		pointer-events: none;
	}
	input.has-leading {
		padding-left: 2.5rem;
	}
	input::placeholder {
		color: var(--color-text-subtle);
	}
	@media (hover: hover) {
		input:hover:not(:disabled) {
			border-color: var(--color-secondary-muted);
		}
	}
	input:focus {
		border-color: var(--color-border-focus);
		box-shadow: var(--focus-ring);
	}
	.field p {
		max-width: none;
		font-size: var(--text-xs);
		line-height: 1.45;
		color: var(--color-text-subtle);
	}
	.error {
		color: var(--color-danger) !important;
	}
	.error-state input {
		border-color: color-mix(in srgb, var(--color-danger), transparent 35%);
	}
	input:disabled {
		cursor: not-allowed;
		opacity: 0.5;
	}
</style>
