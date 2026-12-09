import { cached } from '$lib/server/cache';
import snapshot from '$lib/server/changes-snapshot.json';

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
const TTL = 10 * 60_000;

async function github<T>(fetch: typeof globalThis.fetch, path: string, token?: string): Promise<T> {
	const headers: Record<string, string> = token
		? { ...HEADERS, Authorization: `Bearer ${token}` }
		: HEADERS;
	const res = await fetch(`${API}${path}`, { headers });
	if (!res.ok) throw new Error(`GitHub responded with HTTP ${res.status}`);
	return res.json();
}

/** Recently merged features, fixes and speed-ups. */
async function loadChanges(fetch: typeof globalThis.fetch, token?: string): Promise<Change[]> {
	const pulls = await github<
		{ number: number; title: string; html_url: string; merged_at: string | null }[]
	>(fetch, '/pulls?state=closed&base=main&sort=updated&direction=desc&per_page=100', token);
	return pulls
		.filter((p) => p.merged_at && /^(feat|fix|perf)\b/i.test(p.title))
		.sort((a, b) => Date.parse(b.merged_at!) - Date.parse(a.merged_at!))
		.slice(0, 60)
		.map((p) => ({ number: p.number, title: p.title, url: p.html_url, mergedAt: p.merged_at! }));
}

export async function loadReleasesData(fetch: typeof globalThis.fetch, platform?: App.Platform) {
	const token = platform?.env?.GITHUB_TOKEN;
	const cacheOpts = {
		waitUntil: platform?.ctx?.waitUntil?.bind(platform.ctx),
		caches: platform?.caches
	};
	const [changes, releases] = await Promise.all([
		cached('changes', TTL, () => loadChanges(fetch, token), cacheOpts),
		cached('releases', TTL, () => github<Release[]>(fetch, '/releases', token), cacheOpts)
	]);

	const live = Boolean(changes && releases && !changes.stale && !releases.stale);
	const savedAt = Math.min(
		changes?.savedAt ?? Date.parse(snapshot.savedAt),
		releases?.savedAt ?? Date.parse(snapshot.savedAt)
	);
	return {
		live,
		changes: changes?.value ?? (snapshot.changes as Change[]),
		releases: releases?.value ?? [],
		releasesUnknown: !releases,
		savedAt: live ? null : new Date(savedAt).toISOString(),
		latestTimestamp:
			releases?.value?.[0]?.published_at ??
			changes?.value?.[0]?.mergedAt ??
			(snapshot.changes as Change[])[0]?.mergedAt ??
			snapshot.savedAt
	};
}
