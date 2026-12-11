import type { PageServerLoad } from './$types';
import { prerendered } from '$lib/server/prerendered';
import { loadReleasesData, type ReleasesData } from '$lib/server/releases';

export const prerender = false;

export const load: PageServerLoad = async ({ fetch, platform, url }) => {
	const { changes, releases, releasesUnknown, savedAt } = await prerendered<ReleasesData>(
		platform,
		url,
		'/releases/data.json',
		() => loadReleasesData(fetch, platform)
	);
	return { changes, releases, releasesUnknown, savedAt };
};
