import { svelteDevtools } from '@sveltejs/vite-devtools-svelte';
import tailwindcss from '@tailwindcss/vite';
import adapter from '@sveltejs/adapter-cloudflare';
import { sveltekit } from '@sveltejs/kit/vite';
import { ogygia } from 'ogygia/vite';
import { defineConfig } from 'vite';

export default defineConfig({
	plugins: [
		svelteDevtools(),
		tailwindcss(),
		ogygia(),
		sveltekit({
			compilerOptions: {
				// Force runes mode for the project, except for libraries. Can be removed in svelte 6.
				runes: ({ filename }) =>
					filename.split(/[/\\]/).includes('node_modules') ? undefined : true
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
