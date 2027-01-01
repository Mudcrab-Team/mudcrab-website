import { decompSnapshot, type DecompDailyPoint, type DecompSnapshot } from '#lib/decomp.ts';

export const DECOMP_MAX_PAYLOAD_BYTES = 256 * 1024;
const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export type DecompDataResult = DecompSnapshot & {
	source: 'd1' | 'fallback';
	ingestedAt: string | null;
};

function isFiniteNonNeg(value: unknown): value is number {
	return typeof value === 'number' && Number.isFinite(value) && value >= 0;
}

function isNonEmptyString(value: unknown, maxLen = 256): value is string {
	return typeof value === 'string' && value.trim().length > 0 && value.length <= maxLen;
}

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Strict runtime validation for payloads ingested from skyrim_decomp CI. */
export function validateDecompSnapshot(
	raw: unknown
): { ok: true; value: DecompSnapshot } | { ok: false; error: string } {
	if (!isRecord(raw)) return { ok: false, error: 'Payload must be a JSON object.' };
	if (!isNonEmptyString(raw.repoUrl, 512) || !isNonEmptyString(raw.siteUrl, 512)) {
		return { ok: false, error: 'Missing or invalid repoUrl / siteUrl.' };
	}
	if (!isNonEmptyString(raw.targetBuildId, 128) || !isNonEmptyString(raw.updatedAt, 64)) {
		return { ok: false, error: 'Missing or invalid targetBuildId / updatedAt.' };
	}
	if (raw.phase !== undefined && (typeof raw.phase !== 'string' || raw.phase.length > 128)) {
		return { ok: false, error: 'Invalid phase.' };
	}
	if (
		raw.agentPrompt !== undefined &&
		(typeof raw.agentPrompt !== 'string' || raw.agentPrompt.length > 512)
	) {
		return { ok: false, error: 'Invalid agentPrompt.' };
	}

	const denom = raw.denominator;
	if (!isRecord(denom) || !isFiniteNonNeg(denom.functions) || !isFiniteNonNeg(denom.bytes)) {
		return { ok: false, error: 'Invalid denominator.' };
	}

	const summary = raw.summary;
	if (
		!isRecord(summary) ||
		!isFiniteNonNeg(summary.matchedFunctions) ||
		!isFiniteNonNeg(summary.matchedBytes) ||
		!isFiniteNonNeg(summary.namedFunctions) ||
		!isFiniteNonNeg(summary.mappedFunctions) ||
		!isFiniteNonNeg(summary.remainingFunctions) ||
		!isFiniteNonNeg(summary.remainingBytes) ||
		!isFiniteNonNeg(summary.neitherFunctions) ||
		!isFiniteNonNeg(summary.totalInventoried)
	) {
		return { ok: false, error: 'Invalid summary counts.' };
	}

	if (!Array.isArray(raw.segments) || raw.segments.length > 64) {
		return { ok: false, error: 'Invalid segments array.' };
	}
	for (const seg of raw.segments) {
		if (
			!isRecord(seg) ||
			!isNonEmptyString(seg.title, 128) ||
			!isFiniteNonNeg(seg.functions) ||
			!isFiniteNonNeg(seg.accepted) ||
			!isFiniteNonNeg(seg.bytes) ||
			!isFiniteNonNeg(seg.acceptedBytes)
		) {
			return { ok: false, error: 'Invalid segment entry.' };
		}
	}

	if (!Array.isArray(raw.areas) || raw.areas.length > 64) {
		return { ok: false, error: 'Invalid areas array.' };
	}
	for (const area of raw.areas) {
		if (
			!isRecord(area) ||
			!isNonEmptyString(area.label, 128) ||
			!isFiniteNonNeg(area.accepted) ||
			!isFiniteNonNeg(area.functions) ||
			!isFiniteNonNeg(area.left)
		) {
			return { ok: false, error: 'Invalid area entry.' };
		}
		if (area.topClasses !== undefined) {
			if (!Array.isArray(area.topClasses) || area.topClasses.length > 32) {
				return { ok: false, error: 'Invalid area topClasses.' };
			}
			for (const cls of area.topClasses) {
				if (
					!isRecord(cls) ||
					!isNonEmptyString(cls.name, 160) ||
					!isFiniteNonNeg(cls.functions) ||
					!isFiniteNonNeg(cls.bytes)
				) {
					return { ok: false, error: 'Invalid class item.' };
				}
			}
		}
	}

	const daily = raw.daily;
	if (
		!isRecord(daily) ||
		!isNonEmptyString(daily.source, 128) ||
		!isFiniteNonNeg(daily.bytesAxisMax) ||
		!isFiniteNonNeg(daily.functionsAxisMax) ||
		!Array.isArray(daily.series) ||
		daily.series.length > 2000
	) {
		return { ok: false, error: 'Invalid daily object.' };
	}
	for (const pt of daily.series) {
		if (
			!isRecord(pt) ||
			typeof pt.date !== 'string' ||
			!ISO_DATE_RE.test(pt.date) ||
			!isFiniteNonNeg(pt.bytes) ||
			!isFiniteNonNeg(pt.functions) ||
			!isFiniteNonNeg(pt.newBytes)
		) {
			return { ok: false, error: 'Invalid daily series point.' };
		}
		if (pt.families !== undefined) {
			if (!isRecord(pt.families)) return { ok: false, error: 'Invalid daily families map.' };
			for (const val of Object.values(pt.families)) {
				if (!isFiniteNonNeg(val)) return { ok: false, error: 'Invalid family byte value.' };
			}
		}
		if (pt.distinctModels !== undefined && !isFiniteNonNeg(pt.distinctModels)) {
			return { ok: false, error: 'Invalid distinctModels value.' };
		}
	}

	const leaderboard = raw.leaderboard;
	if (
		!isRecord(leaderboard) ||
		!isFiniteNonNeg(leaderboard.totalContributors) ||
		!Array.isArray(leaderboard.top) ||
		leaderboard.top.length > 500
	) {
		return { ok: false, error: 'Invalid leaderboard object.' };
	}
	for (const row of leaderboard.top) {
		if (
			!isRecord(row) ||
			!isFiniteNonNeg(row.rank) ||
			!isNonEmptyString(row.handle, 64) ||
			!isFiniteNonNeg(row.functions) ||
			!isFiniteNonNeg(row.bytes) ||
			!isNonEmptyString(row.tier, 32)
		) {
			return { ok: false, error: 'Invalid leaderboard entry.' };
		}
	}

	if (raw.costs !== undefined && raw.costs !== null) {
		const c = raw.costs;
		if (
			!isRecord(c) ||
			!isFiniteNonNeg(c.inputTokens) ||
			!isFiniteNonNeg(c.outputTokens) ||
			!isFiniteNonNeg(c.boatHours) ||
			!isFiniteNonNeg(c.accepted) ||
			!isFiniteNonNeg(c.avgInputPerFunc) ||
			!isFiniteNonNeg(c.avgOutputPerFunc) ||
			!isFiniteNonNeg(c.avgBoatSeconds) ||
			typeof c.orchestratorIncluded !== 'boolean' ||
			!isFiniteNonNeg(c.incompleteRuns)
		) {
			return { ok: false, error: 'Invalid costs object.' };
		}
	}

	if (raw.workItems !== undefined) {
		if (!Array.isArray(raw.workItems) || raw.workItems.length > 200) {
			return { ok: false, error: 'Invalid workItems array.' };
		}
		for (const item of raw.workItems) {
			if (
				!isRecord(item) ||
				!isNonEmptyString(item.id, 128) ||
				!isNonEmptyString(item.title, 256) ||
				!isNonEmptyString(item.status, 32) ||
				typeof item.owner !== 'string' ||
				typeof item.acceptance !== 'string'
			) {
				return { ok: false, error: 'Invalid work item.' };
			}
		}
	}

	if (raw.milestones !== undefined) {
		if (!Array.isArray(raw.milestones) || raw.milestones.length > 200) {
			return { ok: false, error: 'Invalid milestones array.' };
		}
		for (const ev of raw.milestones) {
			if (
				!isRecord(ev) ||
				!isNonEmptyString(ev.date, 32) ||
				!isNonEmptyString(ev.title, 256) ||
				typeof ev.detail !== 'string'
			) {
				return { ok: false, error: 'Invalid milestone entry.' };
			}
		}
	}

	return { ok: true, value: raw as DecompSnapshot };
}

