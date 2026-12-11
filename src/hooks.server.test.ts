import { describe, expect, it, vi } from 'vitest';

vi.mock('$env/dynamic/public', () => ({ env: {} }));

const setAttribute = vi.fn();
const tracedPlatform = {
	ctx: { tracing: { getActiveSpan: () => ({ setAttribute }) } }
};

import { handle, handleError } from './hooks.server';
import { CF_CONNECT_ORIGIN, CF_SCRIPT_ORIGIN } from '$lib/analytics';
import { TURNSTILE_ORIGIN } from '$lib/turnstile';

function makeEvent(envOverrides: Record<string, string> = {}, pathname = '/') {
	return {
		url: new URL(`http://localhost:5174${pathname}`),
		platform: Object.keys(envOverrides).length ? { env: envOverrides } : undefined
	} as Parameters<typeof handle>[0]['event'];
}

describe('hooks.server handle tracing', () => {
	it('tags the active span with the matched route id', async () => {
		const event = {
			...makeEvent(),
			platform: tracedPlatform,
			route: { id: '/roadmap' }
		} as unknown as Parameters<typeof handle>[0]['event'];
		await handle({ event, resolve: async () => new Response('ok') });
		expect(setAttribute).toHaveBeenCalledWith('http.route', '/roadmap');
	});

	it('falls back when no route matched', async () => {
		const event = {
			...makeEvent(),
			platform: tracedPlatform
		} as unknown as Parameters<typeof handle>[0]['event'];
		await handle({ event, resolve: async () => new Response('ok') });
		expect(setAttribute).toHaveBeenLastCalledWith('http.route', 'unmatched');
	});
});

describe('hooks.server handle CSP integration', () => {
	it('keeps CSP strict when PUBLIC_CF_ANALYTICS_TOKEN is unset', async () => {
		const res = await handle({
			event: makeEvent(),
			resolve: async () =>
				new Response('ok', {
					headers: {
						'Content-Security-Policy':
							"default-src 'self'; script-src 'self'; connect-src 'self' https://api.github.com"
					}
				})
		});
		const csp = res.headers.get('Content-Security-Policy') ?? '';
		expect(csp).not.toContain(CF_SCRIPT_ORIGIN);
		expect(csp).not.toContain(CF_CONNECT_ORIGIN);
	});

	it('extends script-src and connect-src when PUBLIC_CF_ANALYTICS_TOKEN is set', async () => {
		const res = await handle({
			event: makeEvent({ PUBLIC_CF_ANALYTICS_TOKEN: 'cf-token-abc' }),
			resolve: async () =>
				new Response('ok', {
					headers: {
						'Content-Security-Policy':
							"default-src 'self'; script-src 'self'; connect-src 'self' https://api.github.com"
					}
				})
		});
		const csp = res.headers.get('Content-Security-Policy') ?? '';
		expect(csp).toContain(`script-src 'self' ${CF_SCRIPT_ORIGIN}`);
		expect(csp).toContain(`connect-src 'self' https://api.github.com ${CF_CONNECT_ORIGIN}`);
	});

	it('extends CSP for Turnstile only on /feedback when PUBLIC_TURNSTILE_SITEKEY is set', async () => {
		const baseCsp =
			"default-src 'self'; script-src 'self'; connect-src 'self' https://api.github.com";

		const feedbackRes = await handle({
			event: makeEvent({ PUBLIC_TURNSTILE_SITEKEY: '1x00000000000000000000AA' }, '/feedback'),
			resolve: async () => new Response('ok', { headers: { 'Content-Security-Policy': baseCsp } })
		});
		const feedbackCsp = feedbackRes.headers.get('Content-Security-Policy') ?? '';
		expect(feedbackCsp).toContain(`script-src 'self' ${TURNSTILE_ORIGIN}`);
		expect(feedbackCsp).toContain(`frame-src 'self' ${TURNSTILE_ORIGIN}`);

		const homeRes = await handle({
			event: makeEvent({ PUBLIC_TURNSTILE_SITEKEY: '1x00000000000000000000AA' }, '/'),
			resolve: async () => new Response('ok', { headers: { 'Content-Security-Policy': baseCsp } })
		});
		expect(homeRes.headers.get('Content-Security-Policy')).not.toContain(TURNSTILE_ORIGIN);

		const noKeyRes = await handle({
			event: makeEvent({}, '/feedback'),
			resolve: async () => new Response('ok', { headers: { 'Content-Security-Policy': baseCsp } })
		});
		expect(noKeyRes.headers.get('Content-Security-Policy')).not.toContain(TURNSTILE_ORIGIN);
	});

	it('handleError logs error summary and returns safe message with UUID', () => {
		const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
		const out1 = handleError({
			error: new Error('boom'),
			event: makeEvent(),
			status: 500,
			message: 'Internal Error'
		}) as { message: string; id: string };
		expect(out1.message).toBe('Unable to load this page. Try again in a moment.');
		expect(out1.id).toMatch(/^[0-9a-f-]{36}$/);
		expect(errSpy).toHaveBeenCalledWith(expect.stringContaining('status=500 boom'));

		const out2 = handleError({
			error: 'plain string error',
			event: makeEvent(),
			status: 404,
			message: 'Not Found'
		}) as { message: string; id: string };
		expect(out2.id).toMatch(/^[0-9a-f-]{36}$/);
		expect(errSpy).toHaveBeenCalledWith(expect.stringContaining('status=404 plain string error'));
		errSpy.mockRestore();
	});
});
