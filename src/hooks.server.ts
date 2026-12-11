import type { Handle, HandleServerError } from '@sveltejs/kit/hooks';
import { PUBLIC_CF_ANALYTICS_TOKEN, PUBLIC_TURNSTILE_SITEKEY } from '$app/env/public';
import { applyAnalyticsCsp } from '#lib/analytics.ts';
import { applyTurnstileCsp } from '#lib/turnstile.ts';
import { buildSecurityHeaders } from '#lib/server/headers.ts';

export const handle: Handle = async ({ event, resolve }) => {
	// adapter-cloudflare's ambient ctx type predates Tracing.getActiveSpan; the runtime has it.
	const tracing = event.platform?.ctx?.tracing as Tracing | undefined;
	tracing?.getActiveSpan()?.setAttribute('http.route', event.route?.id ?? 'unmatched');
	const response = await resolve(event);
	const analyticsToken =
		event.platform?.env?.PUBLIC_CF_ANALYTICS_TOKEN ?? PUBLIC_CF_ANALYTICS_TOKEN;
	const turnstileSiteKey =
		event.platform?.env?.PUBLIC_TURNSTILE_SITEKEY ?? PUBLIC_TURNSTILE_SITEKEY;
	const isFeedbackRoute =
		event.url?.pathname === '/feedback' || Boolean(event.url?.pathname?.startsWith('/feedback/'));
	const existingCsp = response.headers.get('Content-Security-Policy');
	if (existingCsp) {
		let nextCsp = applyAnalyticsCsp(existingCsp, analyticsToken);
		nextCsp = applyTurnstileCsp(nextCsp, Boolean(isFeedbackRoute && turnstileSiteKey?.trim()));
		response.headers.set('Content-Security-Policy', nextCsp);
	}
	for (const [name, value] of Object.entries(buildSecurityHeaders())) {
		if (!response.headers.has(name)) {
			response.headers.set(name, value);
		}
	}
	return response;
};

export const handleError: HandleServerError = ({ kind, error }) => {
	const id = crypto.randomUUID();
	const summary =
		error instanceof Error || (typeof error === 'object' && error !== null && 'message' in error)
			? String(error.message)
			: String(error);
	console.error(`[error:${id}] kind=${kind} ${summary}`);
	return {
		message: 'Unable to load this page. Try again in a moment.',
		id
	};
};
