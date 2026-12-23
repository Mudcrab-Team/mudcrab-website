import type { RequestHandler } from './$types';
import { resolveSiteOrigin } from '#lib/site.ts';
import { buildAtomFeed, type AtomEntry } from '#lib/server/feeds.ts';
import { listBlogPosts } from '#lib/server/blog.ts';

// Rendered per request like releases/feed.xml, so entry URLs use the real origin.
export const prerender = false;

export const GET: RequestHandler = ({ platform, url }) => {
	const origin = resolveSiteOrigin(url.origin, platform?.env?.PUBLIC_SITE_URL);
	const posts = listBlogPosts();
	const entries: AtomEntry[] = posts.map((post) => ({
		id: `${origin}/blog/${post.slug}`,
		title: post.title,
		url: `${origin}/blog/${post.slug}`,
		updated: post.date,
		summary: post.description
	}));
	const xml = buildAtomFeed(origin, entries, posts[0]?.date ?? new Date(0).toISOString(), {
		path: '/blog/feed.xml',
		pagePath: '/blog',
		title: 'Mudcrab Blog',
		subtitle:
			'Weekly changelogs and development notes for Mudcrab, skyrim_decomp and skyrim-devtools.'
	});
	return new Response(xml, {
		headers: { 'Content-Type': 'application/atom+xml; charset=utf-8' }
	});
};
