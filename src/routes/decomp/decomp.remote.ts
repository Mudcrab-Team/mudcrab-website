import { getRequestEvent, query } from '$app/server';
import type { DecompArea } from '#lib/decomp.ts';
import { loadDecompFromD1 } from '#lib/server/decomp.ts';

/** Minimal Standard Schema v1 validator for non-empty string arguments (zero external deps). */
const areaLabelSchema = {
	'~standard': {
		version: 1 as const,
		vendor: 'mudcrab',
		types: undefined as unknown as { input: string; output: string },
		validate(value: unknown) {
			if (typeof value === 'string' && value.length > 0 && value.length <= 120) {
				return { value };
			}
			return { issues: [{ message: 'Expected a non-empty area label string.' }] };
		}
	}
};

/**
 * Remote query reading the latest Skyrim Decomp summary and daily series from Cloudflare D1.
 * Falls back cleanly to the bundled JSON snapshot when D1 is unbound or empty.
 */
export const getDecompSnapshot = query(async () => {
	const { platform } = getRequestEvent();
	return loadDecompFromD1(platform?.env?.DB);
});

/**
 * Batched lookup of engine area breakdowns from D1.
 * Groups concurrent area requests within the same macrotask into a single server call.
 */
export const getDecompArea = query.batch(areaLabelSchema, async (labels) => {
	const { platform } = getRequestEvent();
	const current = await loadDecompFromD1(platform?.env?.DB);
	const wanted = new Set(labels);
	const byLabel = new Map<string, DecompArea>(
		current.areas.filter((a) => wanted.has(a.label)).map((a) => [a.label, a])
	);
	return (label: string) => {
		const area = byLabel.get(label);
		if (!area) return null;
		return {
			...area,
			percent: area.functions > 0 ? Number(((area.accepted / area.functions) * 100).toFixed(1)) : 0
		};
	};
});
