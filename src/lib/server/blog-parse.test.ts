import { describe, expect, it } from 'vitest';
import { parsePost, validateBlogContent } from './blog-parse';

const VALID = `---
title: A Post
date: 2026-12-23
project: mudcrab
description: What happened.
---

Body with ![Chart](/blog/a-post/chart.png) inline.
`;

describe('parsePost comments and dates', () => {
	it('strips inline comments like the README example uses', () => {
		const raw = VALID.replace(
			'project: mudcrab',
			'project: mudcrab # mudcrab | skyrim-decomp'
		).replace(
			'description: What happened.',
			'description: What happened.\ntags: [weekly-changelog, engine] # optional\ncover: /blog/a-post/cover.png # optional'
		);
		const { meta } = parsePost('a-post', raw);
		expect(meta.project).toBe('mudcrab');
		expect(meta.tags).toEqual(['weekly-changelog', 'engine']);
		expect(meta.cover).toBe('/blog/a-post/cover.png');
	});

	it('keeps a hash that is part of the value', () => {
		const { meta } = parsePost(
			'a-post',
			VALID.replace('title: A Post', 'title: Fog (#1277) and C# notes')
		);
		expect(meta.title).toBe('Fog (#1277) and C# notes');
	});

	it('treats an apostrophe in a plain value as text, not a quote opener', () => {
		const { meta } = parsePost(
			'a-post',
			VALID.replace('description: What happened.', "description: It's done # note")
		);
		expect(meta.description).toBe("It's done");
	});

	it('keeps a hash inside a quoted value and strips the comment after it', () => {
		const { meta } = parsePost(
			'a-post',
			VALID.replace('description: What happened.', 'description: "Done #1" # note')
		);
		expect(meta.description).toBe('Done #1');
	});

	it('keeps a hash inside a quoted list item', () => {
		const { meta } = parsePost(
			'a-post',
			VALID.replace(
				'description: What happened.',
				"description: What happened.\ntags: ['c# notes', engine] # optional"
			)
		);
		expect(meta.tags).toEqual(['c# notes', 'engine']);
	});

	it('rejects nonexistent calendar dates', () => {
		expect(() => parsePost('a-post', VALID.replace('2026-12-23', '2026-02-30'))).toThrow(
			/date must be a real YYYY-MM-DD date/
		);
		expect(() => parsePost('a-post', VALID.replace('2026-12-23', '2026-13-01'))).toThrow(
			/date must be a real YYYY-MM-DD date/
		);
		expect(parsePost('a-post', VALID.replace('2026-12-23', '2028-02-29')).meta.date).toBe(
			'2028-02-29'
		);
	});
});

describe('validateBlogContent', () => {
	const exists = (sitePath: string) => sitePath === '/blog/a-post/chart.png';

	it('accepts a valid post whose images exist', () => {
		expect(validateBlogContent([{ slug: 'a-post', raw: VALID }], exists)).toEqual([]);
	});

	it('reports malformed frontmatter instead of throwing', () => {
		const problems = validateBlogContent([{ slug: 'a-post', raw: 'No frontmatter.' }], exists);
		expect(problems).toHaveLength(1);
		expect(problems[0]).toContain('missing frontmatter');
	});

	it('reports duplicate slugs, including case-insensitive clashes', () => {
		const problems = validateBlogContent(
			[
				{ slug: 'a-post', raw: VALID },
				{ slug: 'A-Post', raw: VALID }
			],
			exists
		);
		expect(problems.some((problem) => problem.includes('duplicates'))).toBe(true);
	});

	it('reports missing cover and body images and unrewritten Drive references', () => {
		const raw = VALID.replace(
			'description: What happened.',
			'description: What happened.\ncover: /blog/a-post/missing-cover.png'
		).replace('/blog/a-post/chart.png', '../assets/chart.png');
		const problems = validateBlogContent([{ slug: 'a-post', raw }], exists);
		expect(problems.some((problem) => problem.includes('missing-cover.png'))).toBe(true);
		expect(problems.some((problem) => problem.includes('../assets/chart.png'))).toBe(true);
	});

	it('ignores image examples inside fenced code blocks', () => {
		const raw = `${VALID}\n\`\`\`markdown\n![Example](/blog/a-post/not-real.png)\n\`\`\`\n`;
		expect(validateBlogContent([{ slug: 'a-post', raw }], exists)).toEqual([]);
	});

	it('ignores image examples inside inline code', () => {
		const raw = `${VALID}\nWrite it as \`![Alt](/example.png)\` in markdown.\n`;
		expect(validateBlogContent([{ slug: 'a-post', raw }], exists)).toEqual([]);
	});

	it('checks reference-style and titled images for existence', () => {
		const raw = `${VALID}\n![Titled](/blog/a-post/titled.png "A title")\n\n![Ref][chart]\n\n[chart]: /blog/a-post/ref.png\n`;
		const problems = validateBlogContent([{ slug: 'a-post', raw }], exists);
		expect(problems.some((problem) => problem.includes('titled.png'))).toBe(true);
		expect(problems.some((problem) => problem.includes('ref.png'))).toBe(true);
	});

	it('accepts reference-style and titled images that exist', () => {
		const raw = VALID.replace(
			'![Chart](/blog/a-post/chart.png)',
			'![Chart][chart]\n\n[chart]: /blog/a-post/chart.png "The chart"'
		);
		expect(validateBlogContent([{ slug: 'a-post', raw }], exists)).toEqual([]);
	});
});
