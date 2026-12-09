import { describe, expect, it } from 'vitest';
import {
	cacheNameForVersion,
	decide,
	isCacheableResponse,
	runtimeCacheNameForVersion,
	selectEvictions,
	selectStaleCaches,
	type SwRequestLike,
	type SwStrategy
} from './strategy';

const ORIGIN = 'https://mudcrab.pages.dev';
const PRECACHE = new Set(['/_app/version.json', '/images/valley-ruins.jpg', '/offline']);

describe('sw strategy decide()', () => {
	const cases: Array<[string, SwRequestLike, SwStrategy]> = [
		['POST to root bypasses', { url: `${ORIGIN}/`, method: 'POST', origin: ORIGIN }, 'bypass'],
		['PUT to /api/x bypasses', { url: `${ORIGIN}/api/x`, method: 'PUT', origin: ORIGIN }, 'bypass'],
		[
			'DELETE to /play bypasses',
			{ url: `${ORIGIN}/play`, method: 'DELETE', origin: ORIGIN },
			'bypass'
		],
		['HEAD to / bypasses', { url: `${ORIGIN}/`, method: 'HEAD', origin: ORIGIN }, 'bypass'],
		[
			'cross-origin image bypasses',
			{ url: 'https://cdn.example.com/a.png', method: 'GET', destination: 'image', origin: ORIGIN },
			'bypass'
		],
		[
			'cross-origin document bypasses',
			{ url: 'https://github.com/mudcrab', method: 'GET', mode: 'navigate', origin: ORIGIN },
			'bypass'
		],
		[
			'/api/health bypasses',
			{ url: `${ORIGIN}/api/health`, method: 'GET', origin: ORIGIN },
			'bypass'
		],
		[
			'/api/feedback bypasses',
			{ url: `${ORIGIN}/api/feedback`, method: 'GET', origin: ORIGIN },
			'bypass'
		],
		[
			'/api/feedback POST bypasses',
			{ url: `${ORIGIN}/api/feedback`, method: 'POST', origin: ORIGIN },
			'bypass'
		],
		[
			'/feedback GET navigation bypasses',
			{ url: `${ORIGIN}/feedback`, method: 'GET', mode: 'navigate', origin: ORIGIN },
			'bypass'
		],
		[
			'/feedback/thanks GET bypasses',
			{ url: `${ORIGIN}/feedback/thanks`, method: 'GET', mode: 'navigate', origin: ORIGIN },
			'bypass'
		],
		[
			'/feedback POST bypasses',
			{ url: `${ORIGIN}/feedback`, method: 'POST', origin: ORIGIN },
			'bypass'
		],
		[
			'/sitemap.xml bypasses',
			{ url: `${ORIGIN}/sitemap.xml`, method: 'GET', origin: ORIGIN },
			'bypass'
		],
		[
			'/robots.txt bypasses',
			{ url: `${ORIGIN}/robots.txt`, method: 'GET', origin: ORIGIN },
			'bypass'
		],
		[
			'/releases/feed.xml bypasses',
			{ url: `${ORIGIN}/releases/feed.xml`, method: 'GET', origin: ORIGIN },
			'bypass'
		],
		[
			'Range header bypasses',
			{
				url: `${ORIGIN}/video/hero.mp4`,
				method: 'GET',
				headers: { Range: 'bytes=0-1023' },
				origin: ORIGIN
			},
			'bypass'
		],
		[
			'lowercase range header bypasses',
			{
				url: `${ORIGIN}/images/showcase-02.webp`,
				method: 'GET',
				destination: 'image',
				headers: { range: 'bytes=0-99' },
				origin: ORIGIN
			},
			'bypass'
		],
		[
			'Authorization header bypasses',
			{
				url: `${ORIGIN}/play`,
				method: 'GET',
				mode: 'navigate',
				headers: { Authorization: 'Bearer secret' },
				origin: ORIGIN
			},
			'bypass'
		],
		[
			'cache-control: no-store bypasses',
			{
				url: `${ORIGIN}/play`,
				method: 'GET',
				mode: 'navigate',
				headers: { 'Cache-Control': 'no-store' },
				origin: ORIGIN
			},
			'bypass'
		],
		[
			'Headers instance with no-store bypasses',
			{
				url: `${ORIGIN}/roadmap`,
				method: 'GET',
				mode: 'navigate',
				headers: new Headers({ 'cache-control': 'no-cache, no-store' }),
				origin: ORIGIN
			},
			'bypass'
		],
		[
			'immutable JS asset uses static-cache-first',
			{
				url: `${ORIGIN}/_app/immutable/entry/app.abc123.js`,
				method: 'GET',
				destination: 'script',
				origin: ORIGIN
			},
			'static-cache-first'
		],
		[
			'immutable CSS asset uses static-cache-first',
			{
				url: `${ORIGIN}/_app/immutable/assets/0.xyz.css`,
				method: 'GET',
				destination: 'style',
				origin: ORIGIN
			},
			'static-cache-first'
		],
		[
			'precached image uses precache',
			{
				url: `${ORIGIN}/images/valley-ruins.jpg`,
				method: 'GET',
				destination: 'image',
				origin: ORIGIN
			},
			'precache'
		],
		[
			'precached /offline uses precache',
			{
				url: `${ORIGIN}/offline`,
				method: 'GET',
				mode: 'navigate',
				origin: ORIGIN
			},
			'precache'
		],
		[
			'navigation to / uses html-network-first',
			{ url: `${ORIGIN}/`, method: 'GET', mode: 'navigate', origin: ORIGIN },
			'html-network-first'
		],
		[
			'navigation to /play uses html-network-first',
			{ url: `${ORIGIN}/play`, method: 'GET', mode: 'navigate', origin: ORIGIN },
			'html-network-first'
		],
		[
			'document destination uses html-network-first',
			{ url: `${ORIGIN}/modding`, method: 'GET', destination: 'document', origin: ORIGIN },
			'html-network-first'
		],
		[
			'image destination uses image-swr',
			{
				url: `${ORIGIN}/images/showcase-04.webp`,
				method: 'GET',
				destination: 'image',
				origin: ORIGIN
			},
			'image-swr'
		],
		[
			'font destination uses image-swr',
			{
				url: `${ORIGIN}/fonts/cinzel.woff2`,
				method: 'GET',
				destination: 'font',
				origin: ORIGIN
			},
			'image-swr'
		],
		[
			'png extension without destination uses image-swr',
			{ url: `${ORIGIN}/icons/icon-192.png`, method: 'GET', origin: ORIGIN },
			'image-swr'
		],
		[
			'woff2 extension without destination uses image-swr',
			{ url: `${ORIGIN}/fonts/sofia.woff2`, method: 'GET', origin: ORIGIN },
			'image-swr'
		],
		[
			'arbitrary unknown XHR endpoint bypasses',
			{ url: `${ORIGIN}/__data.json`, method: 'GET', origin: ORIGIN },
			'bypass'
		]
	];

	it.each(cases)('%s', (_label, req, expected) => {
		expect(decide(req, PRECACHE)).toBe(expected);
	});
});

