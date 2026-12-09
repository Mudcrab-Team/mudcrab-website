import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { buildResponsiveSrcset, IMAGE_DIMENSIONS, imageDimensions } from './images';

describe('imageDimensions', () => {
	it('returns intrinsic dimensions for known static images', () => {
		expect(imageDimensions('/images/showcase-03.webp')).toEqual({ width: 1600, height: 900 });
		expect(imageDimensions('/images/roadmap-journal.webp')).toEqual({ width: 1600, height: 900 });
		expect(imageDimensions('/images/feedback-hearth.webp')).toEqual({ width: 1600, height: 900 });
		expect(imageDimensions('/images/path-play.webp')).toEqual({ width: 1200, height: 896 });
	});

	it('returns undefined for unknown image paths', () => {
		expect(imageDimensions('/images/does-not-exist.webp')).toBeUndefined();
	});

	it('every registered image has positive integer dimensions', () => {
		for (const [src, dims] of Object.entries(IMAGE_DIMENSIONS)) {
			expect(src.startsWith('/images/')).toBe(true);
			expect(dims.width).toBeGreaterThan(0);
			expect(dims.height).toBeGreaterThan(0);
			expect(Number.isInteger(dims.width)).toBe(true);
			expect(Number.isInteger(dims.height)).toBe(true);
		}
	});
});

describe('buildResponsiveSrcset', () => {
	it.each([
		{
			src: '/images/showcase-03.webp',
			expected:
				'/images/showcase-03-640.webp 640w, /images/showcase-03-960.webp 960w, /images/showcase-03-1440.webp 1440w, /images/showcase-03.webp 1600w'
		},
		{
			src: '/images/path-play.webp',
			expected:
				'/images/path-play-640.webp 640w, /images/path-play-960.webp 960w, /images/path-play.webp 1200w'
		},
		{
			src: '/images/showcase-02.webp',
			expected:
				'/images/showcase-02-640.webp 640w, /images/showcase-02-960.webp 960w, /images/showcase-02-1440.webp 1440w, /images/showcase-02.webp 1600w'
		},
		{
			src: '/images/roadmap-journal.webp',
			expected:
				'/images/roadmap-journal-640.webp 640w, /images/roadmap-journal-960.webp 960w, /images/roadmap-journal-1440.webp 1440w, /images/roadmap-journal.webp 1600w'
		},
		{
			src: '/images/missing.webp',
			expected: undefined
		}
	])('returns expected srcset for $src', ({ src, expected }) => {
		expect(buildResponsiveSrcset(src)).toBe(expected);
	});
});

describe('main page image uniqueness', () => {
	it('no image key appears on more than one of the five main pages', () => {
		const root = process.cwd();
		const mainPages: Record<string, string[]> = {
			home: ['src/routes/+page.svelte', 'src/components/Hero.svelte'],
			play: ['src/routes/play/+page.svelte'],
			modding: ['src/routes/modding/+page.svelte'],
			releases: ['src/routes/releases/+page.svelte'],
			roadmap: ['src/routes/roadmap/+page.svelte']
		};
		const seen = new Map<string, string>();
		for (const [pageName, files] of Object.entries(mainPages)) {
			const keys = new Set<string>();
			for (const rel of files) {
				const content = readFileSync(join(root, rel), 'utf8');
				for (const match of content.matchAll(/\/images\/[a-z0-9-]+\.(?:webp|jpg|png)/g)) {
					keys.add(match[0]);
				}
			}
			for (const key of keys) {
				const prev = seen.get(key);
				expect(prev, `${key} is used on both ${prev} and ${pageName}`).toBeUndefined();
				seen.set(key, pageName);
			}
		}
	});
});
