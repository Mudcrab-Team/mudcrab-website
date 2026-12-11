import { defineEnvVars } from '@sveltejs/kit/env';

export const variables = defineEnvVars({
	PUBLIC_CF_ANALYTICS_TOKEN: { public: true, schema: (input) => input },
	PUBLIC_TURNSTILE_SITEKEY: { public: true, schema: (input) => input },
	TURNSTILE_SECRET: { schema: (input) => input },
	FEEDBACK_SALT: { schema: (input) => input },
	GITHUB_TOKEN: { schema: (input) => input }
});
