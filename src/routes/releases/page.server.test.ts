import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import snapshot from '#lib/server/changes-snapshot.json';

vi.mock('$app/env', () => ({ building: false }));
vi.mock('$app/env/private', () => ({
	GITHUB_TOKEN: undefined,
	TURNSTILE_SECRET: undefined,
	FEEDBACK_SALT: undefined
}));
vi.mock('$app/env/public', () => ({
	PUBLIC_CF_ANALYTICS_TOKEN: undefined,
	PUBLIC_TURNSTILE_SITEKEY: undefined
}));

describe('releases +page.server load', () => {
	beforeEach(() => {
		vi.resetModules();
		vi.spyOn(console, 'error').mockImplementation(() => {});
	});

	afterEach(() => {
		vi.unstubAllGlobals();
		vi.restoreAllMocks();
	});

	it('loads and filters live PRs and releases on success', async () => {
		const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
			const url = String(input);
			if (url.includes('/pulls')) {
				return new Response(
					JSON.stringify([
						{
							number: 10,
							title: 'chore: skip me',
							html_url: 'https://github.com/Mudcrab-Team/mudcrab/pull/10',
							merged_at: '2026-12-02T10:00:00Z'
						},
						{
							number: 11,
							title: 'feat(engine): old feature',
							html_url: 'https://github.com/Mudcrab-Team/mudcrab/pull/11',
							merged_at: '2026-12-01T10:00:00Z'
						},
						{
							number: 12,
							title: 'fix(converter): newest fix',
							html_url: 'https://github.com/Mudcrab-Team/mudcrab/pull/12',
							merged_at: '2026-12-03T10:00:00Z'
						}
					]),
					{ status: 200 }
				);
			}
			return new Response(
				JSON.stringify([
					{
						name: 'v0.1.0',
						html_url: 'https://github.com/Mudcrab-Team/mudcrab/releases/tag/v0.1.0',
						tag_name: 'v0.1.0',
						prerelease: true,
						published_at: '2026-12-01T00:00:00Z',
						body: 'Test release',
						assets: []
					}
				]),
				{ status: 200 }
			);
		});

		const { load } = await import('./+page.server');
		const data = (await load({
			fetch: fetchMock as unknown as typeof globalThis.fetch
		} as unknown as Parameters<typeof load>[0])) as {
			changes: { number: number }[];
			releases: { tag_name: string }[];
			releasesUnknown: boolean;
			savedAt: string | null;
		};

		expect(data.changes.map((c) => c.number)).toEqual([12, 11]);
		expect(data.releases).toHaveLength(1);
		expect(data.releasesUnknown).toBe(false);
		expect(data.savedAt).toBeNull();
	});

	it('falls back to changes-snapshot.json on GitHub 403 rate limit', async () => {
		const fetchMock = vi.fn(async () => new Response('rate limited', { status: 403 }));
		const { load } = await import('./+page.server');
		const data = (await load({
			fetch: fetchMock as unknown as typeof globalThis.fetch
		} as unknown as Parameters<typeof load>[0])) as {
			changes: unknown[];
			releases: unknown[];
			releasesUnknown: boolean;
			savedAt: string | null;
		};

		expect(data.changes).toEqual(snapshot.changes);
		expect(data.releases).toEqual([]);
		expect(data.releasesUnknown).toBe(true);
		expect(data.savedAt).toBe(snapshot.savedAt);
	});

	it('degrades gracefully on malformed JSON', async () => {
		const fetchMock = vi.fn(async () => new Response('{not valid json', { status: 200 }));
		const { load } = await import('./+page.server');
		const data = (await load({
			fetch: fetchMock as unknown as typeof globalThis.fetch
		} as unknown as Parameters<typeof load>[0])) as {
			changes: unknown[];
			releasesUnknown: boolean;
		};

		expect(data.changes).toEqual(snapshot.changes);
		expect(data.releasesUnknown).toBe(true);
	});

	it('sends Authorization Bearer header only when GITHUB_TOKEN is set and never logs it', async () => {
		const secret = 'ghp_super_secret_test_token_123';
		const fetchMock = vi.fn(async (_input: RequestInfo | URL, _init?: RequestInit) => {
			return new Response('Forbidden', { status: 403 });
		});
		const errorSpy = vi.spyOn(console, 'error');
		const { load } = await import('./+page.server');

		await load({
			fetch: fetchMock as unknown as typeof globalThis.fetch,
			platform: { env: { GITHUB_TOKEN: secret } }
		} as unknown as Parameters<typeof load>[0]);

		const firstCallInit = fetchMock.mock.calls[0]?.[1] as RequestInit | undefined;
		expect((firstCallInit?.headers as Record<string, string>)?.Authorization).toBe(
			`Bearer ${secret}`
		);
		for (const call of errorSpy.mock.calls) {
			expect(JSON.stringify(call)).not.toContain(secret);
		}
	});

	it('omits Authorization header when GITHUB_TOKEN is absent', async () => {
		const fetchMock = vi.fn(async (_input: RequestInfo | URL, _init?: RequestInit) => {
			return new Response('[]', { status: 200 });
		});
		const { load } = await import('./+page.server');

		await load({
			fetch: fetchMock as unknown as typeof globalThis.fetch,
			platform: { env: {} }
		} as unknown as Parameters<typeof load>[0]);

		const firstCallInit = fetchMock.mock.calls[0]?.[1] as RequestInit | undefined;
		expect((firstCallInit?.headers as Record<string, string>)?.Authorization).toBeUndefined();
	});
});
