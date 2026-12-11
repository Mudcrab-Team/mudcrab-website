import type { RequestHandler } from './$types';
import { resolveSiteOrigin } from '#lib/site.ts';
import { buildRobotsTxt } from '#lib/server/feeds.ts';

export const GET: RequestHandler = ({ url, platform }) => {
	const origin = resolveSiteOrigin(url.origin, platform?.env?.PUBLIC_SITE_URL);
	return new Response(buildRobotsTxt(origin), {
		headers: {
			'Content-Type': 'text/plain; charset=utf-8'
		}
	});
};
