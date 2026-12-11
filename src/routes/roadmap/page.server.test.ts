import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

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

const sampleHtml = `<!doctype html><html><body>
<script type="application/json" id="memex-columns-data">${JSON.stringify([
	{
		name: 'Status',
		settings: {
			options: [
				{ id: 'f75ad846', name: 'To do' },
				{ id: '47fc9ee4', name: 'In progress' }
			]
		}
	}
])}</script>
<script type="application/json" id="memex-paginated-items-data">${JSON.stringify({
	groups: {
		nodes: [
			{ groupMetadata: { id: 'f75ad846' }, totalCount: { value: 12 } },
			{ groupMetadata: { id: '47fc9ee4' }, totalCount: { value: 3 } }
		]
	},
	groupedItems: [
		{
			nodes: [
				{
					id: 101,
					contentType: 'Issue',
					state: 'open',
					updatedAt: '2026-12-01T00:00:00Z',
					content: { url: 'https://github.com/Mudcrab-Team/mudcrab/issues/901' },
					memexProjectColumnValues: [
						{ memexProjectColumnId: 'Status', value: { id: 'f75ad846' } },
						{
							memexProjectColumnId: 'Title',
							value: { number: 901, title: { raw: 'Draw distant trees' } }
						},
						{
							memexProjectColumnId: 'Repository',
							value: { nameWithOwner: 'Mudcrab-Team/mudcrab' }
						}
					]
				}
			]
		}
	]
})}</script>
</body></html>`;

describe('roadmap +page.server load', () => {
	beforeEach(() => {
		vi.resetModules();
		vi.spyOn(console, 'error').mockImplementation(() => {});
	});

	afterEach(() => {
		vi.unstubAllGlobals();
		vi.restoreAllMocks();
	});

	it('parses project board columns and cards on success', async () => {
		const fetchMock = vi.fn(async (_input: RequestInfo | URL, _init?: RequestInit) => {
			return new Response(sampleHtml, { status: 200 });
		});
		const { load } = await import('./+page.server');
		const data = (await load({
			fetch: fetchMock as unknown as typeof globalThis.fetch
		} as unknown as Parameters<typeof load>[0])) as {
			columns: { id: string; cards: { number: number; title: string }[]; total: number | null }[];
			error?: string;
		};

		expect(data.error).toBeUndefined();
		expect(data.columns).toHaveLength(5);
		const todo = data.columns.find((c) => c.id === 'todo');
		expect(todo?.total).toBe(12);
		expect(todo?.cards).toHaveLength(1);
		expect(todo?.cards[0]).toMatchObject({ number: 901, title: 'Draw distant trees' });
	});

	it('returns empty columns with error on GitHub 403', async () => {
		const fetchMock = vi.fn(async (_input: RequestInfo | URL, _init?: RequestInit) => {
			return new Response('Forbidden', { status: 403 });
		});
		const { load } = await import('./+page.server');
		const data = (await load({
			fetch: fetchMock as unknown as typeof globalThis.fetch
		} as unknown as Parameters<typeof load>[0])) as {
			columns: { cards: unknown[] }[];
			error?: string;
		};

		expect(data.columns).toHaveLength(5);
		expect(data.columns.every((c) => c.cards.length === 0)).toBe(true);
		expect(data.error).toBeTruthy();
	});

	it('degrades gracefully when GitHub HTML is missing payload or has malformed JSON', async () => {
		const fetchMock = vi.fn(
			async () =>
				new Response(
					'<script type="application/json" id="memex-paginated-items-data">{bad</script>',
					{ status: 200 }
				)
		);
		const { load } = await import('./+page.server');
		const data = (await load({
			fetch: fetchMock as unknown as typeof globalThis.fetch
		} as unknown as Parameters<typeof load>[0])) as {
			columns: { cards: unknown[] }[];
			error?: string;
		};

		expect(data.columns).toHaveLength(5);
		expect(data.error).toBeTruthy();
	});

	it('sends Authorization Bearer only when GITHUB_TOKEN is present and never logs it', async () => {
		const secret = 'ghp_roadmap_secret_456';
		const fetchMock = vi.fn(async (_input: RequestInfo | URL, _init?: RequestInit) => {
			return new Response('Forbidden', { status: 403 });
		});
		const errorSpy = vi.spyOn(console, 'error');
		const { load } = await import('./+page.server');

		await load({
			fetch: fetchMock as unknown as typeof globalThis.fetch,
			platform: { env: { GITHUB_TOKEN: secret } }
		} as unknown as Parameters<typeof load>[0]);

		const callInit = fetchMock.mock.calls[0]?.[1] as RequestInit | undefined;
		expect((callInit?.headers as Record<string, string>)?.Authorization).toBe(`Bearer ${secret}`);
		for (const call of errorSpy.mock.calls) {
			expect(JSON.stringify(call)).not.toContain(secret);
		}
	});

	it('omits Authorization header when GITHUB_TOKEN is absent', async () => {
		const fetchMock = vi.fn(async (_input: RequestInfo | URL, _init?: RequestInit) => {
			return new Response(sampleHtml, { status: 200 });
		});
		const { load } = await import('./+page.server');

		await load({
			fetch: fetchMock as unknown as typeof globalThis.fetch,
			platform: { env: {} }
		} as unknown as Parameters<typeof load>[0]);

		const callInit = fetchMock.mock.calls[0]?.[1] as RequestInit | undefined;
		expect((callInit?.headers as Record<string, string>)?.Authorization).toBeUndefined();
	});
});
