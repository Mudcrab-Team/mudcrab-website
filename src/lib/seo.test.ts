import { describe, expect, it } from 'vitest';
import { clampDescription, joinSiteUrl, seo } from './seo';
import { resolveSiteOrigin } from './site';

describe('seo helper', () => {
	it('templates titles without duplicating Mudcrab', () => {
		expect(
			seo({ title: 'Get started', description: 'Run it.', path: '/play' }, 'http://localhost:5174')
				.title
		).toBe('Get started · Mudcrab');
		expect(
			seo(
				{ title: 'Mudcrab — Open Skyrim Engine', description: 'Run it.', path: '/' },
				'http://localhost:5174'
			).title
		).toBe('Mudcrab — Open Skyrim Engine');
	});

	it('joins canonical and image URLs to absolute paths', () => {
		const meta = seo(
			{ title: 'Modding', description: 'Specs.', path: 'modding' },
			'http://localhost:5174/'
		);
		expect(meta.canonical).toBe('http://localhost:5174/modding');
		expect(meta.image).toBe('http://localhost:5174/og/og-default.png');
		expect(joinSiteUrl('https://cdn.example/a.png', 'http://localhost:5174')).toBe(
			'https://cdn.example/a.png'
		);
	});

	it('resolves site origin from request origin or PUBLIC_SITE_URL override', () => {
		expect(resolveSiteOrigin('http://localhost:5174/')).toBe('http://localhost:5174');
		expect(resolveSiteOrigin('http://localhost:5174', 'https://mudcrab.org/')).toBe(
			'https://mudcrab.org'
		);
		expect(resolveSiteOrigin('http://localhost:5174', '   ')).toBe('http://localhost:5174');
	});

	it('clamps description to 160 characters or fewer', () => {
		const long = 'A'.repeat(200);
		const clamped = clampDescription(long);
		expect(clamped.length).toBe(160);
		expect(clamped.endsWith('…')).toBe(true);

		const exact = 'B'.repeat(160);
		expect(clampDescription(exact)).toBe(exact);
		expect(clampDescription('  hello   \n\t world  ')).toBe('hello world');
		expect(clampDescription('12345678  90', 10)).toBe('12345678…');
	});

	it('handles http URLs, trailing slashes, custom image, and explicit type', () => {
		expect(joinSiteUrl('http://example.com/a', 'https://base.test///')).toBe(
			'http://example.com/a'
		);
		expect(joinSiteUrl('foo/http://bar', 'https://base.test///')).toBe(
			'https://base.test/foo/http://bar'
		);
		const meta = seo({
			title: 'Post',
			description: 'Desc',
			path: '/post',
			image: '/og/custom.png',
			type: 'article'
		});
		expect(meta.type).toBe('article');
		expect(meta.image).toBe('/og/custom.png');
		expect(seo({ title: 'Home', description: 'D', path: '/' }).type).toBe('website');
	});
});
