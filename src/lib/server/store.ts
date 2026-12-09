import type { FeedbackKind } from './feedback';

export const RATE_LIMIT_MAX = 3;
export const RATE_LIMIT_WINDOW_MS = 60 * 60 * 1000;
export const IP_HASH_RETENTION_MS = 24 * 60 * 60 * 1000;

export interface FeedbackRecord {
	createdAt: string;
	kind: FeedbackKind;
	message: string;
	contact: string | null;
	modName: string | null;
	modVersion: string | null;
	ipHash: string;
}

export interface FeedbackStore {
	countRecentByIpHash(ipHash: string, sinceIso: string): Promise<number>;
	insertFeedback(record: FeedbackRecord, purgeBeforeIso: string): Promise<void>;
}

/** D1-backed feedback store using prepared statements and parameter binding only. */
export class D1FeedbackStore implements FeedbackStore {
	constructor(private readonly db: D1Database) {}

	async countRecentByIpHash(ipHash: string, sinceIso: string): Promise<number> {
		const row = await this.db
			.prepare('SELECT COUNT(*) AS count FROM feedback WHERE ip_hash = ? AND created_at >= ?')
			.bind(ipHash, sinceIso)
			.first<{ count: number }>();
		return Number(row?.count ?? 0);
	}

	async insertFeedback(record: FeedbackRecord, purgeBeforeIso: string): Promise<void> {
		await this.db
			.prepare(
				'INSERT INTO feedback (created_at, kind, message, contact, mod_name, mod_version, ip_hash) VALUES (?, ?, ?, ?, ?, ?, ?)'
			)
			.bind(
				record.createdAt,
				record.kind,
				record.message,
				record.contact,
				record.modName,
				record.modVersion,
				record.ipHash
			)
			.run();

		await this.db
			.prepare("UPDATE feedback SET ip_hash = '' WHERE ip_hash != '' AND created_at < ?")
			.bind(purgeBeforeIso)
			.run();
	}
}

/** In-memory feedback store for local dev and tests when no D1 binding is present. */
export class MemoryFeedbackStore implements FeedbackStore {
	readonly rows: FeedbackRecord[] = [];

	async countRecentByIpHash(ipHash: string, sinceIso: string): Promise<number> {
		return this.rows.filter((row) => row.ipHash === ipHash && row.createdAt >= sinceIso).length;
	}

	async insertFeedback(record: FeedbackRecord, purgeBeforeIso: string): Promise<void> {
		this.rows.push({ ...record });
		for (const row of this.rows) {
			if (row.ipHash && row.createdAt < purgeBeforeIso) {
				row.ipHash = '';
			}
		}
	}

	clear(): void {
		this.rows.length = 0;
	}
}

export const devMemoryStore = new MemoryFeedbackStore();

export interface RateLimitResult {
	allowed: boolean;
	count: number;
	retryAfterSeconds: number;
}

/** Enforce max 3 submissions per hashed IP per rolling hour. */
export async function checkRateLimit(
	store: FeedbackStore,
	ipHash: string,
	now: Date = new Date()
): Promise<RateLimitResult> {
	const sinceIso = new Date(now.getTime() - RATE_LIMIT_WINDOW_MS).toISOString();
	const count = await store.countRecentByIpHash(ipHash, sinceIso);
	return {
		allowed: count < RATE_LIMIT_MAX,
		count,
		retryAfterSeconds: Math.ceil(RATE_LIMIT_WINDOW_MS / 1000)
	};
}
