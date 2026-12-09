/** Security headers applied to all dynamic SvelteKit responses. */
export function buildSecurityHeaders(): Record<string, string> {
	return {
		'X-Content-Type-Options': 'nosniff',
		'Referrer-Policy': 'strict-origin-when-cross-origin',
		'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), interest-cohort=()',
		'Cross-Origin-Opener-Policy': 'same-origin',
		'Strict-Transport-Security': 'max-age=63072000; includeSubDomains'
	};
}
