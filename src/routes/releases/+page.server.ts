import type { PageServerLoad } from './$types';
import { loadReleasesData } from '$lib/server/releases';

export const prerender = false;

export const load: PageServerLoad = async ({ fetch, setHeaders, platform }) => {
	const data = await loadReleasesData(fetch, platform);
	// Cache on Cloudflare CDN for 5 minutes, client for 1 minute, only when both feeds are current
	setHeaders({ 'cache-control': data.live ? 'public, max-age=60, s-maxage=300' : 'no-store' });

	return {
		changes: data.changes,
		releases: data.releases,
		releasesUnknown: data.releasesUnknown,
		savedAt: data.savedAt
	};
};
