import { describe, expect, it } from 'vitest';
import { headlines, journal, weekOf } from './journal';

describe('weekOf', () => {
	it('returns the Monday of the week for UTC dates', () => {
		expect(weekOf('2026-11-30T12:00:00Z')).toBe('2026-11-30'); // Monday
		expect(weekOf('2026-12-03T18:30:00Z')).toBe('2026-11-30'); // Thursday
		expect(weekOf('2026-12-06T23:59:59Z')).toBe('2026-11-30'); // Sunday
		expect(weekOf('2026-11-29T00:00:00Z')).toBe('2026-11-23'); // Previous Sunday
	});

	it('handles year boundaries correctly', () => {
		expect(weekOf('2027-01-01T00:00:00Z')).toBe('2026-12-28');
	});
});

describe('journal and headlines', () => {
	it('has valid ISO Monday keys and non-empty PR lists', () => {
		for (const [week, areas] of Object.entries(journal)) {
			expect(week).toMatch(/^\d{4}-\d{2}-\d{2}$/);
			expect(weekOf(`${week}T00:00:00Z`)).toBe(week);
			for (const notes of Object.values(areas)) {
				for (const note of notes) {
					expect(note.text.length).toBeGreaterThan(0);
					expect(note.prs.length).toBeGreaterThan(0);
				}
			}
		}
	});

	it('links every headline to a week in journal', () => {
		for (const [week, headline] of Object.entries(headlines)) {
			expect(journal[week]).toBeDefined();
			expect(headline.text.length).toBeGreaterThan(0);
			expect(headline.pr).toBeGreaterThan(0);
		}
	});
});
