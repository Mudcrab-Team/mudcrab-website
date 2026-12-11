import { building } from '$app/env';
import { GITHUB_TOKEN } from '$app/env/private';
import snapshot from '#lib/server/changes-snapshot.json';

export interface ReleaseAsset {
	name: string;
	browser_download_url: string;
	size: number;
}

export interface Release {
	name: string;
	html_url: string;
	tag_name: string;
	prerelease: boolean;
	published_at: string;
	body: string;
	assets: ReleaseAsset[];
}

export type Change = { number: number; title: string; url: string; mergedAt: string };

const HEADERS = {
	'User-Agent': 'Mudcrab-Website (+https://github.com/Mudcrab-Team/mudcrab)',
	Accept: 'application/vnd.github.v3+json'
};
const API = 'https://api.github.com/repos/Mudcrab-Team/mudcrab';
const TIMEOUT_MS = 15_000;

async function github<T>(fetch: typeof globalThis.fetch, path: string, token?: string): Promise<T> {
	const headers: Record<string, string> = token
		? { ...HEADERS, Authorization: `Bearer ${token}` }
		: HEADERS;
	const res = await fetch(`${API}${path}`, { headers, signal: AbortSignal.timeout(TIMEOUT_MS) });
	if (!res.ok) throw new Error(`GitHub responded with HTTP ${res.status}`);
	return res.json();
}

/** Recently merged features, fixes and speed-ups. */
async function loadChanges(fetch: typeof globalThis.fetch, token?: string): Promise<Change[]> {
	const pulls = await github<
		{
			number: number;
			title: string;
			html_url: string;
			merged_at: string | null;
		}[]
	>(fetch, '/pulls?state=closed&base=main&sort=updated&direction=desc&per_page=100', token);

	return pulls
		.filter((p) => p.merged_at && /^(feat|fix|perf)\b/i.test(p.title))
		.sort((a, b) => Date.parse(b.merged_at!) - Date.parse(a.merged_at!))
		.slice(0, 60)
		.map((p) => ({
			number: p.number,
			title: p.title,
			url: p.html_url,
			mergedAt: p.merged_at!
		}));
}

/**
 * Fetches both feeds in parallel. Routes using this are prerendered, so GitHub is only
 * contacted at build time and visitors never wait on it. A failed build keeps the last
 * good deploy; outside the build (dev) a failed feed degrades to the committed snapshot.
 */
export async function loadReleasesData(fetch: typeof globalThis.fetch, platform?: App.Platform) {
	const token = platform?.env?.GITHUB_TOKEN ?? GITHUB_TOKEN;
	const [changesResult, releasesResult] = await Promise.allSettled([
		loadChanges(fetch, token),
		github<Release[]>(fetch, '/releases', token)
	]);
	for (const result of [changesResult, releasesResult]) {
		if (result.status === 'rejected') console.error('GitHub request failed:', result.reason);
	}
	const changes = changesResult.status === 'fulfilled' ? changesResult.value : undefined;
	const releases = releasesResult.status === 'fulfilled' ? releasesResult.value : undefined;

	const live = Boolean(changes && releases);
	if (building && !live) throw new Error('GitHub data unavailable; keeping the previous deploy');
	return {
		live,
		changes: changes ?? (snapshot.changes as Change[]),
		releases: releases ?? [],
		releasesUnknown: !releases,
		savedAt: live ? null : snapshot.savedAt,
		latestTimestamp:
			releases?.[0]?.published_at ??
			changes?.[0]?.mergedAt ??
			(snapshot.changes as Change[])[0]?.mergedAt ??
			snapshot.savedAt
	};
}

export type ReleasesData = Awaited<ReturnType<typeof loadReleasesData>>;
