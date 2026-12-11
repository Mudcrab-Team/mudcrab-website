import { describe, expect, it, vi } from 'vitest';

vi.mock('$app/env', () => ({ dev: false }));
vi.mock('$app/env/private', () => ({
	GITHUB_TOKEN: undefined,
	TURNSTILE_SECRET: undefined,
	FEEDBACK_SALT: undefined
}));
vi.mock('$app/env/public', () => ({
	PUBLIC_CF_ANALYTICS_TOKEN: undefined,
	PUBLIC_TURNSTILE_SITEKEY: undefined
}));

import { actions, load } from './+page.server';

interface BoundCall {
	sql: string;
	args: unknown[];
}

function makeFakeDb(recentCount = 0) {
	const calls: BoundCall[] = [];
	const db = {
		prepare(sql: string) {
			return {
				bind(...args: unknown[]) {
					calls.push({ sql, args });
					return {
						first: async () => ({ count: recentCount }),
						run: async () => ({ success: true })
					};
				}
			};
		}
	} as unknown as D1Database;
	return { db, calls };
}

function makeActionEvent(
	fields: Record<string, string>,
	options: {
		db?: D1Database;
		turnstileSecret?: string;
		recentCount?: number;
		fetch?: typeof globalThis.fetch;
		ip?: string;
		userAgent?: string;
	} = {}
) {
	const form = new FormData();
	for (const [k, v] of Object.entries(fields)) {
		form.set(k, v);
	}
	const headers = new Headers();
	if (options.userAgent) headers.set('user-agent', options.userAgent);
	if (options.ip) headers.set('cf-connecting-ip', options.ip);

	const setHeaders = vi.fn();
	const request = new Request('http://localhost:5174/feedback', {
		method: 'POST',
		body: form,
		headers
	});

	return {
		setHeaders,
		event: {
			request,
			platform: {
				env: {
					...(options.db ? { DB: options.db } : {}),
					...(options.turnstileSecret ? { TURNSTILE_SECRET: options.turnstileSecret } : {})
				}
			},
			getClientAddress: () => options.ip ?? '203.0.113.42',
			setHeaders,
			url: new URL('https://mudcrab.example/feedback'),
			fetch:
				options.fetch ??
				vi.fn().mockResolvedValue(new Response(JSON.stringify({ success: true }), { status: 200 }))
		} as unknown as Parameters<typeof actions.default>[0]
	};
}

describe('/feedback server load & action', () => {
	it('load returns siteKey from platform env or null', async () => {
		expect(await load({ platform: undefined } as unknown as Parameters<typeof load>[0])).toEqual({
			siteKey: null
		});
		expect(
			await load({
				platform: { env: { PUBLIC_TURNSTILE_SITEKEY: '1x00000000000000000000AA' } }
			} as unknown as Parameters<typeof load>[0])
		).toEqual({ siteKey: '1x00000000000000000000AA' });
	});

	it('stores valid bug report via D1 parameter binding and never binds raw IP or User-Agent', async () => {
		const { db, calls } = makeFakeDb(0);
		const rawIp = '198.51.100.77';
		const ua = 'Mozilla/5.0 SecretBrowser/99.0';
		const { event } = makeActionEvent(
			{
				kind: 'bug',
				message: 'Crash when loading Whiterun exterior.',
				contact: '@whiterun_tester',
				'cf-turnstile-response': 'pass-token'
			},
			{ db, turnstileSecret: '1x0000000000000000000000000000000AA', ip: rawIp, userAgent: ua }
		);

		const res = await actions.default(event);
		expect(res).toEqual({ success: true });
		expect(calls).toHaveLength(3);

		const insertCall = calls[1];
		expect(insertCall.sql).toContain('INSERT INTO feedback');
		expect(insertCall.args[1]).toBe('bug');
		expect(insertCall.args[2]).toBe('Crash when loading Whiterun exterior.');
		expect(insertCall.args[3]).toBe('@whiterun_tester');
		expect(String(insertCall.args[6])).toMatch(/^[0-9a-f]{64}$/);

		for (const call of calls) {
			for (const arg of call.args) {
				expect(String(arg)).not.toContain(rawIp);
				expect(String(arg)).not.toContain(ua);
			}
		}
	});

	it('stores modName and modVersion for compatibility reports', async () => {
		const { db, calls } = makeFakeDb(0);
		const { event } = makeActionEvent(
			{
				kind: 'compatibility',
				message: 'HUD scales cleanly at 1440p.',
				modName: 'SkyUI',
				modVersion: '5.2SE',
				'cf-turnstile-response': 'pass-token'
			},
			{ db, turnstileSecret: 'secret' }
		);

		const res = await actions.default(event);
		expect(res).toEqual({ success: true });
		expect(calls[1].args[4]).toBe('SkyUI');
		expect(calls[1].args[5]).toBe('5.2SE');
	});

	it('silently accepts honeypot submissions without touching D1', async () => {
		const { db, calls } = makeFakeDb(0);
		const { event } = makeActionEvent(
			{
				kind: 'bug',
				message: 'Buy cheap potions now!',
				website: 'https://spam.invalid'
			},
			{ db, turnstileSecret: 'secret' }
		);

		const res = await actions.default(event);
		expect(res).toEqual({ success: true });
		expect(calls).toHaveLength(0);
	});

	it('returns 400 on validation errors', async () => {
		const { db } = makeFakeDb(0);
		const { event } = makeActionEvent(
			{ kind: 'bug', message: 'short', contact: 'bad contact' },
			{ db, turnstileSecret: 'secret' }
		);
		const res = (await actions.default(event)) as {
			status: number;
			data: { errors: Record<string, string> };
		};
		expect(res.status).toBe(400);
		expect(res.data.errors.message).toBeDefined();
		expect(res.data.errors.contact).toBeDefined();
	});

	it('returns 403 when Turnstile verification fails', async () => {
		const { db, calls } = makeFakeDb(0);
		const { event } = makeActionEvent(
			{
				kind: 'bug',
				message: 'Valid bug report message.',
				'cf-turnstile-response': 'bad-token'
			},
			{
				db,
				turnstileSecret: 'secret',
				fetch: vi
					.fn()
					.mockResolvedValue(new Response(JSON.stringify({ success: false }), { status: 200 }))
			}
		);
		const res = (await actions.default(event)) as { status: number };
		expect(res.status).toBe(403);
		expect(calls).toHaveLength(0);
	});

	it('returns 429 with Retry-After when rate limit is exceeded', async () => {
		const { db } = makeFakeDb(3);
		const { event, setHeaders } = makeActionEvent(
			{
				kind: 'bug',
				message: 'Valid bug report message.',
				'cf-turnstile-response': 'pass-token'
			},
			{ db, turnstileSecret: 'secret' }
		);
		const res = (await actions.default(event)) as { status: number };
		expect(res.status).toBe(429);
		expect(setHeaders).toHaveBeenCalledWith({ 'Retry-After': '3600' });
	});

	it('returns 503 when Turnstile secret or DB binding is missing in production', async () => {
		const { db } = makeFakeDb(0);
		const noSecret = makeActionEvent({ kind: 'bug', message: 'Valid bug report message.' }, { db });
		expect(((await actions.default(noSecret.event)) as { status: number }).status).toBe(503);

		const noDb = makeActionEvent(
			{
				kind: 'bug',
				message: 'Valid bug report message.',
				'cf-turnstile-response': 'pass-token'
			},
			{ turnstileSecret: 'secret' }
		);
		expect(((await actions.default(noDb.event)) as { status: number }).status).toBe(503);
	});
});
