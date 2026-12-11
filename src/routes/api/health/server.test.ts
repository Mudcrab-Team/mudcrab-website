import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fallback, GET } from './+server';

describe('/api/health', () => {
	beforeEach(() => {
		vi.useFakeTimers();
		vi.setSystemTime(new Date('2026-12-09T01:00:00Z'));
	});

	afterEach(() => {
		vi.useRealTimers();
	});

	it('returns 200 JSON with status ok, time, and commit fallback', async () => {
		const res = await GET({
			request: new Request('https://example.com/api/health'),
			platform: undefined
		} as unknown as Parameters<typeof GET>[0]);

		expect(res.status).toBe(200);
		expect(res.headers.get('cache-control')).toBe('no-store');
		const body = await res.json();
		expect(body).toEqual({
			status: 'ok',
			time: '2026-12-09T01:00:00.000Z',
			commit: 'dev'
		});
	});

	it('reads PUBLIC_COMMIT from platform.env', async () => {
		const res = await GET({
			request: new Request('https://example.com/api/health'),
			platform: { env: { PUBLIC_COMMIT: 'abc1234' } }
		} as unknown as Parameters<typeof GET>[0]);

		expect(((await res.json()) as { commit: string }).commit).toBe('abc1234');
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