/** Constant-time string comparison via SHA-256 digests (avoids length-timing leaks). */
export async function timingSafeEqual(a: string, b: string): Promise<boolean> {
	const enc = new TextEncoder();
	const [hashA, hashB] = await Promise.all([
		crypto.subtle.digest('SHA-256', enc.encode(a)),
		crypto.subtle.digest('SHA-256', enc.encode(b))
	]);
	const viewA = new Uint8Array(hashA);
	const viewB = new Uint8Array(hashB);
	let diff = 0;
	for (let i = 0; i < viewA.length; i++) {
		diff |= viewA[i] ^ viewB[i];
	}
	return diff === 0;
}

/** Upsert latest snapshot row and daily history points in Cloudflare D1. */
export async function saveDecompToD1(
	db: D1Database,
	snapshot: DecompSnapshot
): Promise<{ updatedAt: string; dailyPoints: number }> {
	const ingestedAt = new Date().toISOString();
	const payloadJson = JSON.stringify(snapshot);

	const stmts = [
		db
			.prepare(
				`INSERT INTO decomp_snapshots (id, target_build_id, updated_at, ingested_at, payload_json)
				 VALUES (1, ?, ?, ?, ?)
				 ON CONFLICT(id) DO UPDATE SET
				   target_build_id = excluded.target_build_id,
				   updated_at = excluded.updated_at,
				   ingested_at = excluded.ingested_at,
				   payload_json = excluded.payload_json`
			)
			.bind(snapshot.targetBuildId, snapshot.updatedAt, ingestedAt, payloadJson)
	];

	for (const pt of snapshot.daily.series) {
		stmts.push(
			db
				.prepare(
					`INSERT INTO decomp_daily (date, bytes, functions, new_bytes)
					 VALUES (?, ?, ?, ?)
					 ON CONFLICT(date) DO UPDATE SET
					   bytes = excluded.bytes,
					   functions = excluded.functions,
					   new_bytes = excluded.new_bytes`
				)
				.bind(pt.date, Math.round(pt.bytes), Math.round(pt.functions), Math.round(pt.newBytes))
		);
	}

	await db.batch(stmts);
	return { updatedAt: snapshot.updatedAt, dailyPoints: snapshot.daily.series.length };
}

