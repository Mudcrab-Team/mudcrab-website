/**
 * 2-tier cache for GitHub responses:
 * - Tier 1: per-isolate in-memory Map
 * - Tier 2: Cloudflare Workers Cache API (`caches.default`, per data center)
 *
 * Serves stale data up to 24h on upstream failure or during background revalidation,
 * and backs off failed upstream retries for 60s.
 */
type Entry = { value?: unknown; savedAt: number; retryAt: number };

export type EdgeResponse = {
	headers: { get(name: string): string | null };
	json(): Promise<unknown>;
};

export type EdgeCache = {
	match(request: string): Promise<EdgeResponse | undefined>;
	put(request: string, response: never): Promise<void>;
};

export type EdgeCacheStorage = {
	default?: EdgeCache;
};

export type CacheOptions = {
	waitUntil?: (promise: Promise<unknown>) => void;
	caches?: EdgeCacheStorage;
};

const store = new Map<string, Entry>();
const RETRY_MS = 60_000;
const MAX_STALE_MS = 24 * 60 * 60_000;
const CACHE_ORIGIN = 'https://cache.mudcrab.invalid';
const SAVED_AT_HEADER = 'X-Saved-At';

function edgeKey(key: string): string {
	return `${CACHE_ORIGIN}/${encodeURIComponent(key)}`;
}

function getEdgeCache(customCaches?: EdgeCacheStorage): EdgeCache | undefined {
	try {
		const storage = customCaches ?? (globalThis as unknown as { caches?: EdgeCacheStorage }).caches;
		return storage?.default;
	} catch {
		return undefined;
	}
}

async function readEdge<T>(
	edge: EdgeCache | undefined,
	key: string
): Promise<{ value: T; savedAt: number } | null> {
	if (!edge) return null;
	try {
		const res = await edge.match(edgeKey(key));
		if (!res) return null;
		const savedHeader = res.headers.get(SAVED_AT_HEADER);
		const savedAt = savedHeader ? Number(savedHeader) : 0;
		if (!Number.isFinite(savedAt) || savedAt <= 0) return null;
		const value = (await res.json()) as T;
		return { value, savedAt };
	} catch {
		return null;
	}
}

async function writeEdge<T>(
	edge: EdgeCache | undefined,
	key: string,
	value: T,
	savedAt: number,
	ttlMs: number
): Promise<void> {
	if (!edge) return;
	try {
		const ttlSec = Math.max(1, Math.floor(ttlMs / 1000));
		const res = new Response(JSON.stringify(value), {
			headers: {
				'Content-Type': 'application/json',
				'Cache-Control': `s-maxage=${ttlSec}, stale-while-revalidate=86400`,
				[SAVED_AT_HEADER]: String(savedAt)
			}
		});
		await (edge.put as (req: string, res: Response) => Promise<void>)(edgeKey(key), res);
	} catch {
		// Edge cache is best-effort; never fail the request if put fails.
	}
}

export function getCacheAgeSeconds(key: string): number | null {
	const entry = store.get(key);
	if (!entry || entry.value === undefined || !entry.savedAt) return null;
	return Math.max(0, Math.floor((Date.now() - entry.savedAt) / 1000));
}

export function clearMemoryCache(): void {
	store.clear();
}

export async function cached<T>(
	key: string,
	ttlMs: number,
	load: () => Promise<T>,
	options?: CacheOptions
): Promise<{ value: T; savedAt: number; stale: boolean } | null> {
	const now = Date.now();
	const edge = getEdgeCache(options?.caches);
	let entry = store.get(key) ?? { savedAt: 0, retryAt: 0 };

	if (entry.value === undefined) {
		const fromEdge = await readEdge<T>(edge, key);
		if (fromEdge && now - fromEdge.savedAt < MAX_STALE_MS) {
			entry = { value: fromEdge.value, savedAt: fromEdge.savedAt, retryAt: entry.retryAt };
			store.set(key, entry);
		}
	}

	const has = entry.value !== undefined;
	const age = now - entry.savedAt;
	const canServeStale = has && age < MAX_STALE_MS;

	if (has && age < ttlMs) {
		return { value: entry.value as T, savedAt: entry.savedAt, stale: false };
	}

	const refresh = async (): Promise<{ value: T; savedAt: number } | null> => {
		const attemptAt = Date.now();
		try {
			const value = await load();
			store.set(key, { value, savedAt: attemptAt, retryAt: 0 });
			await writeEdge(edge, key, value, attemptAt, ttlMs);
			return { value, savedAt: attemptAt };
		} catch (err) {
			console.error(`GitHub request for ${key} failed:`, err);
			const current = store.get(key) ?? entry;
			store.set(key, { ...current, retryAt: attemptAt + RETRY_MS });
			return null;
		}
	};

	if (canServeStale) {
		if (options?.waitUntil) {
			if (now >= entry.retryAt) {
				options.waitUntil(refresh());
			}
			return { value: entry.value as T, savedAt: entry.savedAt, stale: true };
		}
		if (now >= entry.retryAt) {
			const fresh = await refresh();
			if (fresh) return { value: fresh.value, savedAt: fresh.savedAt, stale: false };
		}
		return { value: entry.value as T, savedAt: entry.savedAt, stale: true };
	}

	if (now >= entry.retryAt) {
		const fresh = await refresh();
		if (fresh) return { value: fresh.value, savedAt: fresh.savedAt, stale: false };
	}

	return null;
}
