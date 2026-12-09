import type { RequestHandler } from './$types';
import { resolveSiteOrigin } from '$lib/site';
import { buildSitemapXml } from '$lib/server/feeds';
import { loadReleasesData } from '$lib/server/releases';

const PUBLIC_ROUTES = ['/', '/play', '/modding', '/releases', '/roadmap', '/feedback'] as const;

export const GET: RequestHandler = async ({ fetch, platform, url }) => {
	const origin = resolveSiteOrigin(url.origin, platform?.env?.PUBLIC_SITE_URL);
	const data = await loadReleasesData(fetch, platform);
	const lastmod = data.latestTimestamp;
	const xml = buildSitemapXml(
		origin,
		PUBLIC_ROUTES.map((path) => ({ path, lastmod }))
	);
	return new Response(xml, {
		headers: {
			'Content-Type': 'application/xml; charset=utf-8',
			'Cache-Control': 'public, max-age=300, s-maxage=3600'
		}
	});
};
