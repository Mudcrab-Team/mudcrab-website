import { getRequestEvent, query } from '$app/server';
import { loadReleasesData } from '#lib/server/releases.ts';

/** Remote query for Mudcrab GitHub releases and merged changelog entries. */
export const getReleasesData = query(async () => {
	const { fetch, platform } = getRequestEvent();
	return loadReleasesData(fetch, platform);
});
