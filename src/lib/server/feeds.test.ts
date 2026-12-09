import { describe, expect, it } from 'vitest';
import { buildAtomFeed, buildRobotsTxt, buildSitemapXml, escapeXml, toRfc3339 } from './feeds';

describe('XML & feed builders', () => {
	it('escapes all five XML special characters', () => {
		expect(escapeXml(`a & b < c > d "e" 'f'`)).toBe(
			'a &amp; b &lt; c &gt; d &quot;e&quot; &apos;f&apos;'
		);
	});

	it('formats dates to RFC 3339 and handles invalid dates', () => {
		expect(toRfc3339('2026-11-30T12:00:00Z')).toBe('2026-11-30T12:00:00.000Z');
		expect(toRfc3339('not-a-date')).toBe('1970-01-01T00:00:00.000Z');
	});

	it('builds robots.txt with sitemap and disallows', () => {
		const txt = buildRobotsTxt('http://localhost:5174/');
		expect(txt).toContain('Allow: /');
		expect(txt).toContain('Disallow: /components');
		expect(txt).toContain('Disallow: /api/');
		expect(txt).toContain('Sitemap: http://localhost:5174/sitemap.xml');
	});

	it('builds valid sitemap XML for routes', () => {
		const xml = buildSitemapXml('http://localhost:5174', [
			{ path: '/', lastmod: '2026-12-01T00:00:00Z' },
			{ path: '/play' }
		]);
		expect(xml).toContain('<loc>http://localhost:5174/</loc>');
		expect(xml).toContain('<lastmod>2026-12-01</lastmod>');
		expect(xml).toContain('<loc>http://localhost:5174/play</loc>');
	});

	it('builds Atom feed with escaped entries and handles empty list', () => {
		const emptyFeed = buildAtomFeed('http://localhost:5174', [], '2026-12-01T00:00:00Z');
		expect(emptyFeed).toContain('<feed xmlns="http://www.w3.org/2005/Atom">');
		expect(emptyFeed).not.toContain('<entry>');

		const feed = buildAtomFeed(
			'http://localhost:5174',
			[
				{
					id: 'https://github.com/Mudcrab-Team/mudcrab/pull/1',
					title: 'Fix <lighting> & "shadows"',
					url: 'https://github.com/Mudcrab-Team/mudcrab/pull/1',
					updated: '2026-12-01T10:00:00Z',
					summary: "Renderer's > pass"
				}
			],
			'2026-12-01T10:00:00Z'
		);
		expect(feed).toContain('<title>Fix &lt;lighting&gt; &amp; &quot;shadows&quot;</title>');
		expect(feed).toContain('<summary type="text">Renderer&apos;s &gt; pass</summary>');
		expect(feed).toContain('<updated>2026-12-01T10:00:00.000Z</updated>');
	});
});
