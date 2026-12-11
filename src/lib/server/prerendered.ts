/**
 * Reads JSON that a prerendered `+server.ts` route wrote at build time, straight from the
 * static assets binding (no GitHub call, no per-request work). Without the binding (dev,
 * unit tests) it runs `fallback` instead.
 */
export async function prerendered<T>(
	platform: App.Platform | undefined,
	url: URL,
	path: string,
	fallback: () => Promise<T>
): Promise<T> {
	const res = await platform?.env?.ASSETS?.fetch(new URL(path, url));
	return res?.ok ? ((await res.json()) as T) : fallback();
}
