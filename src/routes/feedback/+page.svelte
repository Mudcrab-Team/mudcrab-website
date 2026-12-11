<script lang="ts">
	import { onMount, tick, untrack } from 'svelte';
	import { enhance } from '$app/forms';
	import {
		CONTACT_MAX,
		MESSAGE_MAX,
		MESSAGE_MIN,
		MOD_NAME_MAX,
		MOD_VERSION_MAX,
		type FeedbackErrors
	} from '#lib/feedback-limits.ts';
	import { TURNSTILE_SCRIPT_SRC } from '#lib/turnstile.ts';
	import Alert from '../../components/Alert.svelte';
	import Button from '../../components/Button.svelte';
	import PageHero from '../../components/PageHero.svelte';
	import Prose from '../../components/Prose.svelte';
	import RadioGroup from '../../components/RadioGroup.svelte';
	import Section from '../../components/Section.svelte';
	import Seo from '../../components/Seo.svelte';
	import TextInput from '../../components/TextInput.svelte';
	import type { ActionData, PageData } from './$types';

	let { data, form }: { data: PageData; form: ActionData } = $props();

	let kind = $state(untrack(() => form?.values?.kind || 'bug'));
	let message = $state(untrack(() => form?.values?.message ?? ''));
	let contact = $state(untrack(() => form?.values?.contact ?? ''));
	let modName = $state(untrack(() => form?.values?.modName ?? ''));
	let modVersion = $state(untrack(() => form?.values?.modVersion ?? ''));
	let website = $state('');
	let submitting = $state(false);

	let turnstileWidgetId = $state<string | null>(null);

	const kindItems = [
		{
			value: 'bug',
			label: 'Bug report',
			description: 'Something crashed, rendered wrong, or failed to start.'
		},
		{
			value: 'compatibility',
			label: 'Compatibility report',
			description: 'Share how a Skyrim mod or load order behaves in Mudcrab.'
		},
		{
			value: 'idea',
			label: 'Idea or feedback',
			description: 'Suggest an improvement or tell us what feels rough.'
		}
	];

	const errors: FeedbackErrors = $derived(
		((form && 'errors' in form ? form.errors : undefined) ?? {}) as FeedbackErrors
	);
	const messageError = $derived(errors.message);
	const messageHintId = 'feedback-message-hint';
	const messageErrorId = $derived(messageError ? 'feedback-message-error' : undefined);
	const messageDescribedBy = $derived([messageHintId, messageErrorId].filter(Boolean).join(' '));

	async function focusFeedbackOutcome() {
		await tick();
		if (form?.success) {
			document.getElementById('feedback-success-alert')?.focus();
			return;
		}
		if (errors.kind) {
			document.getElementById('feedback-kind-bug')?.focus();
			return;
		}
		if (errors.modName) {
			document.getElementById('feedback-mod-name')?.focus();
			return;
		}
		if (errors.modVersion) {
			document.getElementById('feedback-mod-version')?.focus();
			return;
		}
		if (errors.message) {
			document.getElementById('feedback-message')?.focus();
			return;
		}
		if (errors.contact) {
			document.getElementById('feedback-contact')?.focus();
			return;
		}
		if (form?.formError) {
			document.getElementById('feedback-error-alert')?.focus();
		}
	}

	function attachTurnstile(node: HTMLDivElement) {
		if (!data.siteKey) return;
		const mountWidget = () => {
			if (!data.siteKey || !window.turnstile || turnstileWidgetId !== null) return;
			turnstileWidgetId = window.turnstile.render(node, {
				sitekey: data.siteKey,
				appearance: 'interaction-only',
				theme: 'auto'
			});
		};
		if (window.turnstile) {
			mountWidget();
			return;
		}
		const script = document.createElement('script');
		script.src = TURNSTILE_SCRIPT_SRC;
		script.async = true;
		script.defer = true;
		script.onload = () => mountWidget();
		document.head.appendChild(script);
	}

	onMount(() => {
		if (form) {
			void focusFeedbackOutcome();
		}
	});
</script>

<Seo
	title="Send feedback"
	description="Report a bug, share mod compatibility notes, or send feedback to the Mudcrab team."
	path="/feedback"
/>

