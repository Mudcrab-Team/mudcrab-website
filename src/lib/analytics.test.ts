import { describe, expect, it } from 'vitest';
import {
	applyAnalyticsCsp,
	buildCfBeaconAttrs,
	CF_BEACON_SRC,
	CF_CONNECT_ORIGIN,
	CF_SCRIPT_ORIGIN
} from './analytics';

describe('Cloudflare Web Analytics helpers', () => {
	it('returns null beacon attrs when token is missing or blank', () => {
		expect(buildCfBeaconAttrs(undefined)).toBeNull();
		expect(buildCfBeaconAttrs('')).toBeNull();
		expect(buildCfBeaconAttrs('   ')).toBeNull();
	});

	it('builds deferred beacon attrs with JSON token payload', () => {
		const attrs = buildCfBeaconAttrs('  test-token-123  ');
		expect(attrs).toEqual({
			src: CF_BEACON_SRC,
			'data-cf-beacon': JSON.stringify({ token: 'test-token-123' })
		});
	});

	it('leaves CSP untouched when token is absent and adds origins when present', () => {
		const baseCsp =
			"default-src 'self'; script-src 'self'; connect-src 'self' https://api.github.com";
		expect(applyAnalyticsCsp(baseCsp, undefined)).toBe(baseCsp);
		expect(applyAnalyticsCsp(baseCsp, '  ')).toBe(baseCsp);

		const withToken = applyAnalyticsCsp(baseCsp, 'tok');
		expect(withToken).toContain(`script-src 'self' ${CF_SCRIPT_ORIGIN}`);
		expect(withToken).toContain(`connect-src 'self' https://api.github.com ${CF_CONNECT_ORIGIN}`);
	});

	it('adds missing script-src/connect-src and avoids duplicating origins', () => {
		const minimal = "default-src 'self'";
		const added = applyAnalyticsCsp(minimal, 'tok');
		expect(added).toContain(`script-src 'self' ${CF_SCRIPT_ORIGIN}`);
		expect(added).toContain(`connect-src 'self' ${CF_CONNECT_ORIGIN}`);

		const already = `default-src 'self'; script-src 'self' ${CF_SCRIPT_ORIGIN}; connect-src 'self' ${CF_CONNECT_ORIGIN}`;
		expect(applyAnalyticsCsp(already, 'tok')).toBe(already);
		expect(applyAnalyticsCsp('   ', 'tok')).toBe('   ');
	});
});
