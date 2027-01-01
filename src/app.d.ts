// See https://svelte.dev/docs/kit/types#app.d.ts
// for information about these interfaces
declare global {
	interface Env {
		GITHUB_TOKEN?: string;
		PUBLIC_COMMIT?: string;
		PUBLIC_SITE_URL?: string;
		PUBLIC_CF_ANALYTICS_TOKEN?: string;
		DB?: D1Database;
		DECOMP_INGEST_TOKEN?: string;
		TURNSTILE_SECRET?: string;
		FEEDBACK_SALT?: string;
		PUBLIC_TURNSTILE_SITEKEY?: string;
	}

	namespace App {
		interface Platform {
			env: Env;
			ctx: ExecutionContext;
			cf?: IncomingRequestCfProperties;
		}

		interface Error {
			message: string;
			id?: string;
		}
		// interface Locals {}
		// interface PageData {}
		// interface PageState {}
	}

	interface Window {
		turnstile?: {
			render: (
				container: HTMLElement,
				options: {
					sitekey: string;
					appearance?: 'always' | 'execute' | 'interaction-only';
					theme?: 'light' | 'dark' | 'auto';
				}
			) => string;
			reset: (widgetId?: string) => void;
		};
	}
}

export {};
