import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cached, clearMemoryCache } from '$lib/server/cache';
import { fallback, GET } from './+server';

describe('/api/health', () => {
	beforeEach(() => {
		clearMemoryCache();
		vi.useFakeTimers();
		vi.setSystemTime(new Date('2026-12-09T01:00:00Z'));
	});

	afterEach(() => {
		vi.useRealTimers();
	});

	it('returns 200 JSON with status ok, time, commit fallback, and cache ages', async () => {
		const res = await GET({
			request: new Request('https://example.com/api/health'),
			platform: undefined
		} as unknown as Parameters<typeof GET>[0]);

		expect(res.status).toBe(200);
		expect(res.headers.get('cache-control')).toBe('no-store');
		const body = (await res.json()) as {
			commit: string;
			githubCache: { changes: number | null; releases: number | null; board: number | null };
		};
		expect(body).toEqual({
			status: 'ok',
			time: '2026-12-09T01:00:00.000Z',
			commit: 'dev',
			githubCache: {
				changes: null,
				releases: null,
				board: null
			}
		});
	});

	it('reads PUBLIC_COMMIT from platform.env and reports populated cache ages', async () => {
		await cached('changes', 60_000, async () => []);
		vi.advanceTimersByTime(12_000);
		await cached('board', 60_000, async () => []);

		const res = await GET({
			request: new Request('https://example.com/api/health'),
			platform: { env: { PUBLIC_COMMIT: 'abc1234' } }
		} as unknown as Parameters<typeof GET>[0]);

		const body = (await res.json()) as {
			commit: string;
			githubCache: { changes: number | null; releases: number | null; board: number | null };
		};
		expect(body.commit).toBe('abc1234');
		expect(body.githubCache).toEqual({
			changes: 12,
			releases: null,
			board: 0
		});
	});

	it('returns 405 with Allow: GET for non-GET methods', async () => {
		const res = await fallback({
			request: new Request('https://example.com/api/health', { method: 'POST' })
		} as unknown as Parameters<typeof fallback>[0]);

		expect(res.status).toBe(405);
		expect(res.headers.get('allow')).toBe('GET');
		expect(res.headers.get('cache-control')).toBe('no-store');
	});
});
