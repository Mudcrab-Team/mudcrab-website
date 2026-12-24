<script lang="ts">
	import { BLOG_PROJECT_LABELS, formatBlogDate } from '#lib/blog.ts';
	import Badge from '../../../components/Badge.svelte';
	import Seo from '../../../components/Seo.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const post = $derived(data.post);
</script>

<Seo
	title={post.title}
	description={post.description}
	path="/blog/{post.slug}"
	image={post.cover}
	type="article"
/>

<main id="main" tabindex="-1" class="pb-12 lg:pb-16">
	<article class="mx-auto max-w-[var(--content-narrow)] pt-28 lg:pt-36">
		<header class="mb-10">
			<div class="flex flex-wrap items-center gap-3">
				<Badge tone="accent">{BLOG_PROJECT_LABELS[post.project]}</Badge>
				<time datetime={post.date} class="text-caption text-base-content/70">
					{formatBlogDate(post.date)}
				</time>
			</div>
			<h1 class="text-h1 mt-4 font-display font-semibold">{post.title}</h1>
			<p class="text-lead mt-4">{post.description}</p>
			<div
				class="mt-6 h-px bg-gradient-to-r from-primary via-secondary to-transparent"
				aria-hidden="true"
			></div>
		</header>

		<!-- Rendered at build time from trusted markdown in content/blog (raw HTML is escaped). -->
		<!-- eslint-disable-next-line svelte/no-at-html-tags -->
		<div class="blog-body">{@html post.html}</div>

		<footer class="mt-12 border-t border-secondary/40 pt-6">
			<a href="/blog" class="text-body">← All blog posts</a>
		</footer>
	</article>
</main>

<style>
	.blog-body {
		font-size: var(--text-body);
		line-height: var(--leading-normal);
		overflow-wrap: break-word;
	}
	.blog-body > :global(* + *) {
		margin-top: 1rem;
	}
	.blog-body :global(h2) {
		font-family: var(--font-display);
		font-size: var(--text-h2);
		font-weight: 600;
		line-height: var(--leading-tight);
		margin-top: 2.5rem;
	}
	.blog-body :global(h3) {
		font-family: var(--font-display);
		font-size: var(--text-h3);
		font-weight: 600;
		line-height: var(--leading-tight);
		margin-top: 2rem;
	}
	.blog-body :global(h4),
	.blog-body :global(h5),
	.blog-body :global(h6) {
		font-size: var(--text-lead);
		font-weight: 700;
		margin-top: 1.5rem;
	}
	.blog-body :global(a) {
		color: var(--color-link);
		text-underline-offset: 0.15em;
	}
	.blog-body :global(ul),
	.blog-body :global(ol) {
		padding-left: 1.5rem;
	}
	.blog-body :global(ul) {
		list-style: disc;
	}
	.blog-body :global(ol) {
		list-style: decimal;
	}
	.blog-body :global(li + li) {
		margin-top: 0.35rem;
	}
	.blog-body :global(blockquote) {
		border-left: 2px solid var(--color-primary);
		padding-left: 1rem;
		color: var(--color-text-muted);
	}
	.blog-body :global(code) {
		font-family: var(--font-mono);
		font-size: 0.92em;
		background: var(--color-surface-inset);
		border-radius: var(--radius-sm);
		padding: 0.1em 0.35em;
	}
	.blog-body :global(pre) {
		overflow-x: auto;
		border-left: 2px solid var(--color-primary);
		background: var(--color-base-200);
		padding: 1rem;
	}
	.blog-body :global(pre code) {
		background: none;
		padding: 0;
	}
	.blog-body :global(.blog-table) {
		overflow-x: auto;
	}
	.blog-body :global(table) {
		border-collapse: collapse;
		width: 100%;
		font-size: var(--text-caption);
	}
	.blog-body :global(th),
	.blog-body :global(td) {
		border: 1px solid var(--color-border-strong);
		padding: 0.45rem 0.6rem;
		text-align: left;
		vertical-align: top;
	}
	.blog-body :global(thead th) {
		background: var(--color-base-200);
	}
	.blog-body :global(.blog-figure) {
		margin: 1.5rem 0;
	}
	.blog-body :global(.blog-figure img),
	.blog-body :global(p > img) {
		max-width: 100%;
		height: auto;
		border: 1px solid color-mix(in oklab, var(--color-secondary) 40%, transparent);
		border-radius: var(--radius-md);
	}
	.blog-body :global(.blog-figure figcaption) {
		margin-top: 0.5rem;
		font-size: var(--text-caption);
		font-style: italic;
		color: var(--color-text-muted);
		text-align: center;
	}
	.blog-body :global(hr) {
		border: none;
		border-top: 1px solid var(--color-border-strong);
		margin: 2rem 0;
	}
	/* highlight.js token colours, matching CodeBlock */
	.blog-body :global(.hljs-comment),
	.blog-body :global(.hljs-quote) {
		color: var(--color-text-subtle);
	}
	.blog-body :global(.hljs-keyword),
	.blog-body :global(.hljs-selector-tag),
	.blog-body :global(.hljs-literal) {
		color: var(--color-info);
	}
	.blog-body :global(.hljs-string),
	.blog-body :global(.hljs-title),
	.blog-body :global(.hljs-section),
	.blog-body :global(.hljs-attribute) {
		color: color-mix(in oklab, var(--color-primary) 70%, var(--color-base-content));
	}
	.blog-body :global(.hljs-number),
	.blog-body :global(.hljs-variable),
	.blog-body :global(.hljs-template-variable),
	.blog-body :global(.hljs-built_in),
	.blog-body :global(.hljs-type),
	.blog-body :global(.hljs-symbol) {
		color: var(--color-info);
	}
</style>
