/// <reference no-default-lib="true" />
/// <reference lib="esnext" />
/// <reference lib="webworker" />

import { build, files, version } from '$service-worker';
import {
	cacheNameForVersion,
	decide,
	isCacheableResponse,
	runtimeCacheNameForVersion,
	selectEvictions,
	selectStaleCaches
} from '$lib/sw/strategy';

declare const self: ServiceWorkerGlobalScope;

const PRECACHE_CACHE = cacheNameForVersion(version);
const RUNTIME_CACHE = runtimeCacheNameForVersion(version);
const MAX_RUNTIME_ENTRIES = 60;
const NAVIGATION_TIMEOUT_MS = 3000;

const PRECACHE_ASSETS = Array.from(new Set([...build, ...files, '/offline']));
const PRECACHE_SET = new Set(PRECACHE_ASSETS);

async function trimRuntimeCache(): Promise<void> {
	const cache = await caches.open(RUNTIME_CACHE);
	const requests = await cache.keys();
	const keys = requests.map((r) => r.url);
	const evict = selectEvictions(keys, MAX_RUNTIME_ENTRIES);
	await Promise.all(evict.map((url) => cache.delete(url)));
}

async function putRuntime(request: Request, response: Response): Promise<void> {
	if (!isCacheableResponse(response)) return;
	const cache = await caches.open(RUNTIME_CACHE);
	await cache.put(request, response);
	await trimRuntimeCache();
}

self.addEventListener('install', (event) => {
	event.waitUntil(caches.open(PRECACHE_CACHE).then((cache) => cache.addAll(PRECACHE_ASSETS)));
});

self.addEventListener('activate', (event) => {
	event.waitUntil(
		(async () => {
			const keys = await caches.keys();
			const stale = selectStaleCaches(keys, [PRECACHE_CACHE, RUNTIME_CACHE]);
			await Promise.all(stale.map((key) => caches.delete(key)));
			await self.clients.claim();
		})()
	);
});

self.addEventListener('message', (event) => {
	if (event.data && typeof event.data === 'object' && event.data.type === 'SKIP_WAITING') {
		void self.skipWaiting();
	}
});

async function handleCacheFirst(request: Request): Promise<Response> {
	const precache = await caches.open(PRECACHE_CACHE);
	const fromPrecache = await precache.match(request);
	if (fromPrecache) return fromPrecache;

	const runtime = await caches.open(RUNTIME_CACHE);
	const fromRuntime = await runtime.match(request);
	if (fromRuntime) return fromRuntime;

	const response = await fetch(request);
	if (isCacheableResponse(response)) {
		await putRuntime(request, response.clone());
	}
	return response;
}

async function handleNavigation(request: Request): Promise<Response> {
	const controller = new AbortController();
	const timer = setTimeout(() => controller.abort(), NAVIGATION_TIMEOUT_MS);
	try {
		const response = await fetch(request, { signal: controller.signal });
		clearTimeout(timer);
		if (isCacheableResponse(response)) {
			await putRuntime(request, response.clone());
		}
		return response;
	} catch {
		clearTimeout(timer);
		const runtime = await caches.open(RUNTIME_CACHE);
		const cached = (await runtime.match(request)) ?? (await caches.match(request));
		if (cached) return cached;

		const precache = await caches.open(PRECACHE_CACHE);
		const offline = await precache.match('/offline');
		if (offline) return offline;

		return new Response('Offline', {
			status: 503,
			headers: { 'Content-Type': 'text/plain; charset=utf-8' }
		});
	}
}

async function handleSwr(event: FetchEvent): Promise<Response> {
	const cache = await caches.open(RUNTIME_CACHE);
	const cached = (await cache.match(event.request)) ?? (await caches.match(event.request));

	const networkPromise = fetch(event.request)
		.then(async (response) => {
			if (isCacheableResponse(response)) {
				await putRuntime(event.request, response.clone());
			}
			return response;
		})
		.catch(() => cached);

	if (cached) {
		event.waitUntil(networkPromise.then(() => undefined));
		return cached;
	}

	const fresh = await networkPromise;
	if (fresh) return fresh;
	return new Response('', { status: 504 });
}

self.addEventListener('fetch', (event) => {
	const strategy = decide(
		{
			url: event.request.url,
			method: event.request.method,
			mode: event.request.mode,
			destination: event.request.destination,
			headers: event.request.headers,
			origin: self.location.origin
		},
		PRECACHE_SET
	);

	if (strategy === 'bypass') return;

	if (strategy === 'precache' || strategy === 'static-cache-first') {
		event.respondWith(handleCacheFirst(event.request));
		return;
	}

	if (strategy === 'html-network-first') {
		event.respondWith(handleNavigation(event.request));
		return;
	}

	if (strategy === 'image-swr') {
		event.respondWith(handleSwr(event));
	}
});
