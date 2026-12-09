export type SwStrategy =
	| 'precache'
	| 'static-cache-first'
	| 'html-network-first'
	| 'image-swr'
	| 'bypass';

export interface SwRequestLike {
	url: string | URL;
	method: string;
	mode?: string;
	destination?: string;
	headers?: Headers | Record<string, string | undefined>;
	origin?: string;
}

export interface CacheableResponseLike {
	status: number;
	type?: string;
	headers?: { get(name: string): string | null };
}

const BYPASS_EXACT_PATHS = new Set(['/sitemap.xml', '/robots.txt', '/releases/feed.xml']);
const IMAGE_FONT_EXT_RE = /\.(?:png|jpe?g|webp|avif|gif|svg|ico|woff2?|ttf|otf)$/i;

function getHeader(
	headers: Headers | Record<string, string | undefined> | undefined,
	name: string
): string | undefined {
	if (!headers) return undefined;
	if (typeof (headers as Headers).get === 'function') {
		return (headers as Headers).get(name) ?? undefined;
	}
	const lower = name.toLowerCase();
	for (const [k, v] of Object.entries(headers as Record<string, string | undefined>)) {
		if (k.toLowerCase() === lower) return v;
	}
	return undefined;
}

export function decide(req: SwRequestLike, precachePaths?: ReadonlySet<string>): SwStrategy {
	const url =
		req.url instanceof URL ? req.url : new URL(req.url, req.origin ?? 'https://mudcrab.invalid');

	if (req.origin && url.origin !== req.origin) {
		return 'bypass';
	}

	const path = url.pathname;
	if (path === '/feedback' || path.startsWith('/feedback/')) {
		return 'bypass';
	}
	if (req.method.toUpperCase() !== 'GET') {
		return 'bypass';
	}
	if (path === '/api' || path.startsWith('/api/') || BYPASS_EXACT_PATHS.has(path)) {
		return 'bypass';
	}
	if (getHeader(req.headers, 'range') !== undefined) {
		return 'bypass';
	}
	if (getHeader(req.headers, 'authorization') !== undefined) {
		return 'bypass';
	}
	const cacheControl = getHeader(req.headers, 'cache-control');
	if (cacheControl && cacheControl.toLowerCase().includes('no-store')) {
		return 'bypass';
	}

	if (path.startsWith('/_app/immutable/')) {
		return 'static-cache-first';
	}
	if (precachePaths?.has(path)) {
		return 'precache';
	}
	if (req.mode === 'navigate' || req.destination === 'document') {
		return 'html-network-first';
	}
	if (
		req.destination === 'image' ||
		req.destination === 'font' ||
		(!req.destination && IMAGE_FONT_EXT_RE.test(path))
	) {
		return 'image-swr';
	}
	return 'bypass';
}

export function cacheNameForVersion(version: string): string {
	return `mudcrab-${version}`;
}

export function runtimeCacheNameForVersion(version: string): string {
	return `mudcrab-runtime-${version}`;
}

export function selectStaleCaches(
	keys: readonly string[],
	currentCaches: readonly string[],
	prefix = 'mudcrab-'
): string[] {
	return keys.filter((key) => key.startsWith(prefix) && !currentCaches.includes(key));
}

export function selectEvictions(keys: readonly string[], maxEntries: number): string[] {
	if (maxEntries <= 0) return [...keys];
	if (keys.length <= maxEntries) return [];
	return keys.slice(0, keys.length - maxEntries);
}

export function isCacheableResponse(res: CacheableResponseLike): boolean {
	if (res.status !== 200) return false;
	if (res.type === 'opaque') return false;
	const cacheControl = res.headers?.get('cache-control');
	if (cacheControl && cacheControl.toLowerCase().includes('no-store')) return false;
	return true;
}
