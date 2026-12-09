import { fail } from '@sveltejs/kit';
import { dev } from '$app/environment';
import { env as privateEnv } from '$env/dynamic/private';
import { env as publicEnv } from '$env/dynamic/public';
import {
	hashIp,
	validateFeedback,
	type CleanFeedback,
	type FeedbackErrors
} from '$lib/server/feedback';
import {
	checkRateLimit,
	D1FeedbackStore,
	devMemoryStore,
	IP_HASH_RETENTION_MS,
	type FeedbackStore
} from '$lib/server/store';
import { verifyTurnstile } from '$lib/server/turnstile';
import type { Actions, PageServerLoad } from './$types';

export interface FeedbackFormValues {
	kind: string;
	message: string;
	contact: string;
	modName: string;
	modVersion: string;
}

export interface FeedbackActionResult {
	success?: boolean;
	formError?: string;
	errors?: FeedbackErrors;
	values?: FeedbackFormValues;
}

export const load: PageServerLoad = ({ platform }) => {
	const siteKey =
		platform?.env?.PUBLIC_TURNSTILE_SITEKEY?.trim() ||
		publicEnv.PUBLIC_TURNSTILE_SITEKEY?.trim() ||
		null;
	return { siteKey };
};

function readString(formData: FormData, key: string): string {
	const value = formData.get(key);
	return typeof value === 'string' ? value : '';
}

async function persistWithRateLimit(
	store: FeedbackStore,
	ipHash: string,
	clean: CleanFeedback,
	now: Date
): Promise<{ limited: true; retryAfterSeconds: number } | { limited: false }> {
	const limit = await checkRateLimit(store, ipHash, now);
	if (!limit.allowed) {
		return { limited: true, retryAfterSeconds: limit.retryAfterSeconds };
	}
	const createdAt = now.toISOString();
	const purgeBeforeIso = new Date(now.getTime() - IP_HASH_RETENTION_MS).toISOString();
	await store.insertFeedback({ createdAt, ...clean, ipHash }, purgeBeforeIso);
	return { limited: false };
}

export const actions: Actions = {
	default: async ({ request, platform, getClientAddress, setHeaders, fetch, url }) => {
		const formData = await request.formData();
		const values: FeedbackFormValues = {
			kind: readString(formData, 'kind') || 'bug',
			message: readString(formData, 'message'),
			contact: readString(formData, 'contact'),
			modName: readString(formData, 'modName'),
			modVersion: readString(formData, 'modVersion')
		};
		const website = readString(formData, 'website');
		const cfToken = readString(formData, 'cf-turnstile-response');

		const validation = validateFeedback({ ...values, website });
		if (!validation.ok) {
			return fail(400, {
				errors: validation.errors,
				formError: 'Please fix the highlighted fields before sending.',
				values
			});
		}

		if (validation.honeypot) {
			return { success: true };
		}

		const isLoopback = url.hostname === 'localhost' || url.hostname === '127.0.0.1';
		const ip = request.headers.get('cf-connecting-ip')?.trim() || getClientAddress();
		const turnstileSecret = platform?.env?.TURNSTILE_SECRET ?? privateEnv.TURNSTILE_SECRET;
		const turnstile = await verifyTurnstile({
			token: cfToken,
			secret: turnstileSecret,
			ip,
			dev: dev || (!turnstileSecret && isLoopback),
			fetch
		});

		if (turnstile.notConfigured) {
			return fail(503, {
				formError: 'Feedback verification is not configured on this server.',
				values
			});
		}
		if (!turnstile.ok) {
			return fail(403, {
				formError: 'Verification failed. Please complete the check and try again.',
				values
			});
		}

		const db = platform?.env?.DB;
		const store = db ? new D1FeedbackStore(db) : dev || isLoopback ? devMemoryStore : null;
		if (!store) {
			return fail(503, {
				formError: 'Feedback storage is not configured on this server.',
				values
			});
		}

		const now = new Date();
		const salt = platform?.env?.FEEDBACK_SALT ?? privateEnv.FEEDBACK_SALT;
		const ipHash = await hashIp(ip, salt, now);

		let outcome: { limited: true; retryAfterSeconds: number } | { limited: false };
		try {
			outcome = await persistWithRateLimit(store, ipHash, validation.clean, now);
		} catch (err) {
			const isMissingLocalTable =
				Boolean(db) &&
				(dev || isLoopback) &&
				err instanceof Error &&
				err.message.includes('no such table');
			if (!isMissingLocalTable) throw err;
			outcome = await persistWithRateLimit(devMemoryStore, ipHash, validation.clean, now);
		}

		if (outcome.limited) {
			setHeaders({ 'Retry-After': String(outcome.retryAfterSeconds) });
			return fail(429, {
				formError: 'Too many submissions from your connection. Please wait an hour and try again.',
				values
			});
		}

		return { success: true };
	}
};
