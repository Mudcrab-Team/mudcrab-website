import { describe, expect, it, vi } from 'vitest';
import { decompSnapshot } from '#lib/decomp.ts';
import {
	loadDecompFromD1,
	saveDecompToD1,
	timingSafeEqual,
	validateDecompSnapshot
} from './decomp.ts';

function mockD1(options: {
	snapshotRow?: { ingested_at: string; payload_json: string } | null;
	dailyRows?: { date: string; bytes: number; functions: number; new_bytes: number }[];
	throwOnQuery?: boolean;
}) {
	const batch = vi.fn().mockResolvedValue([]);
	const prepare = vi.fn((sql: string) => ({
		bind: vi.fn((...args: unknown[]) => ({ sql, args })),
		first: vi.fn(async () => {
			if (options.throwOnQuery) throw new Error('D1 error');
			return options.snapshotRow ?? null;
		}),
		all: vi.fn(async () => {
			if (options.throwOnQuery) throw new Error('D1 error');
			return { results: options.dailyRows ?? [] };
		})
	}));
	return { prepare, batch } as unknown as D1Database;
}

describe('decomp D1 server helpers', () => {
	it('validates the bundled snapshot cleanly', () => {
		const res = validateDecompSnapshot(decompSnapshot);
		expect(res.ok).toBe(true);
	});

	it('rejects malformed payloads', () => {
		expect(validateDecompSnapshot(null).ok).toBe(false);
		expect(validateDecompSnapshot({ ...decompSnapshot, targetBuildId: '' }).ok).toBe(false);
		expect(
			validateDecompSnapshot({
				...decompSnapshot,
				summary: { ...decompSnapshot.summary, matchedBytes: -1 }
			}).ok
		).toBe(false);
	});

	it('compares tokens in constant time', async () => {
		expect(await timingSafeEqual('secret-token', 'secret-token')).toBe(true);
		expect(await timingSafeEqual('secret-token', 'other-token')).toBe(false);
		expect(await timingSafeEqual('short', 'much-longer-token')).toBe(false);
	});

	it('falls back to bundled snapshot when D1 is missing or empty', async () => {
		const noDb = await loadDecompFromD1(undefined);
		expect(noDb.source).toBe('fallback');
		expect(noDb.ingestedAt).toBeNull();

		const emptyDb = await loadDecompFromD1(mockD1({ snapshotRow: null }));
		expect(emptyDb.source).toBe('fallback');
	});

	it('loads snapshot and daily rows from D1 when present', async () => {
		const db = mockD1({
			snapshotRow: {
				ingested_at: '2027-01-01T15:00:00Z',
				payload_json: JSON.stringify(decompSnapshot)
			},
			dailyRows: [{ date: '2027-01-01', bytes: 15031910, functions: 123189, new_bytes: 138577 }]
		});

		const result = await loadDecompFromD1(db);
		expect(result.source).toBe('d1');
		expect(result.ingestedAt).toBe('2027-01-01T15:00:00Z');
		expect(result.daily.series).toHaveLength(1);
	});

	it('saves snapshot and daily series via D1 batch', async () => {
		const db = mockD1({});
		const saved = await saveDecompToD1(db, decompSnapshot);
		expect(saved.updatedAt).toBe(decompSnapshot.updatedAt);
		expect(saved.dailyPoints).toBe(decompSnapshot.daily.series.length);
		expect(db.batch).toHaveBeenCalledTimes(1);
	});
});
