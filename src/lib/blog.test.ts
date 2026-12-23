import { describe, expect, it } from 'vitest';
import { BLOG_PROJECT_LABELS, formatBlogDate } from './blog';

describe('blog metadata helpers', () => {
	it('labels every project', () => {
		expect(BLOG_PROJECT_LABELS).toEqual({
			mudcrab: 'Mudcrab',
			'skyrim-decomp': 'skyrim_decomp',
			'skyrim-devtools': 'skyrim-devtools'
		});
	});

	it('formats publication dates in UTC', () => {
		expect(formatBlogDate('2026-12-23')).toBe('December 23, 2026');
	});
});
