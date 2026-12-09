export const TURNSTILE_SITEVERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';
export const TURNSTILE_TIMEOUT_MS = 4000;

export interface TurnstileVerifyOptions {
	token: string | null | undefined;
	secret: string | undefined;
	ip?: string;
	dev?: boolean;
	fetch?: typeof globalThis.fetch;
}

export interface TurnstileVerifyResult {
	ok: boolean;
	skipped?: boolean;
	notConfigured?: boolean;
	error?: string;
}

/** Verify a Cloudflare Turnstile token server-side. Fails closed when secret is configured. */
export async function verifyTurnstile({
	token,
	secret,
	ip,
	dev = false,
	fetch: fetchFn = globalThis.fetch
}: TurnstileVerifyOptions): Promise<TurnstileVerifyResult> {
	const trimmedSecret = secret?.trim();
	if (!trimmedSecret) {
		if (dev) {
			console.warn('[turnstile] TURNSTILE_SECRET is not set; skipping verification in dev mode.');
			return { ok: true, skipped: true };
		}
		return { ok: false, notConfigured: true, error: 'Turnstile is not configured.' };
	}

	const trimmedToken = token?.trim();
	if (!trimmedToken) {
		return { ok: false, error: 'missing-token' };
	}

	const body = new URLSearchParams({
		secret: trimmedSecret,
		response: trimmedToken
	});
	if (ip?.trim()) {
		body.set('remoteip', ip.trim());
	}

	const controller = new AbortController();
	const timer = setTimeout(() => controller.abort(), TURNSTILE_TIMEOUT_MS);

	try {
		const res = await fetchFn(TURNSTILE_SITEVERIFY_URL, {
			method: 'POST',
			body,
			signal: controller.signal
		});
		if (!res.ok) {
			return { ok: false, error: `http-${res.status}` };
		}
		const payload = (await res.json()) as { success?: boolean; 'error-codes'?: string[] };
		if (payload?.success === true) {
			return { ok: true };
		}
		return { ok: false, error: payload?.['error-codes']?.[0] ?? 'verification-failed' };
	} catch (err) {
		const isAbort = err instanceof Error && err.name === 'AbortError';
		return { ok: false, error: isAbort ? 'timeout' : 'network-error' };
	} finally {
		clearTimeout(timer);
	}
}
