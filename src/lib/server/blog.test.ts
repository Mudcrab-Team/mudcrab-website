import { describe, expect, it } from 'vitest';
import { getBlogPost, listBlogPosts, parsePost, renderMarkdown, slugifyHeading } from './blog';

const VALID = `---
title: A Post
date: 2026-12-23
project: skyrim-decomp
description: What happened.
tags: [weekly-changelog, tooling]
cover: /blog/a-post/cover.png
---

Body.
`;

describe('parsePost', () => {
	it('parses frontmatter and body', () => {
		const { meta, body } = parsePost('a-post', VALID);
		expect(meta).toEqual({
			title: 'A Post',
			date: '2026-12-23',
			project: 'skyrim-decomp',
			description: 'What happened.',
			tags: ['weekly-changelog', 'tooling'],
			cover: '/blog/a-post/cover.png'
		});
		expect(body).toContain('Body.');
	});

	it('defaults tags to empty and cover to undefined', () => {
		const raw = VALID.replace('tags: [weekly-changelog, tooling]\n', '').replace(
			'cover: /blog/a-post/cover.png\n',
			''
		);
		const { meta } = parsePost('a-post', raw);
		expect(meta.tags).toEqual([]);
		expect(meta.cover).toBeUndefined();
	});

	it('rejects a missing frontmatter block', () => {
		expect(() => parsePost('a-post', 'Just a body.')).toThrow(/missing frontmatter/);
	});

	it('rejects missing required fields, bad dates and unknown projects', () => {
		expect(() => parsePost('a-post', VALID.replace('title: A Post\n', ''))).toThrow(
			/missing "title"/
		);
		expect(() => parsePost('a-post', VALID.replace('2026-12-23', '23/12/2026'))).toThrow(
			/date must be YYYY-MM-DD/
		);
		expect(() => parsePost('a-post', VALID.replace('skyrim-decomp', 'other'))).toThrow(
			/project must be one of/
		);
	});
});

describe('slugifyHeading', () => {
	it('matches the GitHub anchors used in the weekly articles', () => {
		expect(slugifyHeading("What's Next?")).toBe('whats-next');
		expect(slugifyHeading('Closing the .text Gap: Zero Unexplained Bytes')).toBe(
			'closing-the-text-gap-zero-unexplained-bytes'
		);
		expect(slugifyHeading('6.75× Faster Windows Validation & Offline Tests')).toBe(
			'675x-faster-windows-validation--offline-tests'
		);
		expect(
			slugifyHeading('Scaling PowerRampBlended Fog to Match Retail Opaque Horizons (#1277)')
		).toBe('scaling-powerrampblended-fog-to-match-retail-opaque-horizons-1277');
	});
});

describe('renderMarkdown', () => {
	it('gives headings anchor ids and deduplicates repeats', () => {
		const html = renderMarkdown('## Week at a Glance\n\n## Week at a Glance\n');
		expect(html).toContain('<h2 id="week-at-a-glance">');
		expect(html).toContain('<h2 id="week-at-a-glance-1">');
	});

	it('wraps tables for horizontal scrolling', () => {
		const html = renderMarkdown('| PR | Area |\n|---|---|\n| #1 | Engine |\n');
		expect(html).toContain('<div class="blog-table"><table>');
		expect(html).toContain('<td>Engine</td>');
	});

	it('highlights known code languages and escapes unknown ones', () => {
		const rust = renderMarkdown('```rust\nfn main() {}\n```\n');
		expect(rust).toContain('class="language-rust"');
		expect(rust).toContain('hljs-keyword');
		const unknown = renderMarkdown('```wgsl\nlet x = a < b;\n```\n');
		expect(unknown).toContain('a &lt; b');
	});

	it('turns an image plus italic line into a figure with caption', () => {
		const html = renderMarkdown('![Chart alt](/blog/post/chart.png)\n\n*Figure 1: A caption.*\n');
		expect(html).toContain('<figure class="blog-figure">');
		expect(html).toContain('<img src="/blog/post/chart.png" alt="Chart alt"');
		expect(html).toContain('<figcaption>Figure 1: A caption.</figcaption>');
	});

	it('turns a lone image into a figure without caption', () => {
		const html = renderMarkdown('![Chart alt](/blog/post/chart.png)\n\nText after.\n');
		expect(html).toContain('<figure class="blog-figure">');
		expect(html).not.toContain('<figcaption>');
	});

	it('opens external links in a new tab and leaves anchors alone', () => {
		const html = renderMarkdown(
			'[repo](https://github.com/Mudcrab-Team/mudcrab) and [top](#top)\n'
		);
		expect(html).toContain('target="_blank" rel="noopener noreferrer"');
		expect(html).toContain('<a href="#top">top</a>');
	});

	it('escapes raw HTML instead of rendering it', () => {
		const html = renderMarkdown('Before\n\n<script>alert(1)</script>\n');
		expect(html).not.toContain('<script>');
		expect(html).toContain('&lt;script&gt;');
	});
});

describe('seeded posts', () => {
	it('lists the December 14–20, 2026 articles newest first', () => {
		const posts = listBlogPosts();
		expect(posts.map((post) => post.slug)).toEqual([
			'2026-12-14-20-mudcrab-weekly-changelog',
			'2026-12-14-20-skyrim-decomp-weekly-changelog'
		]);
		expect(posts[0].project).toBe('mudcrab');
		expect(posts[1].project).toBe('skyrim-decomp');
	});

	it('renders figures, captions and table-of-contents anchors', () => {
		const mudcrab = getBlogPost('2026-12-14-20-mudcrab-weekly-changelog');
		expect(mudcrab?.html).toContain(
			'src="/blog/2026-12-14-20-mudcrab-weekly-changelog/fog-power-ramp-blended-scale.png"'
		);
		expect(mudcrab?.html).toContain('<figcaption>Figure 1:');
		expect(mudcrab?.html).toContain('href="#whats-next"');
		expect(mudcrab?.html).toContain('id="whats-next"');

		const decomp = getBlogPost('2026-12-14-20-skyrim-decomp-weekly-changelog');
		expect(decomp?.html).toContain('skyrim-decomp-weekly-velocity-2026-12-14-20-brt.png');
		expect(decomp?.html).toContain('id="675x-faster-windows-validation--offline-tests"');
		expect(getBlogPost('no-such-post')).toBeUndefined();
	});
});
