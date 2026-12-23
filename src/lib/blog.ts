/** Shared blog metadata helpers, safe to import from pages (no markdown parser here). */

export const BLOG_PROJECTS = ['mudcrab', 'skyrim-decomp', 'skyrim-devtools'] as const;
export type BlogProject = (typeof BLOG_PROJECTS)[number];

export const BLOG_PROJECT_LABELS: Record<BlogProject, string> = {
	mudcrab: 'Mudcrab',
	'skyrim-decomp': 'skyrim_decomp',
	'skyrim-devtools': 'skyrim-devtools'
};

/** Format a `YYYY-MM-DD` publication date for display, e.g. "December 23, 2026". */
export function formatBlogDate(date: string): string {
	return new Date(`${date}T00:00:00Z`).toLocaleDateString('en-US', {
		month: 'long',
		day: 'numeric',
		year: 'numeric',
		timeZone: 'UTC'
	});
}
