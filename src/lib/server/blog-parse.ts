import { marked, type Token } from 'marked';
import { BLOG_PROJECTS, type BlogProject } from '../blog.ts';

/**
 * Pure frontmatter parsing and content validation for blog posts. Kept free of
 * `import.meta.glob` and the article renderer so the Vite build plugin can import it
 * and fail `vite build` on a malformed post instead of deploying it.
 */

export interface ParsedPostMeta {
	title: string;
	/** Publication date, `YYYY-MM-DD`. */
	date: string;
	project: BlogProject;
	description: string;
	tags: string[];
	/** Absolute site path of the cover image, when the post declares one. */
	cover?: string;
}

export interface ParsedPost {
	meta: ParsedPostMeta;
	body: string;
}

function parseTags(value: string | undefined): string[] {
	if (!value) return [];
	return value
		.replace(/^\[|\]$/g, '')
		.split(',')
		.map((tag) => tag.trim().replace(/^['"]|['"]$/g, ''))
		.filter(Boolean);
}

/**
 * Drop a YAML-style inline comment (`value # comment`). A `#` only starts a comment
 * when preceded by whitespace and outside quotes and flow collections, so titles like
 * `Fog (#1277)` or `C# notes` keep their text.
 */
function stripInlineComment(value: string): string {
	let quote: string | undefined;
	let depth = 0;
	// A quote only opens a quoted scalar where one can start: at the start of the
	// value or right after a flow-collection opener/separator. An apostrophe inside
	// a plain word (`It's done`) is text, not a quote opener.
	let atScalarStart = true;
	for (let i = 0; i < value.length; i++) {
		const char = value[i];
		if (quote) {
			if (char === quote) {
				quote = undefined;
				atScalarStart = false;
			}
		} else if ((char === "'" || char === '"') && atScalarStart) {
			quote = char;
		} else if (char === '[' || char === '{') {
			depth++;
			atScalarStart = true;
		} else if (char === ']' || char === '}') {
			depth = Math.max(0, depth - 1);
			atScalarStart = false;
		} else if (char === ',') {
			atScalarStart = true;
		} else if (char === '#' && depth === 0 && i > 0 && /\s/.test(value[i - 1])) {
			return value.slice(0, i).trimEnd();
		} else if (!/\s/.test(char)) {
			atScalarStart = false;
		}
	}
	return value;
}

function isRealCalendarDate(date: string): boolean {
	const match = date.match(/^(\d{4})-(\d{2})-(\d{2})$/);
	if (!match) return false;
	const [year, month, day] = match.slice(1).map(Number);
	const parsed = new Date(Date.UTC(year, month - 1, day));
	return (
		parsed.getUTCFullYear() === year &&
		parsed.getUTCMonth() === month - 1 &&
		parsed.getUTCDate() === day
	);
}

/**
 * Parse the small YAML subset used by blog frontmatter: flat `key: value` pairs, with
 * `tags` as a comma list or `[a, b]` and `#` comments (whole-line or inline). Throws
 * with the slug in the message so a malformed post fails loudly instead of publishing
 * broken metadata.
 */
export function parsePost(slug: string, raw: string): ParsedPost {
	const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
	if (!match) throw new Error(`content/blog/${slug}.md: missing frontmatter block`);

	const fields = new Map<string, string>();
	for (const line of match[1].split(/\r?\n/)) {
		if (!line.trim() || line.trim().startsWith('#')) continue;
		const pair = line.match(/^([A-Za-z][\w-]*):\s*(.*)$/);
		if (!pair) throw new Error(`content/blog/${slug}.md: bad frontmatter line "${line}"`);
		fields.set(
			pair[1],
			stripInlineComment(pair[2])
				.trim()
				.replace(/^['"]|['"]$/g, '')
		);
	}

	const required = (key: string): string => {
		const value = fields.get(key);
		if (!value) throw new Error(`content/blog/${slug}.md: frontmatter is missing "${key}"`);
		return value;
	};

	const date = required('date');
	if (!isRealCalendarDate(date)) {
		throw new Error(`content/blog/${slug}.md: date must be a real YYYY-MM-DD date, got "${date}"`);
	}
	const project = required('project');
	if (!(BLOG_PROJECTS as readonly string[]).includes(project)) {
		throw new Error(
			`content/blog/${slug}.md: project must be one of ${BLOG_PROJECTS.join(', ')}, got "${project}"`
		);
	}

	return {
		meta: {
			title: required('title'),
			date,
			project: project as BlogProject,
			description: required('description'),
			tags: parseTags(fields.get('tags')),
			cover: fields.get('cover') || undefined
		},
		body: raw.slice(match[0].length)
	};
}

/**
 * Image hrefs the article actually renders, from the parsed markdown tokens. Inline
 * and fenced code examples are not image tokens, so they are ignored; inline,
 * reference-style and titled images all resolve to their href.
 */
function collectImageHrefs(markdown: string): string[] {
	const hrefs: string[] = [];
	const walk = (tokens: Token[]) => {
		for (const token of tokens) {
			if (token.type === 'image') hrefs.push(token.href);
			if ('tokens' in token && token.tokens) walk(token.tokens);
			if (token.type === 'list') walk(token.items);
			if (token.type === 'table') {
				for (const cell of [...token.header, ...token.rows.flat()]) walk(cell.tokens);
			}
		}
	};
	walk(marked.lexer(markdown));
	return hrefs;
}

export interface BlogContentEntry {
	slug: string;
	raw: string;
}

/**
 * Validate every post the way the build does: parseable frontmatter, unique slugs and
 * cover/body image references that exist under `static/`. `assetExists` receives an
 * absolute site path such as `/blog/<slug>/figure.png`. Returns one message per
 * problem; an empty array means the content is publishable.
 */
export function validateBlogContent(
	entries: BlogContentEntry[],
	assetExists: (sitePath: string) => boolean
): string[] {
	const problems: string[] = [];
	const seenSlugs = new Map<string, string>();

	for (const { slug, raw } of entries) {
		const folded = slug.toLowerCase();
		const clash = seenSlugs.get(folded);
		if (clash) {
			problems.push(`content/blog/${slug}.md: slug duplicates "${clash}" (case-insensitive)`);
		} else {
			seenSlugs.set(folded, slug);
		}
		if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
			problems.push(`content/blog/${slug}.md: slug must be lowercase words joined by hyphens`);
		}

		let parsed: ParsedPost;
		try {
			parsed = parsePost(slug, raw);
		} catch (error) {
			problems.push(error instanceof Error ? error.message : String(error));
			continue;
		}

		const checkAsset = (sitePath: string, what: string) => {
			if (/^https?:\/\//i.test(sitePath)) return;
			if (!sitePath.startsWith('/')) {
				problems.push(
					`content/blog/${slug}.md: ${what} "${sitePath}" is not an absolute site path ` +
						`(rewrite Drive references to /blog/${slug}/<file>)`
				);
				return;
			}
			if (!assetExists(sitePath)) {
				problems.push(`content/blog/${slug}.md: ${what} "${sitePath}" has no file under static/`);
			}
		};

		if (parsed.meta.cover) checkAsset(parsed.meta.cover, 'cover');
		for (const href of collectImageHrefs(parsed.body)) {
			checkAsset(href, 'image');
		}
	}

	return problems;
}
