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
import { parsePost, type ParsedPostMeta } from './blog-parse.ts';

export { parsePost, type ParsedPost } from './blog-parse.ts';

/**
 * Blog posts live in the repository as markdown under `content/blog/`, one file per post,
 * named `<slug>.md` with YAML frontmatter (see `content/blog/README.md`). They are bundled
 * at build time, parsed on the server and cached, so the markdown parser never ships to
 * the client.
 */

export { BLOG_PROJECTS, type BlogProject };

export interface BlogPostMeta extends ParsedPostMeta {
	slug: string;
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
const FIGURE_PATTERN =
	/^!\[([^\]]*)\]\(([^)\s]+)\)[ \t]*\n(?:[ \t]*\n(?:\*([^*\n]+)\*|_([^_\n]+)_)[ \t]*\n)?/gm;

function extractFiguresFrom(markdown: string, figures: string[]): string {
	return markdown.replace(
		FIGURE_PATTERN,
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

/**
 * Extract figures only outside fenced code blocks, so an article can show image
 * markdown as an example without it turning into a figure.
 */
function extractFigures(markdown: string, figures: string[]): string {
	const lines = markdown.split('\n');
	const out: string[] = [];
	let prose: string[] = [];
	let fence: { marker: string; length: number } | undefined;
	const flushProse = () => {
		if (prose.length) out.push(extractFiguresFrom(prose.join('\n'), figures));
		prose = [];
	};
	for (const line of lines) {
		const match = line.match(/^ {0,3}(`{3,}|~{3,})/);
		if (!fence && match) {
			flushProse();
			fence = { marker: match[1][0], length: match[1].length };
			out.push(line);
		} else if (fence) {
			out.push(line);
			if (match && match[1][0] === fence.marker && match[1].length >= fence.length) {
				fence = undefined;
			}
		} else {
			prose.push(line);
		}
	}
	flushProse();
	return out.join('\n');
}

/**
 * Only http(s), mailto and scheme-less URLs (paths, anchors, protocol-relative) may
 * become href/src attributes; anything else (`javascript:`, `data:`, `vbscript:`, …)
 * is dropped so authored markdown cannot smuggle an executable URL into the page.
 * Leading control characters and embedded tabs/newlines are ignored the way browsers
 * ignore them when resolving the scheme.
 */
function isSafeUrl(url: string): boolean {
	const normalized = [...url].filter((char) => char.charCodeAt(0) > 0x20).join('');
	const scheme = normalized.match(/^([a-z][a-z0-9+.-]*):/i);
	if (!scheme) return true;
	return ['http', 'https', 'mailto'].includes(scheme[1].toLowerCase());
}

function createMarked(figures: string[]): Marked {
	const usedHeadingIds = new Set<string>();
	return new Marked({
		gfm: true,
		renderer: {
			heading(this: RendererThis, { tokens, depth }: Tokens.Heading) {
				const inner = this.parser.parseInline(tokens);
				const base = slugifyHeading(stripTags(inner));
				let id = base;
				for (let suffix = 1; usedHeadingIds.has(id); suffix++) {
					id = `${base}-${suffix}`;
				}
				usedHeadingIds.add(id);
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
				if (!isSafeUrl(href)) return inner;
				const titleAttr = title ? ` title="${escapeHtml(title)}"` : '';
				const external = /^(?:https?:)?\/\//i.test(href);
				const rel = external ? ' target="_blank" rel="noopener noreferrer"' : '';
				const hint = external ? '<span class="sr-only"> (opens in new tab)</span>' : '';
				return `<a href="${escapeHtml(href)}"${titleAttr}${rel}>${inner}${hint}</a>`;
			},
			image({ href, title, text }: Tokens.Image) {
				if (!isSafeUrl(href)) return escapeHtml(text);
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

/**
 * Captions go through the same renderers as the body, so raw HTML in a caption is
 * escaped and link schemes are checked exactly like everywhere else.
 */
function inlineMarkdown(text: string): string {
	return createMarked([]).parseInline(text) as string;
}

/** Render one post body (markdown without frontmatter) to article HTML. */
export function renderMarkdown(markdown: string): string {
	const figures: string[] = [];
	const prepared = extractFigures(markdown, figures);
	return createMarked(figures).parse(prepared) as string;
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