describe('cache naming, eviction & cleanup helpers', () => {
	it('builds versioned cache names', () => {
		expect(cacheNameForVersion('v42')).toBe('mudcrab-v42');
		expect(runtimeCacheNameForVersion('v42')).toBe('mudcrab-runtime-v42');
	});

	it('selectStaleCaches removes old mudcrab caches and keeps current + foreign', () => {
		const keys = [
			'mudcrab-v1',
			'mudcrab-runtime-v1',
			'mudcrab-v2',
			'mudcrab-runtime-v2',
			'other-app'
		];
		expect(selectStaleCaches(keys, ['mudcrab-v2', 'mudcrab-runtime-v2'])).toEqual([
			'mudcrab-v1',
			'mudcrab-runtime-v1'
		]);
	});

	it('selectEvictions returns empty when under or at cap', () => {
		expect(selectEvictions([], 60)).toEqual([]);
		expect(selectEvictions(['a', 'b'], 2)).toEqual([]);
	});

	it('selectEvictions evicts oldest FIFO entries when over cap', () => {
		expect(selectEvictions(['a', 'b', 'c', 'd'], 2)).toEqual(['a', 'b']);
		expect(selectEvictions(['a', 'b'], 0)).toEqual(['a', 'b']);
	});

	it('isCacheableResponse accepts 200 non-opaque without no-store', () => {
		expect(isCacheableResponse({ status: 200, type: 'basic', headers: new Headers() })).toBe(true);
		expect(isCacheableResponse({ status: 404, type: 'basic', headers: new Headers() })).toBe(false);
		expect(isCacheableResponse({ status: 200, type: 'opaque', headers: new Headers() })).toBe(
			false
		);
		expect(
			isCacheableResponse({
				status: 200,
				type: 'basic',
				headers: new Headers({ 'cache-control': 'no-store' })
			})
		).toBe(false);
	});
});
