<script lang="ts">
	import { BLOG_PROJECT_LABELS, formatBlogDate } from '#lib/blog.ts';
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

<main id="main" tabindex="-1" data-theme="mudcrab" class="nordic-page min-h-[100svh] text-[#e6ebf0]">
	<article class="article-container pt-28 pb-16 lg:pt-36">
		<a href="/blog" class="back-link">&larr; All blog posts</a>

		<header class="mt-6 mb-10">
			<div class="flex flex-wrap items-center gap-3">
				<span class="project-pill inline-flex items-center gap-1.5">
					<span class="pill-diamond" aria-hidden="true"></span>
					<span>{BLOG_PROJECT_LABELS[post.project]}</span>
				</span>
				<time datetime={post.date} class="text-xs text-[#8d98a3]">
					{formatBlogDate(post.date)}
				</time>
			</div>
			<h1 class="article-title mt-4">{post.title}</h1>
			<p class="article-lead mt-4">{post.description}</p>
			<div class="article-rule mt-6" aria-hidden="true"></div>
		</header>

		<!-- Rendered at build time from trusted markdown in content/blog (raw HTML is escaped). -->
		<!-- eslint-disable-next-line svelte/no-at-html-tags -->
		<div class="blog-body">{@html post.html}</div>

		<footer class="mt-12 border-t border-white/10 pt-6">
			<a href="/blog" class="back-link">&larr; All blog posts</a>
		</footer>
	</article>

	<!-- Minimal Nordic footer bar -->
	<footer class="border-t border-white/10 bg-[#070a0d] py-5">
		<div class="article-container">
			<p class="m-0 flex flex-wrap items-center gap-3 text-[0.8125rem] tracking-[0.02em] text-[#8d98a3]">
				<span>Engine: Bevy</span>
				<span class="opacity-65" aria-hidden="true">•</span>
				<span>Open Source</span>
				<span class="opacity-65" aria-hidden="true">•</span>
				<span>Built by fans</span>
			</p>
		</div>
	</footer>
</main>

<style>
	.nordic-page {
		background-color: #070a0d;
	}
	.article-container {
		width: calc(100% - (var(--page-gutter) * 2));
		max-width: 48rem;
		margin-inline: auto;
	}
	.back-link {
		font-size: 0.875rem;
		color: #9ba6b1;
		text-decoration: none;
		transition: color 150ms ease;
	}
	.back-link:hover {
		color: #ffffff;
	}
	.project-pill {
		padding: 0.2rem 0.6rem;
		border: 1px solid #3c4a58;
		background: #161f28;
		font-size: 0.7rem;
		font-weight: 600;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: #cbd5df;
	}
	.pill-diamond {
		width: 0.35rem;
		height: 0.35rem;
		background: #cbd5df;
		transform: rotate(45deg);
	}
	.article-title {
		margin-bottom: 0;
		font-family: Georgia, 'Liberation Serif', 'DejaVu Serif', 'Times New Roman', serif;
		font-size: clamp(1.9rem, 3.6vw, 2.65rem);
		font-weight: 400;
		line-height: 1.12;
		letter-spacing: -0.01em;
		text-transform: none;
		color: #f2f5f8;
	}
	.article-lead {
		margin-bottom: 0;
		font-size: clamp(1rem, 1.3vw, 1.12rem);
		line-height: 1.55;
		color: #aeb8c2;
	}
	.article-rule {
		height: 1px;
		background: linear-gradient(
			90deg,
			rgb(255 255 255 / 0.24) 0%,
			rgb(255 255 255 / 0.12) 70%,
			transparent 100%
		);
	}

	.blog-body {
		font-size: 1rem;
		line-height: 1.7;
		color: #c5ced7;
		overflow-wrap: break-word;
	}
	.blog-body > :global(* + *) {
		margin-top: 1.05rem;
	}
	.blog-body :global(h2) {
		font-family: Georgia, 'Liberation Serif', 'DejaVu Serif', 'Times New Roman', serif;
		font-size: clamp(1.4rem, 2.2vw, 1.75rem);
		font-weight: 400;
		line-height: 1.22;
		text-transform: none;
		color: #eef2f6;
		margin-top: 2.5rem;
	}
	.blog-body :global(h3) {
		font-family: Georgia, 'Liberation Serif', 'DejaVu Serif', 'Times New Roman', serif;
		font-size: 1.25rem;
		font-weight: 400;
		line-height: 1.28;
		text-transform: none;
		color: #e6ebf0;
		margin-top: 2rem;
	}
	.blog-body :global(h4),
	.blog-body :global(h5),
	.blog-body :global(h6) {
		font-size: 1.05rem;
		font-weight: 600;
		color: #e6ebf0;
		margin-top: 1.5rem;
	}
	.blog-body :global(a) {
		color: #e3eaf0;
		text-decoration: underline;
		text-decoration-color: rgb(227 234 240 / 0.35);
		text-underline-offset: 0.18em;
	}
	.blog-body :global(a:hover) {
		color: #ffffff;
		text-decoration-color: #ffffff;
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
		border-left: 2px solid #5a6977;
		padding-left: 1rem;
		color: #9aa5b0;
	}
	.blog-body :global(code) {
		font-family: var(--font-mono);
		font-size: 0.88em;
		background: #10161d;
		border: 1px solid #28333e;
		color: #dce3ea;
		padding: 0.1em 0.35em;
	}
	.blog-body :global(pre) {
		overflow-x: auto;
		border: 1px solid #28333e;
		background: #0b1015;
		padding: 1rem;
	}
	.blog-body :global(pre code) {
		border: 0;
		background: none;
		padding: 0;
	}
	.blog-body :global(.blog-table) {
		overflow-x: auto;
	}
	.blog-body :global(table) {
		border-collapse: collapse;
		width: 100%;
		font-size: 0.875rem;
	}
	.blog-body :global(th),
	.blog-body :global(td) {
		border: 1px solid #28333e;
		padding: 0.5rem 0.65rem;
		text-align: left;
		vertical-align: top;
	}
	.blog-body :global(thead th) {
		background: #0e1318;
		color: #e6ebf0;
	}
	.blog-body :global(.blog-figure) {
		margin: 1.5rem 0;
	}
	.blog-body :global(.blog-figure img),
	.blog-body :global(p > img) {
		max-width: 100%;
		height: auto;
		border: 1px solid #28333e;
	}
	.blog-body :global(.blog-figure figcaption) {
		margin-top: 0.5rem;
		font-size: 0.82rem;
		font-style: italic;
		color: #8d98a3;
		text-align: center;
	}
	.blog-body :global(hr) {
		border: none;
		border-top: 1px solid rgb(255 255 255 / 0.12);
		margin: 2rem 0;
	}
	/* Cold monochrome highlight.js tokens */
	.blog-body :global(.hljs-comment),
	.blog-body :global(.hljs-quote) {
		color: #6b7682;
	}
	.blog-body :global(.hljs-keyword),
	.blog-body :global(.hljs-selector-tag),
	.blog-body :global(.hljs-literal),
	.blog-body :global(.hljs-string),
	.blog-body :global(.hljs-title),
	.blog-body :global(.hljs-section),
	.blog-body :global(.hljs-attribute),
	.blog-body :global(.hljs-number),
	.blog-body :global(.hljs-variable),
	.blog-body :global(.hljs-template-variable),
	.blog-body :global(.hljs-built_in),
	.blog-body :global(.hljs-type),
	.blog-body :global(.hljs-symbol) {
		color: #cfd8e0;
	}
</style>
