import type { RequestHandler } from './$types';
import { resolveSiteOrigin } from '#lib/site.ts';
import { buildAtomFeed, type AtomEntry } from '#lib/server/feeds.ts';
import { loadReleasesData, type ReleasesData } from '#lib/server/releases.ts';
import { prerendered } from '#lib/server/prerendered.ts';
import { describeTitle } from '#lib/plain.ts';

export const GET: RequestHandler = async ({ fetch, platform, url }) => {
	const origin = resolveSiteOrigin(url.origin, platform?.env?.PUBLIC_SITE_URL);
	const data = await prerendered<ReleasesData>(platform, url, '/releases/data.json', () =>
		loadReleasesData(fetch, platform)
	);

	const releaseEntries: AtomEntry[] = (data.releases ?? []).map((r) => ({
		id: r.html_url || `${origin}/releases#${r.tag_name}`,
		title: r.name || r.tag_name,
		url: r.html_url || `${origin}/releases`,
		updated: r.published_at || data.latestTimestamp,
		summary: r.body ? r.body.slice(0, 280) : undefined
	}));

	const changeEntries: AtomEntry[] = (data.changes ?? []).slice(0, 30).map((c) => {
		const described = describeTitle(c.title);
		return {
			id: c.url || `${origin}/releases#pr-${c.number}`,
			title: `${described.title} (PR #${c.number})`,
			url: c.url || `${origin}/releases`,
			updated: c.mergedAt,
			summary: `${described.area} — ${described.kind || 'change'}`
		};
	});

	const entries = [...releaseEntries, ...changeEntries];
	const xml = buildAtomFeed(origin, entries, data.latestTimestamp);

	return new Response(xml, {
		headers: { 'Content-Type': 'application/atom+xml; charset=utf-8' }
	});
};
