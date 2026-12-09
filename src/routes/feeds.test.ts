import { describe, expect, it, vi } from 'vitest';
import { clearMemoryCache } from '$lib/server/cache';
import { GET as getRobots } from './robots.txt/+server';
import { GET as getSitemap } from './sitemap.xml/+server';
import { GET as getFeed } from './releases/feed.xml/+server';

describe('feed & crawl endpoints', () => {
	it('robots.txt returns text/plain with Disallow and Sitemap', async () => {
		const res = await getRobots({
			url: new URL('http://localhost:5174/robots.txt')
		} as Parameters<typeof getRobots>[0]);
		expect(res.status).toBe(200);
		expect(res.headers.get('content-type')).toContain('text/plain');
		const text = await res.text();
		expect(text).toContain('Disallow: /components');
		expect(text).toContain('Disallow: /api/');
		expect(text).toContain('Sitemap: http://localhost:5174/sitemap.xml');
	});

	it('sitemap.xml returns application/xml with all 5 public routes', async () => {
		clearMemoryCache();
		const mockFetch = vi.fn().mockResolvedValue(new Response(JSON.stringify([]), { status: 200 }));
		const res = await getSitemap({
			fetch: mockFetch,
			url: new URL('http://localhost:5174/sitemap.xml')
		} as unknown as Parameters<typeof getSitemap>[0]);
		expect(res.status).toBe(200);
		expect(res.headers.get('content-type')).toContain('application/xml');
		const xml = await res.text();
		for (const route of ['/', '/play', '/modding', '/releases', '/roadmap', '/feedback']) {
			expect(xml).toContain(`<loc>http://localhost:5174${route}</loc>`);
		}
		expect(xml).not.toContain('/offline');
	});

	it('releases/feed.xml falls back gracefully to snapshot on upstream error', async () => {
		clearMemoryCache();
		const mockFetch = vi.fn().mockResolvedValue(new Response('fail', { status: 503 }));
		const res = await getFeed({
			fetch: mockFetch,
			url: new URL('http://localhost:5174/releases/feed.xml')
		} as unknown as Parameters<typeof getFeed>[0]);
		expect(res.status).toBe(200);
		expect(res.headers.get('content-type')).toContain('application/atom+xml');
		expect(res.headers.get('cache-control')).toContain('s-maxage=');
		const xml = await res.text();
		expect(xml).toContain('<feed xmlns="http://www.w3.org/2005/Atom">');
		expect(xml).toContain('<id>http://localhost:5174/releases/feed.xml</id>');
		expect(xml).toContain('<entry>');
	});

	it('releases/feed.xml includes live GitHub releases and sets s-maxage=900 when live', async () => {
		clearMemoryCache();
		const mockFetch = vi.fn().mockImplementation(async (input: RequestInfo | URL) => {
			const url = String(input);
			if (url.includes('/releases')) {
				return new Response(
					JSON.stringify([
						{
							tag_name: 'v0.1.0',
							name: 'Mudcrab 0.1.0',
							html_url: 'https://github.com/Mudcrab-Team/mudcrab/releases/tag/v0.1.0',
							published_at: '2026-12-01T12:00:00Z',
							prerelease: false,
							body: 'First preview release notes.',
							assets: []
						},
						{
							tag_name: 'v0.0.9',
							name: '',
							html_url: '',
							published_at: '',
							prerelease: true,
							body: '',
							assets: []
						}
					]),
					{ status: 200 }
				);
			}
			return new Response(
				JSON.stringify([
					{
						number: 1221,
						title: 'feat(renderer): add distant trees',
						html_url: 'https://github.com/Mudcrab-Team/mudcrab/pull/1221',
						merged_at: '2026-12-02T10:00:00Z',
						labels: []
					}
				]),
				{ status: 200 }
			);
		});
		const res = await getFeed({
			fetch: mockFetch,
			url: new URL('http://localhost:5174/releases/feed.xml')
		} as unknown as Parameters<typeof getFeed>[0]);
		expect(res.status).toBe(200);
		expect(res.headers.get('cache-control')).toBe('public, max-age=60, s-maxage=900');
		const xml = await res.text();
		expect(xml).toContain('<title>Mudcrab 0.1.0</title>');
		expect(xml).toContain('First preview release notes.');
		expect(xml).toContain('<title>v0.0.9</title>');
		expect(xml).toContain('PR #1221');
	});
});
