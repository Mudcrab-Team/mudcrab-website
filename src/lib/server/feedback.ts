import {
	CONTACT_MAX,
	FEEDBACK_KINDS,
	MESSAGE_MAX,
	MESSAGE_MIN,
	MOD_NAME_MAX,
	MOD_VERSION_MAX,
	type FeedbackKind
} from '#lib/feedback-limits.ts';

export {
	CONTACT_MAX,
	FEEDBACK_KINDS,
	MESSAGE_MAX,
	MESSAGE_MIN,
	MOD_NAME_MAX,
	MOD_VERSION_MAX,
	type FeedbackKind
};

export interface RawFeedbackInput {
	kind?: unknown;
	message?: unknown;
	contact?: unknown;
	modName?: unknown;
	modVersion?: unknown;
	website?: unknown;
}

export interface CleanFeedback {
	kind: FeedbackKind;
	message: string;
	contact: string | null;
	modName: string | null;
	modVersion: string | null;
}

export type FeedbackField = 'kind' | 'message' | 'contact' | 'modName' | 'modVersion';
export type FeedbackErrors = Partial<Record<FeedbackField, string>>;

export interface ValidationResult {
	ok: boolean;
	honeypot: boolean;
	errors: FeedbackErrors;
	clean: CleanFeedback;
}

/** Strip ASCII control characters, optionally preserving LF/TAB for multi-line messages. */
export function stripControlChars(value: string, preserveNewlines = false): string {
	const normalized = preserveNewlines ? value.replace(/\r\n?/g, '\n') : value;
	let out = '';
	for (let i = 0; i < normalized.length; i++) {
		const code = normalized.charCodeAt(i);
		const isControl = code < 0x20 || code === 0x7f;
		if (!isControl) {
			out += normalized[i];
		} else if (preserveNewlines && (code === 0x0a || code === 0x09)) {
			out += normalized[i];
		}
	}
	return out;
}

function asString(value: unknown): string {
	return typeof value === 'string' ? value : '';
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const DISCORD_HANDLE_RE = /^@?[a-z0-9_.]{2,32}$/;
const DISCORD_LEGACY_RE = /^[^\s#]{2,32}#\d{4}$/;

/** Check whether an optional contact string looks like an email address or Discord handle. */
export function isValidContact(value: string): boolean {
	if (!value) return true;
	return EMAIL_RE.test(value) || DISCORD_HANDLE_RE.test(value) || DISCORD_LEGACY_RE.test(value);
}

/** Validate and sanitize feedback form input. */
export function validateFeedback(input: RawFeedbackInput): ValidationResult {
	const rawKind = stripControlChars(asString(input.kind)).trim();
	const rawMessage = stripControlChars(asString(input.message), true).trim();
	const rawContact = stripControlChars(asString(input.contact)).trim();
	const rawModName = stripControlChars(asString(input.modName)).trim();
	const rawModVersion = stripControlChars(asString(input.modVersion)).trim();
	const rawWebsite = stripControlChars(asString(input.website)).trim();

	if (rawWebsite.length > 0) {
		return {
			ok: true,
			honeypot: true,
			errors: {},
			clean: {
				kind: 'bug',
				message: '',
				contact: null,
				modName: null,
				modVersion: null
			}
		};
	}

	const errors: FeedbackErrors = {};
	const isValidKind = (FEEDBACK_KINDS as readonly string[]).includes(rawKind);
	if (!isValidKind) {
		errors.kind = 'Choose a report type.';
	}
	const kind: FeedbackKind = isValidKind ? (rawKind as FeedbackKind) : 'bug';

	if (!rawMessage) {
		errors.message = 'Describe the bug, compatibility issue, or idea.';
	} else if (rawMessage.length < MESSAGE_MIN) {
		errors.message = `Write at least ${MESSAGE_MIN} characters so we have enough detail.`;
	} else if (rawMessage.length > MESSAGE_MAX) {
		errors.message = `Keep your message under ${MESSAGE_MAX} characters.`;
	}

	if (rawContact.length > CONTACT_MAX) {
		errors.contact = `Keep contact info under ${CONTACT_MAX} characters.`;
	} else if (rawContact && !isValidContact(rawContact)) {
		errors.contact = 'Enter an email address or Discord handle (for example, @name or name#1234).';
	}

	const isCompat = kind === 'compatibility';
	if (isCompat && rawModName.length > MOD_NAME_MAX) {
		errors.modName = `Keep the mod name under ${MOD_NAME_MAX} characters.`;
	}
	if (isCompat && rawModVersion.length > MOD_VERSION_MAX) {
		errors.modVersion = `Keep the mod version under ${MOD_VERSION_MAX} characters.`;
	}

	return {
		ok: Object.keys(errors).length === 0,
		honeypot: false,
		errors,
		clean: {
			kind,
			message: rawMessage,
			contact: rawContact || null,
			modName: isCompat && rawModName ? rawModName : null,
			modVersion: isCompat && rawModVersion ? rawModVersion : null
		}
	};
}

/** Compute a daily-salted SHA-256 hex digest of the client IP for rate limiting only. */
export async function hashIp(ip: string, salt?: string, now: Date = new Date()): Promise<string> {
	const utcDate = now.toISOString().slice(0, 10);
	const trimmedSalt = salt?.trim();
	const dailySalt = trimmedSalt ? `${trimmedSalt}:${utcDate}` : utcDate;
	const bytes = new TextEncoder().encode(`${ip}:${dailySalt}`);
	const digest = await crypto.subtle.digest('SHA-256', bytes);
	return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
}
