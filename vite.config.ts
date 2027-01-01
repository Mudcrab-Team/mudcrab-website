import { svelteDevtools } from '@sveltejs/vite-devtools-svelte';
import tailwindcss from '@tailwindcss/vite';
import adapter from '@sveltejs/adapter-cloudflare';
import { sveltekit } from '@sveltejs/kit/vite';
import { ogygia } from 'ogygia/vite';
import { defineConfig, type Plugin } from 'vite';
import fs from 'node:fs';
import path from 'node:path';
import { validateBlogContent } from './src/lib/server/blog-parse.ts';

/**
 * Fail the build on malformed blog content (bad frontmatter, duplicate slug, cover or
 * image reference with no file under static/) instead of deploying it and breaking the
 * blog, feed and sitemap at runtime. Runs at buildStart so it fires before any
 * prerendering, including the GitHub-backed releases/roadmap data.
 */
function validateBlog(): Plugin {
	return {
		name: 'validate-blog-content',
		apply: 'build',
		buildStart() {
			const root = process.cwd();
			const contentDir = path.join(root, 'content/blog');
			const entries = fs
				.readdirSync(contentDir)
				.filter((name) => name.endsWith('.md') && name !== 'README.md')
				.map((name) => ({
					slug: name.replace(/\.md$/, ''),
					raw: fs.readFileSync(path.join(contentDir, name), 'utf8')
				}));
			const problems = validateBlogContent(entries, (sitePath) => {
				const file = path.normalize(path.join(root, 'static', sitePath));
				return file.startsWith(path.join(root, 'static')) && fs.existsSync(file);
			});
			if (problems.length) {
				throw new Error(`Invalid blog content:\n${problems.map((p) => `  - ${p}`).join('\n')}`);
			}
		}
	};
}

export default defineConfig({
	plugins: [
		validateBlog(),
		svelteDevtools(),
		tailwindcss(),
		ogygia(),
		sveltekit({
			experimental: {
				remoteFunctions: true
			},
			compilerOptions: {
				// Force runes mode for the project, except for libraries. Can be removed in svelte 6.
				runes: ({ filename }) =>
					filename.split(/[/\\]/).includes('node_modules') ? undefined : true,
				experimental: {
					async: true
				}
			},
			adapter: adapter(),
			csp: {
				mode: 'auto',
				directives: {
					'default-src': ['self'],
					'font-src': ['self', 'data:'],
					'img-src': ['self', 'data:', 'https:'],
					'style-src': ['self', 'unsafe-inline'],
					'script-src': ['self'],
					'connect-src': ['self', 'https://api.github.com'],
					'manifest-src': ['self'],
					'frame-ancestors': ['none'],
					'base-uri': ['self'],
					'form-action': ['self']
				}
			}
		})
	],
	// SvelteKit 3 + adapter-cloudflare optimize SSR deps in dev. Late discovery re-optimizes and
	// reloads the SSR module graph mid-request (500s on first load), so pre-include what we use.
	environments: {
		ssr: {
			optimizeDeps: {
				include: [
					'bits-ui',
					'@ogygia/machine',
					'devalue',
					'highlight.js/lib/core',
					'highlight.js/lib/languages/*'
				],
				// Icons are imported one by one (@lucide/svelte/icons/*); they are cheap to leave unbundled.
				exclude: ['@lucide/svelte']
			}
		}
	},
	devtools: { apply: 'serve', clientAuth: true }
});
