import { describe, expect, it } from 'vitest';
import { buildSecurityHeaders } from './headers';

describe('buildSecurityHeaders', () => {
	it('returns required security headers with strict defaults', () => {
		const headers = buildSecurityHeaders();
		expect(headers['X-Content-Type-Options']).toBe('nosniff');
		expect(headers['Referrer-Policy']).toBe('strict-origin-when-cross-origin');
		expect(headers['Permissions-Policy']).toContain('camera=()');
		expect(headers['Permissions-Policy']).toContain('interest-cohort=()');
		expect(headers['Cross-Origin-Opener-Policy']).toBe('same-origin');
		expect(headers['Strict-Transport-Security']).toContain('max-age=63072000');
	});
});
