import { describe, expect, it, vi } from 'vitest';
import { listBlogPosts, type BlogPostMeta } from '#lib/server/blog.ts';

const blogState = vi.hoisted(() => ({ fail: false }));

vi.mock('#lib/server/blog.ts', async (importOriginal) => {
	const actual = await importOriginal<typeof import('#lib/server/blog.ts')>();
	return {
		...actual,
		listBlogPosts: () => {
			if (blogState.fail) throw new Error('malformed post');
			return actual.listBlogPosts();
		}
	};
});
import { buildAtomFeed, escapeXml } from '#lib/server/feeds.ts';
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
		expect(data.posts.map((post: BlogPostMeta) => post.slug)).toEqual(
			listBlogPosts().map((post) => post.slug)
		);
		const dates = data.posts.map((post: BlogPostMeta) => post.date);
		expect(dates).toEqual([...dates].sort().reverse());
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
		for (const post of listBlogPosts()) {
			expect(xml).toContain(`<link href="https://mudcrab.dev/blog/${post.slug}" />`);
			expect(xml).toContain(`<title>${escapeXml(post.title)}</title>`);
		}
	});

	it('feed escapes ampersands in entry titles', () => {
		const xml = buildAtomFeed(
			'https://mudcrab.dev',
			[
				{
					id: 'https://mudcrab.dev/blog/rendering-and-tools',
					title: 'Rendering & Tools',
					url: 'https://mudcrab.dev/blog/rendering-and-tools',
					updated: '2026-12-23'
				}
			],
			'2026-12-23',
			{
				title: 'Mudcrab Blog',
				subtitle: 'Weekly changelogs',
				path: '/blog/feed.xml',
				pagePath: '/blog'
			}
		);
		expect(xml).toContain('<title>Rendering &amp; Tools</title>');
		expect(xml).not.toContain('<title>Rendering & Tools</title>');
	});

	it('sitemap includes the blog index and every post', async () => {
		const res = await getSitemap({
			url: new URL('https://mudcrab.dev/sitemap.xml')
		} as unknown as Parameters<typeof getSitemap>[0]);
		const xml = await res.text();
		expect(xml).toContain('<loc>https://mudcrab.dev/blog</loc>');
		for (const post of listBlogPosts()) {
			expect(xml).toContain(`<loc>https://mudcrab.dev/blog/${post.slug}</loc>`);
			expect(xml).toContain(`<lastmod>${post.date}</lastmod>`);
		}
	});

	it('sitemap still serves the static routes when blog loading fails', async () => {
		blogState.fail = true;
		try {
			const res = await getSitemap({
				url: new URL('https://mudcrab.dev/sitemap.xml')
			} as unknown as Parameters<typeof getSitemap>[0]);
			expect(res.status).toBe(200);
			const xml = await res.text();
			expect(xml).toContain('<loc>https://mudcrab.dev/</loc>');
			expect(xml).toContain('<loc>https://mudcrab.dev/releases</loc>');
			expect(xml).toContain('<loc>https://mudcrab.dev/blog</loc>');
			expect(xml).not.toContain('/blog/2026-');
		} finally {
			blogState.fail = false;
		}
	});
});
