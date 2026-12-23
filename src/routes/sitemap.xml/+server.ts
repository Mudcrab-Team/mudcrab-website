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
	const xml = buildSitemapXml(origin, [
		...PUBLIC_ROUTES.map((path) => ({ path })),
		...listBlogPosts().map((post) => ({ path: `/blog/${post.slug}`, lastmod: post.date }))
	]);
	return new Response(xml, {
		headers: {
			'Content-Type': 'application/xml; charset=utf-8'
		}
	});
};
