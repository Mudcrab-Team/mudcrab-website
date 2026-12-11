import type { Handle, HandleServerError } from '@sveltejs/kit';
import { env } from '$env/dynamic/public';
import { applyAnalyticsCsp } from '$lib/analytics';
import { applyTurnstileCsp } from '$lib/turnstile';
import { buildSecurityHeaders } from '$lib/server/headers';

export const handle: Handle = async ({ event, resolve }) => {
	event.platform?.ctx?.tracing
		?.getActiveSpan()
		?.setAttribute('http.route', event.route?.id ?? 'unmatched');
	const response = await resolve(event);
	const analyticsToken =
		event.platform?.env?.PUBLIC_CF_ANALYTICS_TOKEN ?? env.PUBLIC_CF_ANALYTICS_TOKEN;
	const turnstileSiteKey =
		event.platform?.env?.PUBLIC_TURNSTILE_SITEKEY ?? env.PUBLIC_TURNSTILE_SITEKEY;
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

export const handleError: HandleServerError = ({ error, status }) => {
	const id = crypto.randomUUID();
	const summary = error instanceof Error ? error.message : String(error);
	console.error(`[error:${id}] status=${status} ${summary}`);
	return {
		message: 'Unable to load this page. Try again in a moment.',
		id
	};
};
