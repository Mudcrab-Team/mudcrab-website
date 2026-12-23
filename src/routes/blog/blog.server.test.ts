import { describe, expect, it } from 'vitest';
import { load as loadIndex } from './+page.server';
import { load as loadPost } from './[slug]/+page.server';
import { GET as getBlogFeed } from './feed.xml/+server';
import { GET as getSitemap } from '../sitemap.xml/+server';

describe('blog routes', () => {
	it('index load lists posts newest first', async () => {
		const data = (await loadIndex({} as Parameters<typeof loadIndex>[0])) as Exclude<
			Awaited<ReturnType<typeof loadIndex>>,
			void
		>;
		expect(data.posts).toHaveLength(2);
		expect(data.posts[0].slug).toBe('2026-12-14-20-mudcrab-weekly-changelog');
	});

	it('post load returns the rendered article', async () => {
		const data = (await loadPost({
			params: { slug: '2026-12-14-20-skyrim-decomp-weekly-changelog' }
		} as Parameters<typeof loadPost>[0])) as Exclude<Awaited<ReturnType<typeof loadPost>>, void>;
		expect(data.post.title).toContain('skyrim_decomp Weekly Changelog');
		expect(data.post.html).toContain('<figure class="blog-figure">');
	});

	it('post load 404s on an unknown slug', () => {
		expect(() =>
			loadPost({ params: { slug: 'nope' } } as Parameters<typeof loadPost>[0])
		).toThrowError(expect.objectContaining({ status: 404 }));
	});

	it('feed.xml returns an Atom feed of posts with site-origin URLs', async () => {
		const res = await getBlogFeed({
			url: new URL('https://mudcrab.dev/blog/feed.xml')
		} as Parameters<typeof getBlogFeed>[0]);
		expect(res.headers.get('content-type')).toContain('application/atom+xml');
		const xml = await res.text();
		expect(xml).toContain('<title>Mudcrab Blog</title>');
		expect(xml).toContain(
			'<link href="https://mudcrab.dev/blog/2026-12-14-20-mudcrab-weekly-changelog" />'
		);
		expect(xml).toContain('skyrim_decomp Weekly Changelog');
	});

	it('sitemap includes the blog index and every post', async () => {
		const res = await getSitemap({
			url: new URL('https://mudcrab.dev/sitemap.xml')
		} as unknown as Parameters<typeof getSitemap>[0]);
		const xml = await res.text();
		expect(xml).toContain('<loc>https://mudcrab.dev/blog</loc>');
		expect(xml).toContain(
			'<loc>https://mudcrab.dev/blog/2026-12-14-20-mudcrab-weekly-changelog</loc>'
		);
		expect(xml).toContain('<lastmod>2026-12-23</lastmod>');
	});
});
