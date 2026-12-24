<script lang="ts">
	import { BLOG_PROJECT_LABELS, formatBlogDate } from '#lib/blog.ts';
	import Badge from '../../components/Badge.svelte';
	import PageHero from '../../components/PageHero.svelte';
	import Seo from '../../components/Seo.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<Seo
	title="Blog"
	description="Weekly changelogs and development notes for Mudcrab, skyrim_decomp and skyrim-devtools, in full."
	path="/blog"
/>

<main id="main" tabindex="-1" class="pb-12 lg:pb-16">
	<PageHero title="Blog" image="/images/roadmap-journal.webp" compact>
		<p>
			Weekly changelogs and development notes for Mudcrab, skyrim_decomp and skyrim-devtools — the
			full articles, as written.
		</p>
	</PageHero>

	<section class="section-y" aria-label="Blog posts">
		{#if data.posts.length === 0}
			<p class="text-body">No posts yet.</p>
		{:else}
			<ul class="m-0 grid list-none gap-6 p-0 md:grid-cols-2">
				{#each data.posts as post (post.slug)}
					<li>
						<article
							class="flex h-full flex-col gap-3 rounded-[var(--radius-md)] border border-secondary/40 bg-base-200/70 p-6"
						>
							<div class="flex flex-wrap items-center gap-3">
								<Badge tone="accent">{BLOG_PROJECT_LABELS[post.project]}</Badge>
								<time datetime={post.date} class="text-caption text-base-content/70">
									{formatBlogDate(post.date)}
								</time>
							</div>
							<h2 class="text-h3 font-display font-semibold">
								<a href="/blog/{post.slug}" class="no-underline hover:text-primary">
									{post.title}
								</a>
							</h2>
							<p class="text-body">{post.description}</p>
							{#if post.tags.length > 0}
								<ul class="m-0 mt-auto flex list-none flex-wrap gap-2 p-0" aria-label="Tags">
									{#each post.tags as tag (tag)}
										<li><Badge>{tag}</Badge></li>
									{/each}
								</ul>
							{/if}
						</article>
					</li>
				{/each}
			</ul>
		{/if}
	</section>
</main>
