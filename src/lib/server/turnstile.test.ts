import { afterEach, describe, expect, it, vi } from 'vitest';
import { applyTurnstileCsp, TURNSTILE_ORIGIN } from '$lib/turnstile';
import { TURNSTILE_TIMEOUT_MS, verifyTurnstile } from './turnstile';

afterEach(() => {
	vi.useRealTimers();
	vi.restoreAllMocks();
});

describe('verifyTurnstile', () => {
	it('skips with console.warn in dev when secret is unset', async () => {
		const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
		const result = await verifyTurnstile({ token: undefined, secret: undefined, dev: true });
		expect(result).toEqual({ ok: true, skipped: true });
		expect(warn).toHaveBeenCalledOnce();
	});

	it('returns notConfigured in production when secret is unset', async () => {
		const result = await verifyTurnstile({ token: 'tok', secret: undefined, dev: false });
		expect(result.ok).toBe(false);
		expect(result.notConfigured).toBe(true);
	});

	it('fails closed when secret is set and token is missing', async () => {
		const fetchFn = vi.fn();
		const result = await verifyTurnstile({
			token: '   ',
			secret: '1x0000000000000000000000000000000AA',
			fetch: fetchFn
		});
		expect(result).toEqual({ ok: false, error: 'missing-token' });
		expect(fetchFn).not.toHaveBeenCalled();
	});

	it('succeeds when Cloudflare siteverify returns success: true', async () => {
		const fetchFn = vi
			.fn()
			.mockResolvedValue(new Response(JSON.stringify({ success: true }), { status: 200 }));
		const result = await verifyTurnstile({
			token: 'test-token',
			secret: '1x0000000000000000000000000000000AA',
			ip: '203.0.113.42',
			fetch: fetchFn
		});
		expect(result).toEqual({ ok: true });
		expect(fetchFn).toHaveBeenCalledOnce();
		const [, init] = fetchFn.mock.calls[0];
		expect(init?.method).toBe('POST');
		const body = init?.body as URLSearchParams;
		expect(body.get('response')).toBe('test-token');
		expect(body.get('remoteip')).toBe('203.0.113.42');
	});

	it('fails closed when siteverify returns success: false', async () => {
		const fetchFn = vi.fn().mockResolvedValue(
			new Response(JSON.stringify({ success: false, 'error-codes': ['invalid-input-response'] }), {
				status: 200
			})
		);
		const result = await verifyTurnstile({
			token: 'bad-token',
			secret: 'sec',
			fetch: fetchFn
		});
		expect(result).toEqual({ ok: false, error: 'invalid-input-response' });
	});

	it('fails closed on HTTP 500 or network error', async () => {
		const httpFail = vi.fn().mockResolvedValue(new Response('err', { status: 500 }));
		expect(await verifyTurnstile({ token: 't', secret: 's', fetch: httpFail })).toEqual({
			ok: false,
			error: 'http-500'
		});

		const netFail = vi.fn().mockRejectedValue(new Error('ECONNRESET'));
		expect(await verifyTurnstile({ token: 't', secret: 's', fetch: netFail })).toEqual({
			ok: false,
			error: 'network-error'
		});
	});

	it('aborts and fails closed on timeout', async () => {
		vi.useFakeTimers();
		const slowFetch = vi.fn(
			(_url: RequestInfo | URL, init?: RequestInit) =>
				new Promise<Response>((_resolve, reject) => {
					init?.signal?.addEventListener('abort', () => {
						const err = new Error('The operation was aborted');
						err.name = 'AbortError';
						reject(err);
					});
				})
		);

		const promise = verifyTurnstile({ token: 't', secret: 's', fetch: slowFetch });
		await vi.advanceTimersByTimeAsync(TURNSTILE_TIMEOUT_MS + 10);
		const result = await promise;
		expect(result).toEqual({ ok: false, error: 'timeout' });
	});
});

describe('applyTurnstileCsp', () => {
	it('leaves CSP unchanged when disabled', () => {
		const base = "default-src 'self'; script-src 'self'";
		expect(applyTurnstileCsp(base, false)).toBe(base);
	});

	it('extends script-src, frame-src, and connect-src when enabled', () => {
		const base = "default-src 'self'; script-src 'self'; connect-src 'self' https://api.github.com";
		const extended = applyTurnstileCsp(base, true);
		expect(extended).toContain(`script-src 'self' ${TURNSTILE_ORIGIN}`);
		expect(extended).toContain(`frame-src 'self' ${TURNSTILE_ORIGIN}`);
		expect(extended).toContain(`connect-src 'self' https://api.github.com ${TURNSTILE_ORIGIN}`);
	});
});
