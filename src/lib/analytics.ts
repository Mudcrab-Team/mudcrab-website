export const CF_BEACON_SRC = 'https://static.cloudflareinsights.com/beacon.min.js';
export const CF_SCRIPT_ORIGIN = 'https://static.cloudflareinsights.com';
export const CF_CONNECT_ORIGIN = 'https://cloudflareinsights.com';

export interface CfBeaconAttrs {
	src: string;
	'data-cf-beacon': string;
}

/** Build attributes for Cloudflare Web Analytics beacon, or null when token is absent. */
export function buildCfBeaconAttrs(token: string | undefined): CfBeaconAttrs | null {
	const trimmed = token?.trim();
	if (!trimmed) return null;
	return {
		src: CF_BEACON_SRC,
		'data-cf-beacon': JSON.stringify({ token: trimmed })
	};
}

/** Conditionally extend CSP script-src and connect-src for Cloudflare Web Analytics. */
export function applyAnalyticsCsp(cspHeader: string, token: string | undefined): string {
	if (!token?.trim() || !cspHeader.trim()) return cspHeader;
	const directives = cspHeader
		.split(';')
		.map((part) => part.trim())
		.filter(Boolean);

	let hasScript = false;
	let hasConnect = false;
	const updated = directives.map((directive) => {
		const [name, ...values] = directive.split(/\s+/);
		if (name === 'script-src') {
			hasScript = true;
			return values.includes(CF_SCRIPT_ORIGIN) ? directive : `${directive} ${CF_SCRIPT_ORIGIN}`;
		}
		if (name === 'connect-src') {
			hasConnect = true;
			return values.includes(CF_CONNECT_ORIGIN) ? directive : `${directive} ${CF_CONNECT_ORIGIN}`;
		}
		return directive;
	});

	if (!hasScript) updated.push(`script-src 'self' ${CF_SCRIPT_ORIGIN}`);
	if (!hasConnect) updated.push(`connect-src 'self' ${CF_CONNECT_ORIGIN}`);
	return updated.join('; ');
}
