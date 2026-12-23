import hljs from 'highlight.js/lib/core';
import bash from 'highlight.js/lib/languages/bash';
import cpp from 'highlight.js/lib/languages/cpp';
import css from 'highlight.js/lib/languages/css';
import javascript from 'highlight.js/lib/languages/javascript';
import json from 'highlight.js/lib/languages/json';
import lua from 'highlight.js/lib/languages/lua';
import powershell from 'highlight.js/lib/languages/powershell';
import python from 'highlight.js/lib/languages/python';
import rust from 'highlight.js/lib/languages/rust';
import sql from 'highlight.js/lib/languages/sql';
import typescript from 'highlight.js/lib/languages/typescript';
import { Marked, type RendererThis, type Tokens } from 'marked';
import { BLOG_PROJECTS, type BlogProject } from '#lib/blog.ts';

/**
 * Blog posts live in the repository as markdown under `content/blog/`, one file per post,
 * named `<slug>.md` with YAML frontmatter (see `content/blog/README.md`). They are bundled
 * at build time, parsed on the server and cached, so the markdown parser never ships to
 * the client.
 */

export { BLOG_PROJECTS, type BlogProject };

export interface BlogPostMeta {
	slug: string;
	title: string;
	/** Publication date, `YYYY-MM-DD`. */
	date: string;
	project: BlogProject;
	description: string;
	tags: string[];
	/** Absolute site path of the cover image, when the post declares one. */
	cover?: string;
}

export interface BlogPost extends BlogPostMeta {
	/** Rendered article HTML. */
	html: string;
}

const rawPosts = import.meta.glob<string>('/content/blog/*.md', {
	query: '?raw',
	import: 'default',
	eager: true
});

function escapeHtml(value: string): string {
	return value
		.replace(/&/g, '&amp;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;')
		.replace(/"/g, '&quot;');
}

/**
 * GitHub-style heading anchor: lowercase, punctuation dropped, spaces become hyphens.
 * The weekly articles ship a hand-written table of contents with GitHub anchors, so the
 * ids generated here must match those links (`×` is written out as `x`, as in the articles).
 */
export function slugifyHeading(text: string): string {
	return text
		.toLowerCase()
		.replace(/×/g, 'x')
		.replace(/[^\p{L}\p{N}_\- ]/gu, '')
		.trim()
		.replace(/ /g, '-');
}

function stripTags(html: string): string {
	return html
		.replace(/<[^>]*>/g, '')
		.replace(/&amp;/g, '&')
		.replace(/&lt;/g, '<')
		.replace(/&gt;/g, '>')
		.replace(/&quot;/g, '"')
		.replace(/&#39;|&apos;/g, "'");
}

for (const [name, language] of Object.entries({
	bash,
	sh: bash,
	cpp,
	'c++': cpp,
	css,
	javascript,
	js: javascript,
	json,
	lua,
	luau: lua,
	powershell,
	python,
	py: python,
	rust,
	rs: rust,
	sql,
	typescript,
	ts: typescript
})) {
	if (!hljs.getLanguage(name)) hljs.registerLanguage(name, language);
}

function highlightCode(text: string, lang?: string): string {
	const language = (lang ?? '').trim().split(/\s+/)[0].toLowerCase();
	if (language && hljs.getLanguage(language)) {
		return hljs.highlight(text, { language }).value;
	}
	return escapeHtml(text);
}

/**
 * An image on its own line, optionally followed by an italic caption line, becomes a
 * figure. The placeholder is swapped back in by the HTML renderer, so raw HTML written
 * in a post can be escaped without breaking generated figures.
 */
function extractFigures(markdown: string, figures: string[]): string {
	return markdown.replace(
		/^!\[([^\]]*)\]\(([^)\s]+)\)[ \t]*\n(?:[ \t]*\n(?:\*([^*\n]+)\*|_([^_\n]+)_)[ \t]*\n)?/gm,
		(_match, alt: string, src: string, starCaption?: string, underscoreCaption?: string) => {
			const caption = starCaption ?? underscoreCaption;
			const captionHtml = caption ? `\n<figcaption>${inlineMarkdown(caption)}</figcaption>` : '';
			figures.push(
				`<figure class="blog-figure"><img src="${escapeHtml(src)}" alt="${escapeHtml(alt)}" loading="lazy" decoding="async" />${captionHtml}</figure>`
			);
			return `<!--blog-figure:${figures.length - 1}-->\n`;
		}
	);
}

