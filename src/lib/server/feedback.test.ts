import { describe, expect, it } from 'vitest';
import {
	CONTACT_MAX,
	MESSAGE_MAX,
	MESSAGE_MIN,
	MOD_NAME_MAX,
	MOD_VERSION_MAX,
	hashIp,
	isValidContact,
	stripControlChars,
	validateFeedback
} from './feedback';

describe('stripControlChars', () => {
	it('strips ASCII control characters for single-line values', () => {
		expect(stripControlChars('hello\x00\x07\x1b\n\tworld')).toBe('helloworld');
	});

	it('normalizes CRLF and preserves LF while stripping other control chars for multiline', () => {
		expect(stripControlChars('line1\r\nline2\x00\x08!', true)).toBe('line1\nline2!');
	});
});

describe('isValidContact', () => {
	it('accepts empty, email, and Discord handle formats', () => {
		expect(isValidContact('')).toBe(true);
		expect(isValidContact('player@example.com')).toBe(true);
		expect(isValidContact('@dragonborn')).toBe(true);
		expect(isValidContact('dragon.born_1')).toBe(true);
		expect(isValidContact('Dragonborn#1234')).toBe(true);
	});

	it('rejects malformed contact strings', () => {
		expect(isValidContact('not an email')).toBe(false);
		expect(isValidContact('@')).toBe(false);
		expect(isValidContact('a')).toBe(false);
		expect(isValidContact('user@localhost')).toBe(false);
	});
});

describe('validateFeedback', () => {
	it('accepts all valid kinds and trims fields', () => {
		for (const kind of ['bug', 'compatibility', 'idea'] as const) {
			const res = validateFeedback({
				kind,
				message: '  Game freezes when entering Bleak Falls Barrow.  '
			});
			expect(res.ok).toBe(true);
			expect(res.honeypot).toBe(false);
			expect(res.clean.kind).toBe(kind);
			expect(res.clean.message).toBe('Game freezes when entering Bleak Falls Barrow.');
		}
	});

	it('rejects unknown or missing kind', () => {
		const res = validateFeedback({ kind: 'feature', message: 'Valid message content here.' });
		expect(res.ok).toBe(false);
		expect(res.errors.kind).toBeDefined();
	});

	it('enforces message min and max boundaries', () => {
		expect(validateFeedback({ kind: 'bug', message: '' }).errors.message).toBeDefined();
		expect(validateFeedback({ kind: 'bug', message: '   spaces   ' }).errors.message).toBeDefined();
		expect(
			validateFeedback({ kind: 'bug', message: 'a'.repeat(MESSAGE_MIN - 1) }).errors.message
		).toBeDefined();
		expect(validateFeedback({ kind: 'bug', message: 'a'.repeat(MESSAGE_MIN) }).ok).toBe(true);
		expect(validateFeedback({ kind: 'bug', message: 'a'.repeat(MESSAGE_MAX) }).ok).toBe(true);
		expect(
			validateFeedback({ kind: 'bug', message: 'a'.repeat(MESSAGE_MAX + 1) }).errors.message
		).toBeDefined();
	});

	it('handles unicode text in message and strips control chars', () => {
		const res = validateFeedback({
			kind: 'idea',
			message: 'Dovahkiin 🐉 café —\x00 works great!'
		});
		expect(res.ok).toBe(true);
		expect(res.clean.message).toBe('Dovahkiin 🐉 café — works great!');
	});

	it('validates optional contact length and shape', () => {
		expect(
			validateFeedback({
				kind: 'bug',
				message: 'Valid bug report message.',
				contact: 'bad contact value'
			}).errors.contact
		).toBeDefined();

		expect(
			validateFeedback({
				kind: 'bug',
				message: 'Valid bug report message.',
				contact: `${'a'.repeat(CONTACT_MAX)}@x.co`
			}).errors.contact
		).toBeDefined();

		const ok = validateFeedback({
			kind: 'bug',
			message: 'Valid bug report message.',
			contact: '  @mudcrab_tester  '
		});
		expect(ok.ok).toBe(true);
		expect(ok.clean.contact).toBe('@mudcrab_tester');
	});

	it('keeps modName and modVersion only for compatibility reports and enforces lengths', () => {
		const bug = validateFeedback({
			kind: 'bug',
			message: 'Valid bug report message.',
			modName: 'SkyUI',
			modVersion: '5.2SE'
		});
		expect(bug.ok).toBe(true);
		expect(bug.clean.modName).toBeNull();
		expect(bug.clean.modVersion).toBeNull();

		const compat = validateFeedback({
			kind: 'compatibility',
			message: 'SkyUI menus render cleanly.',
			modName: 'SkyUI',
			modVersion: '5.2SE'
		});
		expect(compat.ok).toBe(true);
		expect(compat.clean.modName).toBe('SkyUI');
		expect(compat.clean.modVersion).toBe('5.2SE');

		const tooLong = validateFeedback({
			kind: 'compatibility',
			message: 'Valid compatibility report.',
			modName: 'm'.repeat(MOD_NAME_MAX + 1),
			modVersion: 'v'.repeat(MOD_VERSION_MAX + 1)
		});
		expect(tooLong.ok).toBe(false);
		expect(tooLong.errors.modName).toBeDefined();
		expect(tooLong.errors.modVersion).toBeDefined();
	});

	it('flags honeypot submissions without failing validation', () => {
		const res = validateFeedback({
			kind: 'bug',
			message: 'short',
			website: 'https://spam.example'
		});
		expect(res.ok).toBe(true);
		expect(res.honeypot).toBe(true);
	});
});

describe('hashIp', () => {
	it('is deterministic within a UTC day and never contains the raw IP', async () => {
		const day1a = new Date('2026-12-09T01:00:00Z');
		const day1b = new Date('2026-12-09T23:59:59Z');
		const h1 = await hashIp('203.0.113.42', 'pepper', day1a);
		const h2 = await hashIp('203.0.113.42', 'pepper', day1b);
		expect(h1).toBe(h2);
		expect(h1).toMatch(/^[0-9a-f]{64}$/);
		expect(h1).not.toContain('203.0.113.42');
	});

	it('differs across UTC days and salts', async () => {
		const day1 = new Date('2026-12-09T12:00:00Z');
		const day2 = new Date('2026-12-10T12:00:00Z');
		const h1 = await hashIp('203.0.113.42', 'pepper', day1);
		const h2 = await hashIp('203.0.113.42', 'pepper', day2);
		const h3 = await hashIp('203.0.113.42', 'other', day1);
		expect(h1).not.toBe(h2);
		expect(h1).not.toBe(h3);
	});
});