/** Load latest snapshot from D1, falling back cleanly to the bundled JSON when unbound or empty. */
export async function loadDecompFromD1(db?: D1Database): Promise<DecompDataResult> {
	if (!db) {
		return { ...decompSnapshot, source: 'fallback', ingestedAt: null };
	}
	try {
		const row = await db
			.prepare('SELECT ingested_at, payload_json FROM decomp_snapshots WHERE id = 1')
			.first<{ ingested_at: string; payload_json: string }>();
		if (!row?.payload_json) {
			return { ...decompSnapshot, source: 'fallback', ingestedAt: null };
		}

		const parsed = validateDecompSnapshot(JSON.parse(row.payload_json));
		if (!parsed.ok) {
			return { ...decompSnapshot, source: 'fallback', ingestedAt: null };
		}

		const hasFamilyAttribution = parsed.value.daily.series.some(
			(pt) => pt.families && Object.keys(pt.families).length > 0
		);
		let series: DecompDailyPoint[] = parsed.value.daily.series;

		// Only overlay decomp_daily rows when the payload has no per-day model-family breakdown
		if (!hasFamilyAttribution) {
			const dailyRows = await db
				.prepare('SELECT date, bytes, functions, new_bytes FROM decomp_daily ORDER BY date ASC')
				.all<{ date: string; bytes: number; functions: number; new_bytes: number }>();
			if (dailyRows.results && dailyRows.results.length > 0) {
				series = dailyRows.results.map((r) => ({
					date: r.date,
					bytes: r.bytes,
					functions: r.functions,
					newBytes: r.new_bytes
				}));
			}
		}

		return {
			...parsed.value,
			daily: {
				...parsed.value.daily,
				series
			},
			source: 'd1',
			ingestedAt: row.ingested_at
		};
	} catch {
		return { ...decompSnapshot, source: 'fallback', ingestedAt: null };
	}
}
