import { describe, expect, it } from 'vitest';
import { applyTurnstileCsp, TURNSTILE_ORIGIN } from './turnstile';

describe('applyTurnstileCsp', () => {
	it('returns header unchanged when disabled or empty', () => {
		const csp = "default-src 'self'; script-src 'self'";
		expect(applyTurnstileCsp(csp, false)).toBe(csp);
		expect(applyTurnstileCsp('   ', true)).toBe('   ');
	});

	it('appends TURNSTILE_ORIGIN to existing script-src, frame-src, and connect-src without duplicating', () => {
		const csp = `default-src 'self'; script-src 'self'; frame-src 'self'; connect-src 'self'`;
		const once = applyTurnstileCsp(csp, true);
		expect(once).toContain(`script-src 'self' ${TURNSTILE_ORIGIN}`);
		expect(once).toContain(`frame-src 'self' ${TURNSTILE_ORIGIN}`);
		expect(once).toContain(`connect-src 'self' ${TURNSTILE_ORIGIN}`);

		const twice = applyTurnstileCsp(once, true);
		expect(twice).toBe(once);
	});

	it('adds missing script-src, frame-src, and connect-src directives when absent', () => {
		const minimal = "default-src 'self'";
		const result = applyTurnstileCsp(minimal, true);
		expect(result).toContain(`script-src 'self' ${TURNSTILE_ORIGIN}`);
		expect(result).toContain(`frame-src 'self' ${TURNSTILE_ORIGIN}`);
		expect(result).toContain(`connect-src 'self' ${TURNSTILE_ORIGIN}`);
	});
});
