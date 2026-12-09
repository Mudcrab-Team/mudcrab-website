import { afterEach, describe, expect, it, vi } from 'vitest';
import {
	checkRateLimit,
	D1FeedbackStore,
	IP_HASH_RETENTION_MS,
	MemoryFeedbackStore,
	RATE_LIMIT_MAX
} from './store';

afterEach(() => {
	vi.useRealTimers();
});

describe('MemoryFeedbackStore & rate limiter', () => {
	it('allows up to 3 submissions per hour and blocks the 4th until window expires', async () => {
		vi.useFakeTimers();
		vi.setSystemTime(new Date('2026-12-09T10:00:00Z'));

		const store = new MemoryFeedbackStore();
		const ipHash = 'a'.repeat(64);

		for (let i = 0; i < RATE_LIMIT_MAX; i++) {
			const now = new Date();
			const limit = await checkRateLimit(store, ipHash, now);
			expect(limit.allowed).toBe(true);
			await store.insertFeedback(
				{
					createdAt: now.toISOString(),
					kind: 'bug',
					message: 'Test bug report message',
					contact: null,
					modName: null,
					modVersion: null,
					ipHash
				},
				new Date(now.getTime() - IP_HASH_RETENTION_MS).toISOString()
			);
		}

		const blocked = await checkRateLimit(store, ipHash, new Date());
		expect(blocked.allowed).toBe(false);
		expect(blocked.retryAfterSeconds).toBe(3600);

		await vi.advanceTimersByTimeAsync(61 * 60 * 1000);
		const reset = await checkRateLimit(store, ipHash, new Date());
		expect(reset.allowed).toBe(true);
	});

	it('purges ipHash on rows older than 24h on write', async () => {
		const store = new MemoryFeedbackStore();
		await store.insertFeedback(
			{
				createdAt: '2026-12-07T00:00:00.000Z',
				kind: 'idea',
				message: 'Old submission',
				contact: null,
				modName: null,
				modVersion: null,
				ipHash: 'oldhash'
			},
			'2026-12-08T00:00:00.000Z'
		);
		expect(store.rows[0].ipHash).toBe('');
		expect(store.rows[0].message).toBe('Old submission');
	});
});

describe('D1FeedbackStore', () => {
	it('uses prepared statements with parameter binding and purges old ip_hash', async () => {
		const calls: { sql: string; args: unknown[] }[] = [];
		const fakeDb = {
			prepare(sql: string) {
				return {
					bind(...args: unknown[]) {
						calls.push({ sql, args });
						return {
							first: async () => ({ count: 1 }),
							run: async () => ({ success: true })
						};
					}
				};
			}
		} as unknown as D1Database;

		const store = new D1FeedbackStore(fakeDb);
		const count = await store.countRecentByIpHash('hash123', '2026-12-09T09:00:00.000Z');
		expect(count).toBe(1);

		await store.insertFeedback(
			{
				createdAt: '2026-12-09T10:00:00.000Z',
				kind: 'compatibility',
				message: 'Works with minor HUD offset.',
				contact: '@tester',
				modName: 'SkyUI',
				modVersion: '5.2SE',
				ipHash: 'hash123'
			},
			'2026-12-08T10:00:00.000Z'
		);

		expect(calls).toHaveLength(3);
		expect(calls[0].sql).toContain('WHERE ip_hash = ? AND created_at >= ?');
		expect(calls[1].sql).toContain('INSERT INTO feedback');
		expect(calls[1].args).toEqual([
			'2026-12-09T10:00:00.000Z',
			'compatibility',
			'Works with minor HUD offset.',
			'@tester',
			'SkyUI',
			'5.2SE',
			'hash123'
		]);
		expect(calls[2].sql).toContain("UPDATE feedback SET ip_hash = ''");
		expect(calls[2].args).toEqual(['2026-12-08T10:00:00.000Z']);
	});
});