function createMarked(figures: string[]): Marked {
	const headingIds = new Map<string, number>();
	return new Marked({
		gfm: true,
		renderer: {
			heading(this: RendererThis, { tokens, depth }: Tokens.Heading) {
				const inner = this.parser.parseInline(tokens);
				const base = slugifyHeading(stripTags(inner));
				const seen = headingIds.get(base) ?? 0;
				headingIds.set(base, seen + 1);
				const id = seen === 0 ? base : `${base}-${seen}`;
				return `<h${depth} id="${id}">${inner}</h${depth}>\n`;
			},
			code({ text, lang }: Tokens.Code) {
				const language = (lang ?? '').trim().split(/\s+/)[0].toLowerCase();
				const cls = language ? ` class="language-${escapeHtml(language)}"` : '';
				return `<pre><code${cls}>${highlightCode(text, lang)}</code></pre>\n`;
			},
			table(this: RendererThis, token: Tokens.Table) {
				const header = token.header
					.map((cell) => {
						const align = cell.align ? ` align="${cell.align}"` : '';
						return `<th${align}>${this.parser.parseInline(cell.tokens)}</th>`;
					})
					.join('');
				const rows = token.rows
					.map(
						(row) =>
							`<tr>${row
								.map((cell) => {
									const align = cell.align ? ` align="${cell.align}"` : '';
									return `<td${align}>${this.parser.parseInline(cell.tokens)}</td>`;
								})
								.join('')}</tr>`
					)
					.join('\n');
				return `<div class="blog-table"><table><thead><tr>${header}</tr></thead><tbody>\n${rows}\n</tbody></table></div>\n`;
			},
			link(this: RendererThis, { href, title, tokens }: Tokens.Link) {
				const inner = this.parser.parseInline(tokens);
				const titleAttr = title ? ` title="${escapeHtml(title)}"` : '';
				const external = /^https?:\/\//i.test(href);
				const rel = external ? ' target="_blank" rel="noopener noreferrer"' : '';
				return `<a href="${escapeHtml(href)}"${titleAttr}${rel}>${inner}</a>`;
			},
			image({ href, title, text }: Tokens.Image) {
				const titleAttr = title ? ` title="${escapeHtml(title)}"` : '';
				return `<img src="${escapeHtml(href)}" alt="${escapeHtml(text)}"${titleAttr} loading="lazy" decoding="async" />`;
			},
			html({ text }: Tokens.HTML | Tokens.Tag) {
				const figure = text.trim().match(/^<!--blog-figure:(\d+)-->$/);
				if (figure) return `${figures[Number(figure[1])]}\n`;
				// Posts are trusted repository content, but raw HTML is escaped so a stray
				// tag cannot break the layout or the site CSP.
				return escapeHtml(text);
			}
		}
	});
}

function inlineMarkdown(text: string): string {
	return new Marked({ gfm: true }).parseInline(text) as string;
}

/** Render one post body (markdown without frontmatter) to article HTML. */
export function renderMarkdown(markdown: string): string {
	const figures: string[] = [];
	const prepared = extractFigures(markdown, figures);
	return createMarked(figures).parse(prepared) as string;
}

export interface ParsedPost {
	meta: Omit<BlogPostMeta, 'slug'>;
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
 * Parse the small YAML subset used by blog frontmatter: flat `key: value` pairs, with
 * `tags` as a comma list or `[a, b]`. Throws with the slug in the message so a malformed
 * post fails the build loudly instead of publishing broken metadata.
 */
export function parsePost(slug: string, raw: string): ParsedPost {
	const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
	if (!match) throw new Error(`content/blog/${slug}.md: missing frontmatter block`);

	const fields = new Map<string, string>();
	for (const line of match[1].split(/\r?\n/)) {
		if (!line.trim() || line.trim().startsWith('#')) continue;
		const pair = line.match(/^([A-Za-z][\w-]*):\s*(.*)$/);
		if (!pair) throw new Error(`content/blog/${slug}.md: bad frontmatter line "${line}"`);
		fields.set(pair[1], pair[2].trim().replace(/^['"]|['"]$/g, ''));
	}

	const required = (key: string): string => {
		const value = fields.get(key);
		if (!value) throw new Error(`content/blog/${slug}.md: frontmatter is missing "${key}"`);
		return value;
	};

	const date = required('date');
	if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(date))) {
		throw new Error(`content/blog/${slug}.md: date must be YYYY-MM-DD, got "${date}"`);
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

function slugFromPath(path: string): string {
	return path.split('/').pop()?.replace(/\.md$/, '') ?? path;
}

let cached: BlogPost[] | undefined;

function loadPosts(): BlogPost[] {
	cached ??= Object.entries(rawPosts)
		.filter(([path]) => slugFromPath(path) !== 'README')
		.map(([path, raw]) => {
			const slug = slugFromPath(path);
			const { meta, body } = parsePost(slug, raw);
			return { slug, ...meta, html: renderMarkdown(body) };
		})
		.sort((a, b) => b.date.localeCompare(a.date) || a.slug.localeCompare(b.slug));
	return cached;
}

/** All posts, newest first, without rendered HTML (for the index and the feed). */
export function listBlogPosts(): BlogPostMeta[] {
	return loadPosts().map(({ html: _html, ...meta }) => meta);
}

export function getBlogPost(slug: string): BlogPost | undefined {
	return loadPosts().find((post) => post.slug === slug);
}
