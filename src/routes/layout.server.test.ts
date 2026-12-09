import { describe, expect, it } from 'vitest';
import { load } from './+layout.server';

describe('+layout.server load', () => {
	it('uses url.origin when PUBLIC_SITE_URL is unset', () => {
		const result = load({
			url: new URL('http://localhost:5174/play'),
			platform: undefined
		} as Parameters<typeof load>[0]);
		expect(result).toEqual({ origin: 'http://localhost:5174' });
	});

	it('prefers PUBLIC_SITE_URL when provided on platform.env', () => {
		const result = load({
			url: new URL('http://localhost:5174/play'),
			platform: { env: { PUBLIC_SITE_URL: 'https://mudcrab.example.org/' } }
		} as unknown as Parameters<typeof load>[0]);
		expect(result).toEqual({ origin: 'https://mudcrab.example.org' });
	});
});
