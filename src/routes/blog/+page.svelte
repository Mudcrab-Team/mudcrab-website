<script lang="ts">
	import { BLOG_PROJECT_LABELS, formatBlogDate } from '#lib/blog.ts';
	import { buildResponsiveSrcset } from '#lib/images.ts';
	import Seo from '../../components/Seo.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const heroSrc = '/images/roadmap-journal.webp';
	const heroSrcset = buildResponsiveSrcset(heroSrc);
</script>

<svelte:head>
	{#if heroSrcset}
		<link
			rel="preload"
			as="image"
			href={heroSrc}
			imagesrcset={heroSrcset}
			imagesizes="100vw"
			fetchpriority="high"
		/>
	{/if}
</svelte:head>

<Seo
	title="Blog"
	description="Weekly changelogs and development notes for Mudcrab, skyrim_decomp and skyrim-devtools, in full."
	path="/blog"
/>

<main id="main" tabindex="-1" data-theme="mudcrab" class="nordic-page min-h-[100svh] text-[#e6ebf0]">
	<!-- Full-bleed dark cold-graded journal masthead -->
	<header class="masthead relative isolate overflow-hidden pt-28 pb-7 md:pt-36 md:pb-8">
		<div class="masthead-media absolute inset-0 -z-10" aria-hidden="true">
			<picture class="block h-full w-full">
				{#if heroSrcset}
					<source type="image/webp" srcset={heroSrcset} sizes="100vw" />
				{/if}
				<img
					src={heroSrc}
					srcset={heroSrcset}
					sizes="100vw"
					alt=""
					width="1600"
					height="900"
					fetchpriority="high"
					decoding="async"
					class="masthead-art h-full w-full object-cover object-[center_45%]"
				/>
			</picture>
			<div class="masthead-veil absolute inset-0"></div>
		</div>

		<div class="page-container">
			<h1 class="page-title">Blog</h1>
			<div class="page-rule mt-3.5" aria-hidden="true"></div>
			<p class="page-lead mt-3.5 max-w-[46rem]">
				Weekly changelogs and development notes for Mudcrab, skyrim_decomp and skyrim-devtools — the
				full articles, as written.
			</p>
		</div>
	</header>

	<div class="page-container pb-16">
		<section class="mt-4" aria-label="Blog posts">
			{#if data.posts.length === 0}
				<div class="border border-white/10 bg-[#0b1016] p-6">
					<p class="m-0 text-sm font-medium text-[#e6ebf0]">No posts yet</p>
					<p class="mt-1.5 mb-0 text-sm text-[#9aa5b0]">
						Weekly changelogs and development notes will appear here.
					</p>
					<a href="/releases" class="read-link mt-4 inline-block">Browse recent releases &rarr;</a>
				</div>
			{:else}
				<ul class="m-0 grid list-none gap-5 p-0 md:grid-cols-2">
					{#each data.posts as post, i (post.slug)}
						{@const featured = i === 0}
						<li>
							<article
								class={[
									'post-card relative flex h-full flex-col gap-3.5',
									{ 'is-featured': featured }
								]}
							>
								<span class={featured ? 'active-frame' : 'corners'} aria-hidden="true">
									<span class="c tl"></span>
									<span class="c tr"></span>
									<span class="c bl"></span>
									<span class="c br"></span>
								</span>

								<div class="relative z-10 flex flex-wrap items-center gap-3">
									<span class="project-pill inline-flex items-center gap-1.5">
										<span class="pill-diamond" aria-hidden="true"></span>
										<span>{BLOG_PROJECT_LABELS[post.project]}</span>
									</span>
									<time datetime={post.date} class="text-xs text-[#8d98a3]">
										{formatBlogDate(post.date)}
									</time>
								</div>

								<h2 class="post-title relative z-10">
									<a href="/blog/{post.slug}" class="post-link">
										{post.title}
									</a>
								</h2>

								<p class="post-desc relative z-10">{post.description}</p>

								<div class="relative z-10 mt-auto flex flex-wrap items-end justify-between gap-3 pt-2">
									{#if post.tags.length > 0}
										<ul class="m-0 flex list-none flex-wrap gap-1.5 p-0" aria-label="Tags">
											{#each post.tags as tag (tag)}
												<li class="tag-pill">{tag}</li>
											{/each}
										</ul>
									{:else}
										<span></span>
									{/if}
									<a href="/blog/{post.slug}" class="read-link">
										Read article<span class="sr-only">: {post.title}</span> &rarr;
									</a>
								</div>
							</article>
						</li>
					{/each}
				</ul>
			{/if}
		</section>
	</div>

	<!-- Minimal Nordic footer bar -->
	<footer class="border-t border-white/10 bg-[#070a0d] py-5">
		<div class="page-container">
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

	.page-container {
		width: calc(100% - (var(--page-gutter) * 2));
		max-width: 62rem;
		margin-inline: auto;
	}

	.masthead-media {
		mask-image: linear-gradient(180deg, black 0%, black 70%, transparent 100%);
	}
	.masthead-art {
		filter: saturate(0.24) brightness(0.56) contrast(1.18);
	}
	.masthead-veil {
		background:
			linear-gradient(180deg, rgb(7 10 13 / 0.42) 0%, rgb(7 10 13 / 0.62) 65%, #070a0d 100%),
			linear-gradient(90deg, rgb(7 10 13 / 0.72) 0%, rgb(7 10 13 / 0.3) 55%, rgb(7 10 13 / 0.62) 100%);
	}

	.page-title {
		margin: 0;
		font-family: Georgia, 'Liberation Serif', 'DejaVu Serif', 'Times New Roman', serif;
		font-size: clamp(2.15rem, 4vw, 2.85rem);
		font-weight: 400;
		line-height: 1.1;
		letter-spacing: -0.01em;
		text-transform: none;
		color: #f2f5f8;
		text-shadow: 0 2px 24px rgb(0 0 0 / 0.7);
	}
	.page-rule {
		height: 1px;
		background: linear-gradient(
			90deg,
			rgb(255 255 255 / 0.24) 0%,
			rgb(255 255 255 / 0.14) 70%,
			transparent 100%
		);
	}
	.page-lead {
		margin-bottom: 0;
		font-size: clamp(1rem, 1.3vw, 1.08rem);
		color: #c2cbd4;
		text-shadow: 0 1px 12px rgb(0 0 0 / 0.85);
	}

	/* Blog post cards */
	.post-card {
		background: #0e1318;
		border: 1px solid #28333e;
		padding: 1.5rem 1.6rem;
		transition: border-color 150ms ease, background-color 150ms ease;
	}
	.post-card:hover {
		background: #121820;
		border-color: #465564;
	}
	.post-card.is-featured {
		background: #10161d;
		border-color: rgb(208 218 228 / 0.52);
	}
	.active-frame {
		pointer-events: none;
		position: absolute;
		inset: 4px;
		border: 1px solid rgb(208 218 228 / 0.26);
	}
	.corners {
		pointer-events: none;
		position: absolute;
		inset: 0;
	}
	.c {
		position: absolute;
		width: 6px;
		height: 6px;
		border: 1px solid #4d5b68;
	}
	.is-featured .c {
		border-color: rgb(225 232 238 / 0.7);
	}
	.tl {
		top: -1px;
		left: -1px;
		border-right: 0;
		border-bottom: 0;
	}
	.tr {
		top: -1px;
		right: -1px;
		border-left: 0;
		border-bottom: 0;
	}
	.bl {
		bottom: -1px;
		left: -1px;
		border-right: 0;
		border-top: 0;
	}
	.br {
		bottom: -1px;
		right: -1px;
		border-left: 0;
		border-top: 0;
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

	.post-title {
		margin: 0;
		font-family: Georgia, 'Liberation Serif', 'DejaVu Serif', 'Times New Roman', serif;
		font-size: clamp(1.2rem, 1.8vw, 1.38rem);
		font-weight: 400;
		line-height: 1.25;
		letter-spacing: -0.005em;
		text-transform: none;
	}
	.post-link {
		color: #edf1f5;
		text-decoration: none;
		transition: color 150ms ease;
	}
	.post-link:hover {
		color: #ffffff;
	}
	.post-desc {
		margin: 0;
		font-size: 0.92rem;
		line-height: 1.55;
		color: #9ba6b1;
	}
	.tag-pill {
		padding: 0.15rem 0.5rem;
		border: 1px solid #28333e;
		background: #0b1015;
		font-size: 0.72rem;
		color: #8d98a3;
	}
	.read-link {
		font-size: 0.85rem;
		color: #d3dce4;
		text-decoration: none;
		white-space: nowrap;
		border-bottom: 1px solid rgb(211 220 228 / 0.35);
		padding-bottom: 1px;
		transition: color 150ms ease, border-color 150ms ease;
	}
	.read-link:hover {
		color: #ffffff;
		border-color: #ffffff;
	}
</style>
