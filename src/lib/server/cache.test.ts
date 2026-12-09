import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cached, clearMemoryCache, getCacheAgeSeconds, type EdgeCacheStorage } from './cache';

function createFakeCaches(): {
	storage: EdgeCacheStorage;
	store: Map<string, Response>;
	matchSpy: ReturnType<typeof vi.fn>;
	putSpy: ReturnType<typeof vi.fn>;
} {
	const store = new Map<string, Response>();
	const matchSpy = vi.fn(async (req: string) => store.get(req)?.clone());
	const putSpy = vi.fn(async (req: string, res: Response) => {
		store.set(req, res.clone());
	});
	return {
		storage: {
			default: {
				match: matchSpy,
				put: putSpy as unknown as NonNullable<EdgeCacheStorage['default']>['put']
			}
		},
		store,
		matchSpy,
		putSpy
	};
}

describe('cached', () => {
	beforeEach(() => {
		clearMemoryCache();
		vi.useFakeTimers();
		vi.setSystemTime(new Date('2026-12-01T00:00:00Z'));
		vi.spyOn(console, 'error').mockImplementation(() => {});
	});

	afterEach(() => {
		vi.useRealTimers();
		vi.restoreAllMocks();
	});

	it('returns fresh value on miss and hits cache within TTL', async () => {
		const load = vi.fn(async () => ({ count: 1 }));
		const first = await cached('unit-hit', 10_000, load);
		expect(first).toEqual({ value: { count: 1 }, savedAt: Date.now(), stale: false });
		expect(load).toHaveBeenCalledTimes(1);

		vi.advanceTimersByTime(5_000);
		const second = await cached('unit-hit', 10_000, load);
		expect(second?.stale).toBe(false);
		expect(second?.value).toEqual({ count: 1 });
		expect(load).toHaveBeenCalledTimes(1);
	});

	it('serves stale data on error after TTL and backs off for 60s', async () => {
		const load = vi
			.fn<() => Promise<string>>()
			.mockResolvedValueOnce('initial')
			.mockRejectedValueOnce(new Error('rate limit'))
			.mockResolvedValueOnce('recovered');

		await cached('unit-stale', 1_000, load);
		vi.advanceTimersByTime(2_000);

		const stale = await cached('unit-stale', 1_000, load);
		expect(stale?.value).toBe('initial');
		expect(stale?.stale).toBe(true);
		expect(load).toHaveBeenCalledTimes(2);

		// Within 60s retry backoff: should not call load again
		vi.advanceTimersByTime(30_000);
		const stillStale = await cached('unit-stale', 1_000, load);
		expect(stillStale?.stale).toBe(true);
		expect(load).toHaveBeenCalledTimes(2);

		// After 60s backoff: retries and recovers
		vi.advanceTimersByTime(31_000);
		const fresh = await cached('unit-stale', 1_000, load);
		expect(fresh?.value).toBe('recovered');
		expect(fresh?.stale).toBe(false);
		expect(load).toHaveBeenCalledTimes(3);
	});

	it('returns null on cold miss when load rejects', async () => {
		const load = vi.fn(async () => {
			throw new Error('offline');
		});
		const res = await cached('unit-miss', 1_000, load);
		expect(res).toBeNull();
	});

	it('hits tier-1 without calling tier-2 match or load', async () => {
		const fake = createFakeCaches();
		const load = vi.fn(async () => 'v1');
		await cached('t1-only', 10_000, load, { caches: fake.storage });
		expect(fake.putSpy).toHaveBeenCalledTimes(1);

		fake.matchSpy.mockClear();
		const second = await cached('t1-only', 10_000, load, { caches: fake.storage });
		expect(second?.value).toBe('v1');
		expect(fake.matchSpy).not.toHaveBeenCalled();
		expect(load).toHaveBeenCalledTimes(1);
	});

	it('hits tier-2 edge cache on cold tier-1 and populates tier-1', async () => {
		const fake = createFakeCaches();
		const savedAt = Date.now() - 2_000;
		await fake.storage.default!.put(
			'https://cache.mudcrab.invalid/t2-warm',
			new Response(JSON.stringify({ ok: true }), {
				headers: { 'X-Saved-At': String(savedAt) }
			}) as unknown as never
		);

		const load = vi.fn(async () => ({ ok: false }));
		const res = await cached('t2-warm', 10_000, load, { caches: fake.storage });
		expect(res).toEqual({ value: { ok: true }, savedAt, stale: false });
		expect(load).not.toHaveBeenCalled();

		// Subsequent call hits tier-1 directly
		fake.matchSpy.mockClear();
		const again = await cached('t2-warm', 10_000, load, { caches: fake.storage });
		expect(again?.value).toEqual({ ok: true });
		expect(fake.matchSpy).not.toHaveBeenCalled();
	});

	it('writes synthetic URL with s-maxage and X-Saved-At header to tier-2', async () => {
		const fake = createFakeCaches();
		const load = vi.fn(async () => [1, 2, 3]);
		await cached('t2-headers', 600_000, load, { caches: fake.storage });

		const stored = fake.store.get('https://cache.mudcrab.invalid/t2-headers');
		expect(stored).toBeDefined();
		expect(stored?.headers.get('Cache-Control')).toContain('s-maxage=600');
		expect(stored?.headers.get('X-Saved-At')).toBe(String(Date.now()));
	});

	it('serves stale and triggers background refresh via waitUntil after TTL', async () => {
		const fake = createFakeCaches();
		const pending: Promise<unknown>[] = [];
		const waitUntil = vi.fn((p: Promise<unknown>) => {
			pending.push(p);
		});
		const load = vi
			.fn<() => Promise<string>>()
			.mockResolvedValueOnce('v1')
			.mockResolvedValueOnce('v2');

		await cached('swr-key', 5_000, load, { caches: fake.storage, waitUntil });
		vi.advanceTimersByTime(6_000);

		const staleRes = await cached('swr-key', 5_000, load, { caches: fake.storage, waitUntil });
		expect(staleRes?.value).toBe('v1');
		expect(staleRes?.stale).toBe(true);
		expect(waitUntil).toHaveBeenCalledTimes(1);

		await Promise.all(pending);
		const freshRes = await cached('swr-key', 5_000, load, { caches: fake.storage, waitUntil });
		expect(freshRes?.value).toBe('v2');
		expect(freshRes?.stale).toBe(false);
	});

	it('backs off 60s when waitUntil background refresh fails', async () => {
		const pending: Promise<unknown>[] = [];
		const waitUntil = vi.fn((p: Promise<unknown>) => {
			pending.push(p);
		});
		const load = vi
			.fn<() => Promise<string>>()
			.mockResolvedValueOnce('v1')
			.mockRejectedValueOnce(new Error('502'))
			.mockResolvedValueOnce('v2');

		await cached('swr-fail', 1_000, load, { waitUntil });
		vi.advanceTimersByTime(2_000);

		const stale1 = await cached('swr-fail', 1_000, load, { waitUntil });
		expect(stale1?.stale).toBe(true);
		await Promise.all(pending);
		expect(load).toHaveBeenCalledTimes(2);

		vi.advanceTimersByTime(30_000);
		await cached('swr-fail', 1_000, load, { waitUntil });
		expect(waitUntil).toHaveBeenCalledTimes(1);
		expect(load).toHaveBeenCalledTimes(2);

		vi.advanceTimersByTime(31_000);
		await cached('swr-fail', 1_000, load, { waitUntil });
		await Promise.all(pending);
		expect(load).toHaveBeenCalledTimes(3);
	});

	it('does not serve entries older than 24h as stale', async () => {
		const load = vi
			.fn<() => Promise<string>>()
			.mockResolvedValueOnce('ancient')
			.mockRejectedValueOnce(new Error('down'));

		await cached('too-old', 1_000, load);
		vi.advanceTimersByTime(24 * 60 * 60_000 + 1);

		const res = await cached('too-old', 1_000, load);
		expect(res).toBeNull();
	});

	it('works when global caches is undefined', async () => {
		vi.stubGlobal('caches', undefined);
		const load = vi.fn(async () => 'no-edge');
		const res = await cached('no-caches', 10_000, load);
		expect(res?.value).toBe('no-edge');
		vi.unstubAllGlobals();
	});

	it('ignores edge cache errors gracefully', async () => {
		const brokenStorage: EdgeCacheStorage = {
			default: {
				match: vi.fn(async () => {
					throw new Error('cache read error');
				}),
				put: vi.fn(async () => {
					throw new Error('cache write error');
				}) as unknown as NonNullable<EdgeCacheStorage['default']>['put']
			}
		};
		const load = vi.fn(async () => 'resilient');
		const res = await cached('broken-edge', 10_000, load, { caches: brokenStorage });
		expect(res?.value).toBe('resilient');
		expect(res?.stale).toBe(false);
	});

	it('tracks cache age in seconds and clears memory cache', async () => {
		expect(getCacheAgeSeconds('age-key')).toBeNull();
		await cached('age-key', 10_000, async () => 'hello');
		expect(getCacheAgeSeconds('age-key')).toBe(0);

		vi.advanceTimersByTime(45_000);
		expect(getCacheAgeSeconds('age-key')).toBe(45);

		clearMemoryCache();
		expect(getCacheAgeSeconds('age-key')).toBeNull();
	});
});
