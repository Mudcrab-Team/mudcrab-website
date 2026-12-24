import type { RequestHandler } from './$types';
import { resolveSiteOrigin } from '#lib/site.ts';
import { buildSitemapXml } from '#lib/server/feeds.ts';
import { listBlogPosts } from '#lib/server/blog.ts';

const PUBLIC_ROUTES = [
	'/',
	'/play',
	'/modding',
	'/releases',
	'/roadmap',
	'/blog',
	'/feedback'
] as const;

export const GET: RequestHandler = ({ platform, url }) => {
	const origin = resolveSiteOrigin(url.origin, platform?.env?.PUBLIC_SITE_URL);
	// A broken post must not take the whole sitemap down with it: the build validates
	// blog content, but if loading still fails at runtime the static routes are served
	// without the blog entries instead of returning an error to crawlers.
	let blogEntries: { path: string; lastmod: string }[] = [];
	try {
		blogEntries = listBlogPosts().map((post) => ({
			path: `/blog/${post.slug}`,
			lastmod: post.date
		}));
	} catch (error) {
		console.error('sitemap: blog posts failed to load, serving static routes only', error);
	}
	const xml = buildSitemapXml(origin, [...PUBLIC_ROUTES.map((path) => ({ path })), ...blogEntries]);
	return new Response(xml, {
		headers: {
			'Content-Type': 'application/xml; charset=utf-8'
		}
	});
};
