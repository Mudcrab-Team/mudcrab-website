export const TURNSTILE_ORIGIN = 'https://challenges.cloudflare.com';
export const TURNSTILE_SCRIPT_SRC =
	'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';

/** Conditionally extend CSP directives on /feedback for Cloudflare Turnstile. */
export function applyTurnstileCsp(cspHeader: string, enabled: boolean): string {
	if (!enabled || !cspHeader.trim()) return cspHeader;
	const directives = cspHeader
		.split(';')
		.map((part) => part.trim())
		.filter(Boolean);

	let hasScript = false;
	let hasFrame = false;
	let hasConnect = false;
	const updated = directives.map((directive) => {
		const [name, ...values] = directive.split(/\s+/);
		if (name === 'script-src') {
			hasScript = true;
			return values.includes(TURNSTILE_ORIGIN) ? directive : `${directive} ${TURNSTILE_ORIGIN}`;
		}
		if (name === 'frame-src') {
			hasFrame = true;
			return values.includes(TURNSTILE_ORIGIN) ? directive : `${directive} ${TURNSTILE_ORIGIN}`;
		}
		if (name === 'connect-src') {
			hasConnect = true;
			return values.includes(TURNSTILE_ORIGIN) ? directive : `${directive} ${TURNSTILE_ORIGIN}`;
		}
		return directive;
	});

	if (!hasScript) updated.push(`script-src 'self' ${TURNSTILE_ORIGIN}`);
	if (!hasFrame) updated.push(`frame-src 'self' ${TURNSTILE_ORIGIN}`);
	if (!hasConnect) updated.push(`connect-src 'self' ${TURNSTILE_ORIGIN}`);
	return updated.join('; ');
}
