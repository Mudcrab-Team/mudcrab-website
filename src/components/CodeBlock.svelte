<script lang="ts">
	import Check from '@lucide/svelte/icons/check';
	import Clipboard from '@lucide/svelte/icons/clipboard';
	import hljs from 'highlight.js/lib/core';
	import Button from './Button.svelte';
	import bash from 'highlight.js/lib/languages/bash';
	import css from 'highlight.js/lib/languages/css';
	import javascript from 'highlight.js/lib/languages/javascript';
	import json from 'highlight.js/lib/languages/json';
	import lua from 'highlight.js/lib/languages/lua';
	import powershell from 'highlight.js/lib/languages/powershell';
	import rust from 'highlight.js/lib/languages/rust';
	import sql from 'highlight.js/lib/languages/sql';
	import typescript from 'highlight.js/lib/languages/typescript';

	hljs.registerLanguage('bash', bash);
	hljs.registerLanguage('sh', bash);
	hljs.registerLanguage('css', css);
	hljs.registerLanguage('javascript', javascript);
	hljs.registerLanguage('js', javascript);
	hljs.registerLanguage('json', json);
	hljs.registerLanguage('lua', lua);
	hljs.registerLanguage('luau', lua);
	hljs.registerLanguage('powershell', powershell);
	hljs.registerLanguage('rust', rust);
	hljs.registerLanguage('sql', sql);
	hljs.registerLanguage('typescript', typescript);
	hljs.registerLanguage('ts', typescript);

	let {
		code,
		language = 'text',
		filename,
		copyable = true,
		nordic = false
	}: {
		code: string;
		language?: string;
		filename?: string;
		copyable?: boolean;
		nordic?: boolean;
	} = $props();

	let copied = $state(false);
	let copyTimer: ReturnType<typeof setTimeout> | undefined;

	let highlightedCode = $derived.by(() => {
		try {
			return hljs
				.highlight(code, { language })
				.value.replace(/(&lt;[A-Za-z][^&<]*?&gt;)/g, '<span class="ph">$1</span>')
				.replace(/(^|[\s>])(--[a-z][\w-]*)/g, '$1<span class="flag">$2</span>');
		} catch {
			return code.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
		}
	});

	/** One block per line. Narrow screens wrap at spaces only; long URLs break after / and - (display only; Copy uses the raw string). */
	const lines = $derived(
		highlightedCode
			.replace(/https?:\/\/[^\s<]+/g, (u) => u.replace(/(?<!\/)\/(?!\/)|-/g, '$&<wbr>'))
			.replace(/(\s)(-\w)(?=\s)/g, '$1<span class="whitespace-nowrap">$2</span>')
			.split('\n')
			.map((l) => `<span class="line">${l || ' '}</span>`)
			.join('')
	);

	async function copyCode() {
		copied = true;
		if (copyTimer) clearTimeout(copyTimer);
		copyTimer = setTimeout(() => {
			copied = false;
		}, 1500);
		try {
			await navigator.clipboard.writeText(code);
		} catch {
			copied = false;
		}
	}
</script>

<div
	class={nordic
		? 'nordic-code w-full min-w-0 border border-[#2a343f] bg-[#0b1015] text-[#dce2e8]'
		: 'w-full min-w-0 border-l-2 border-primary bg-base-200 text-base-content shadow-lg'}
>
	<div
		class="flex min-h-10 items-center justify-between gap-4 border-b px-4 py-2 {nordic
			? 'border-[#222c36] bg-[#121820]'
			: 'border-base-300 bg-base-100/55'}"
	>
		<div class="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-2 text-base">
			{#if filename}
				<span
					class="break-words {nordic
						? 'text-sm font-medium tracking-[0.02em] text-[#cfd6dd]'
						: 'font-medium text-base-content'}"
				>
					{filename}
				</span>
			{/if}
			{#if !filename}<span
					class="rounded-sm border border-secondary/40 bg-secondary/10 px-2 font-mono text-sm text-base-content/90"
				>
					{language}
				</span>{/if}
		</div>
		{#if copyable}
			{#if nordic}
				<button
					type="button"
					onclick={copyCode}
					aria-label={copied ? 'Code copied' : 'Copy code'}
					class="inline-flex min-h-8 items-center gap-1.5 border border-[#424f5c] bg-transparent px-3 text-xs font-medium tracking-[0.03em] text-[#d5dce3] transition-colors hover:border-[#788898] hover:text-white"
				>
					{#if copied}
						<Check size={13} aria-hidden="true" />
						<span>Copied</span>
					{:else}
						<Clipboard size={13} aria-hidden="true" />
						<span>Copy</span>
					{/if}
				</button>
			{:else}
				<Button
					variant="secondary"
					size="sm"
					onclick={copyCode}
					label={copied ? 'Code copied' : 'Copy code'}
					class="w-28 gap-2 border-base-content/20 px-3 text-sm font-medium tracking-normal text-base-content/90 normal-case hover:bg-base-300 hover:text-base-content"
				>
					{#if copied}
						<Check size={14} aria-hidden="true" class="text-info" />
						<span>Copied</span>
					{:else}
						<Clipboard size={14} aria-hidden="true" />
						<span>Copy</span>
					{/if}
				</Button>
			{/if}
		{/if}
	</div>
	<!-- svelte-ignore a11y_no_noninteractive_tabindex (keyboard users scroll long commands) -->
	<div class="relative">
		<pre
			tabindex="0"
			aria-label={filename ? `${filename}, ${language} code` : `${language} code`}
			class="m-0 p-4 font-mono text-base leading-relaxed [overflow-wrap:anywhere] [word-break:normal] whitespace-pre-wrap sm:p-4"><code
				>{@html lines}</code
			></pre>
	</div>
	<span class="sr-only" role="status" aria-live="polite">
		{copied ? 'Code copied to clipboard.' : ''}
	</span>
</div>

<style>
	:global(pre .line) {
		display: block;
		padding-left: 2ch;
		text-indent: -2ch;
	}
	:global(.hljs-comment),
	:global(.hljs-quote) {
		color: var(--color-text-subtle);
	}
	:global(.hljs-keyword),
	:global(.hljs-selector-tag),
	:global(.hljs-literal) {
		color: var(--color-info);
	}
	:global(.hljs-string),
	:global(.hljs-title),
	:global(.hljs-section),
	:global(.hljs-attribute) {
		color: color-mix(in oklab, var(--color-primary) 70%, var(--color-base-content));
	}
	:global(.hljs-number),
	:global(.hljs-variable),
	:global(.hljs-template-variable) {
		color: var(--color-info);
	}
	:global(.hljs-built_in),
	:global(.hljs-type),
	:global(.hljs-symbol) {
		color: var(--color-info);
	}
	:global(.nordic-code .hljs-comment),
	:global(.nordic-code .hljs-quote) {
		color: #6b7682;
	}
	:global(.nordic-code .hljs-keyword),
	:global(.nordic-code .hljs-selector-tag),
	:global(.nordic-code .hljs-literal),
	:global(.nordic-code .hljs-string),
	:global(.nordic-code .hljs-title),
	:global(.nordic-code .hljs-section),
	:global(.nordic-code .hljs-attribute),
	:global(.nordic-code .hljs-number),
	:global(.nordic-code .hljs-variable),
	:global(.nordic-code .hljs-template-variable),
	:global(.nordic-code .hljs-built_in),
	:global(.nordic-code .hljs-type),
	:global(.nordic-code .hljs-symbol) {
		color: #cfd8e0;
	}
	:global(.nordic-code pre .flag),
	:global(.nordic-code pre .ph) {
		color: #a9b5c1;
	}
</style>
