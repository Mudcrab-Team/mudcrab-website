import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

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
		const setHeaders = vi.fn();
		const { load } = await import('./+page.server');
		const data = (await load({
			fetch: fetchMock as unknown as typeof globalThis.fetch,
			setHeaders
		} as unknown as Parameters<typeof load>[0])) as {
			columns: { id: string; cards: { number: number; title: string }[]; total: number | null }[];
			savedAt: string | null;
			error?: string;
		};

		expect(data.error).toBeUndefined();
		expect(data.savedAt).toBeNull();
		expect(data.columns).toHaveLength(5);
		const todo = data.columns.find((c) => c.id === 'todo');
		expect(todo?.total).toBe(12);
		expect(todo?.cards).toHaveLength(1);
		expect(todo?.cards[0]).toMatchObject({ number: 901, title: 'Draw distant trees' });
		expect(setHeaders).toHaveBeenCalledWith({
			'cache-control': 'public, max-age=60, s-maxage=300'
		});
	});

	it('returns empty columns with error on GitHub 403', async () => {
		const fetchMock = vi.fn(async (_input: RequestInfo | URL, _init?: RequestInit) => {
			return new Response('Forbidden', { status: 403 });
		});
		const setHeaders = vi.fn();
		const { load } = await import('./+page.server');
		const data = (await load({
			fetch: fetchMock as unknown as typeof globalThis.fetch,
			setHeaders
		} as unknown as Parameters<typeof load>[0])) as {
			columns: { cards: unknown[] }[];
			error?: string;
		};

		expect(data.columns).toHaveLength(5);
		expect(data.columns.every((c) => c.cards.length === 0)).toBe(true);
		expect(data.error).toBeTruthy();
		expect(setHeaders).toHaveBeenCalledWith({ 'cache-control': 'no-store' });
	});

	it('degrades gracefully on network error', async () => {
		const fetchMock = vi.fn(async () => {
			throw new Error('ECONNRESET');
		});
		const setHeaders = vi.fn();
		const { load } = await import('./+page.server');
		const data = (await load({
			fetch: fetchMock as unknown as typeof globalThis.fetch,
			setHeaders
		} as unknown as Parameters<typeof load>[0])) as {
			columns: { cards: unknown[] }[];
			error?: string;
		};

		expect(data.columns).toHaveLength(5);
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
		const setHeaders = vi.fn();
		const { load } = await import('./+page.server');
		const data = (await load({
			fetch: fetchMock as unknown as typeof globalThis.fetch,
			setHeaders
		} as unknown as Parameters<typeof load>[0])) as {
			columns: { cards: unknown[] }[];
			error?: string;
		};

		expect(data.columns).toHaveLength(5);
		expect(data.error).toBeTruthy();
		expect(setHeaders).toHaveBeenCalledWith({ 'cache-control': 'no-store' });
	});

	it('serves warm cache on second call without calling fetch', async () => {
		const fetchMock = vi.fn(async (_input: RequestInfo | URL, _init?: RequestInit) => {
			return new Response(sampleHtml, { status: 200 });
		});
		const setHeaders = vi.fn();
		const { load } = await import('./+page.server');

		await load({
			fetch: fetchMock as unknown as typeof globalThis.fetch,
			setHeaders
		} as unknown as Parameters<typeof load>[0]);
		expect(fetchMock).toHaveBeenCalledTimes(1);

		await load({
			fetch: fetchMock as unknown as typeof globalThis.fetch,
			setHeaders
		} as unknown as Parameters<typeof load>[0]);
		expect(fetchMock).toHaveBeenCalledTimes(1);
	});

	it('sends Authorization Bearer only when GITHUB_TOKEN is present and never logs it', async () => {
		const secret = 'ghp_roadmap_secret_456';
		const fetchMock = vi.fn(async (_input: RequestInfo | URL, _init?: RequestInit) => {
			return new Response('Forbidden', { status: 403 });
		});
		const errorSpy = vi.spyOn(console, 'error');
		const setHeaders = vi.fn();
		const { load } = await import('./+page.server');

		await load({
			fetch: fetchMock as unknown as typeof globalThis.fetch,
			setHeaders,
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
		const setHeaders = vi.fn();
		const { load } = await import('./+page.server');

		await load({
			fetch: fetchMock as unknown as typeof globalThis.fetch,
			setHeaders,
			platform: { env: {} }
		} as unknown as Parameters<typeof load>[0]);

		const callInit = fetchMock.mock.calls[0]?.[1] as RequestInit | undefined;
		expect((callInit?.headers as Record<string, string>)?.Authorization).toBeUndefined();
	});

	it('serves stale board data with cache-control no-store on GitHub 403 after TTL', async () => {
		vi.useFakeTimers();
		vi.setSystemTime(new Date('2026-12-01T00:00:00Z'));

		const fetchMock = vi
			.fn()
			.mockResolvedValueOnce(new Response(sampleHtml, { status: 200 }))
			.mockResolvedValue(new Response('Forbidden', { status: 403 }));

		const setHeaders = vi.fn();
		const { load } = await import('./+page.server');
		await load({
			fetch: fetchMock as unknown as typeof globalThis.fetch,
			setHeaders
		} as unknown as Parameters<typeof load>[0]);

		vi.advanceTimersByTime(11 * 60_000);
		const staleData = (await load({
			fetch: fetchMock as unknown as typeof globalThis.fetch,
			setHeaders
		} as unknown as Parameters<typeof load>[0])) as {
			columns: { id: string; cards: unknown[] }[];
			savedAt: string | null;
		};

		expect(staleData.columns.find((c) => c.id === 'todo')?.cards).toHaveLength(1);
		expect(staleData.savedAt).toBeTruthy();
		expect(setHeaders).toHaveBeenLastCalledWith({ 'cache-control': 'no-store' });
		vi.useRealTimers();
	});
});