<main id="main" tabindex="-1">
	<PageHero
		compact
		scrim
		night
		title="Send feedback"
		image="/images/feedback-hearth.webp"
		position="center 45%"
	>
		<p class="text-lead text-base-content/90">
			Report a bug, share how a mod behaves, or tell us what needs work.
		</p>
	</PageHero>

	<Section id="feedback-form" heading="Your report">
		<div class="feedback-layout">
			{#if form?.success}
				<div id="feedback-success-alert" tabindex="-1" class="outcome-focus mb-6">
					<Alert tone="success" title="Report received">
						Thanks for helping improve Mudcrab. Your report has been saved for the team to review.
					</Alert>
				</div>
			{:else if form?.formError}
				<div id="feedback-error-alert" tabindex="-1" class="outcome-focus mb-6">
					<Alert tone="danger" title="Could not send report">
						{form.formError}
					</Alert>
				</div>
			{/if}

			<form
				method="POST"
				class="feedback-form"
				novalidate
				use:enhance={() => {
					submitting = true;
					return async ({ result, update }) => {
						submitting = false;
						await update({ reset: result.type === 'success' });
						if (result.type === 'success') {
							kind = 'bug';
							message = '';
							contact = '';
							modName = '';
							modVersion = '';
							website = '';
						} else if (window.turnstile && turnstileWidgetId !== null) {
							window.turnstile.reset(turnstileWidgetId);
						}
						await focusFeedbackOutcome();
					};
				}}
			>
				<RadioGroup
					id="feedback-kind"
					name="kind"
					label="Report type"
					items={kindItems}
					bind:value={kind}
					required
					error={errors.kind}
				/>

				{#if kind === 'compatibility'}
					<div class="compat-grid">
						<TextInput
							id="feedback-mod-name"
							name="modName"
							label="Mod name (optional)"
							placeholder="e.g. SkyUI or Unofficial Skyrim Patch"
							maxlength={MOD_NAME_MAX}
							bind:value={modName}
							error={errors.modName}
						/>
						<TextInput
							id="feedback-mod-version"
							name="modVersion"
							label="Mod version (optional)"
							placeholder="e.g. 5.2SE"
							maxlength={MOD_VERSION_MAX}
							bind:value={modVersion}
							error={errors.modVersion}
						/>
					</div>
				{/if}

				<div class="field" class:error-state={Boolean(messageError)}>
					<div class="label-row">
						<label for="feedback-message">
							Details<span class="required" aria-hidden="true">*</span>
						</label>
						<span class="counter" aria-live="off">
							{message.length} / {MESSAGE_MAX}
						</span>
					</div>
					<p id={messageHintId} class="hint">
						Write {MESSAGE_MIN}–{MESSAGE_MAX} characters. Include your OS, GPU, or steps to
						reproduce when reporting a bug.
					</p>
					<textarea
						id="feedback-message"
						name="message"
						rows={6}
						required
						minlength={MESSAGE_MIN}
						maxlength={MESSAGE_MAX}
						bind:value={message}
						aria-invalid={messageError ? 'true' : undefined}
						aria-describedby={messageDescribedBy}></textarea>
					{#if messageError}
						<p id={messageErrorId} class="error">{messageError}</p>
					{/if}
				</div>

				<TextInput
					id="feedback-contact"
					name="contact"
					label="Contact (optional)"
					placeholder="Email address or Discord handle (e.g. @name)"
					description="Optional. Only used if we need follow-up details about your report."
					maxlength={CONTACT_MAX}
					autocomplete="email"
					autocorrect="off"
					autocapitalize="none"
					spellcheck={false}
					bind:value={contact}
					error={errors.contact}
				/>

				<div class="honeypot" aria-hidden="true">
					<label for="feedback-website">Leave this field empty</label>
					<input
						id="feedback-website"
						name="website"
						type="text"
						tabindex="-1"
						autocomplete="off"
						bind:value={website}
					/>
				</div>

				{#if data.siteKey}
					<div class="turnstile-wrap">
						<div {@attach attachTurnstile}></div>
					</div>
				{/if}

				<div class="submit-row">
					<Button type="submit" variant="primary" loading={submitting}>Send report</Button>
				</div>
			</form>

			<div class="privacy-note mt-8 border-t border-secondary/35 pt-6">
				<Prose>
					<p class="text-caption text-base-content/80">
						<strong>Privacy:</strong> We store only what you type into this form. We never store
						your raw IP address or browser user agent, and we do not set cookies. To stop automated
						spam, a daily-salted SHA-256 hash of your connection IP is kept solely for rate limiting
						and cleared after 24 hours.
					</p>
				</Prose>
			</div>
		</div>
	</Section>
</main>

<style>
	.feedback-layout {
		max-width: 42rem;
	}
	.outcome-focus:focus {
		outline: none;
	}
	.feedback-form {
		display: grid;
		gap: 1.5rem;
	}
	.compat-grid {
		display: grid;
		gap: 1.25rem;
		grid-template-columns: repeat(2, minmax(0, 1fr));
	}
	.field {
		display: grid;
		align-content: start;
		gap: 0.45rem;
		min-width: 0;
	}
	.label-row {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		gap: 1rem;
	}
	label {
		color: var(--color-text-muted);
		font-size: var(--text-body);
	}
	.required {
		margin-left: 0.2rem;
		color: var(--color-danger);
	}
	.counter {
		color: var(--color-text-subtle);
		font-size: var(--text-caption);
		font-variant-numeric: tabular-nums;
	}
	.hint {
		max-width: none;
		color: var(--color-text-subtle);
		font-size: var(--text-caption);
		line-height: 1.45;
	}
	textarea {
		width: 100%;
		min-height: 9rem;
		padding: 0.75rem 0.85rem;
		border: 1px solid var(--color-border-control);
		border-radius: var(--radius-sm);
		outline: none;
		background: var(--color-surface);
		color: var(--color-text);
		font: inherit;
		font-size: max(1rem, 1em);
		line-height: 1.5;
		resize: vertical;
		transition:
			border-color var(--duration-normal) var(--ease-standard),
			box-shadow var(--duration-normal) var(--ease-standard);
	}
	@media (hover: hover) {
		textarea:hover:not(:disabled) {
			border-color: var(--color-secondary-muted);
		}
	}
	textarea:focus-visible {
		border-color: var(--color-border-focus);
		box-shadow: var(--focus-ring);
	}
	.error {
		max-width: none;
		font-size: var(--text-caption);
		line-height: 1.45;
		color: var(--color-danger);
	}
	.error-state textarea {
		border-color: color-mix(in srgb, var(--color-danger), transparent 35%);
	}
	.honeypot {
		position: absolute;
		clip: rect(0 0 0 0);
		clip-path: inset(50%);
		width: 1px;
		height: 1px;
		overflow: hidden;
		white-space: nowrap;
		margin: -1px;
		padding: 0;
		border: 0;
		pointer-events: none;
	}
	.turnstile-wrap {
		min-height: 0;
	}
	.submit-row {
		display: flex;
		align-items: center;
		gap: 1rem;
	}
	@media (max-width: 639px) {
		.compat-grid {
			grid-template-columns: 1fr;
		}
	}
</style>
