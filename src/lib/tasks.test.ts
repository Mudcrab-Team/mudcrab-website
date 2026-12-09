import { describe, expect, it } from 'vitest';
import { plainTasks } from './tasks';

describe('plainTasks', () => {
	it('contains non-empty plain-language descriptions keyed by positive issue numbers', () => {
		const entries = Object.entries(plainTasks);
		expect(entries.length).toBeGreaterThan(10);
		for (const [id, text] of entries) {
			expect(Number(id)).toBeGreaterThan(0);
			expect(text.trim().length).toBeGreaterThan(0);
			expect(text).toBe(text.trim());
		}
	});

	it('maps known tracked issues', () => {
		expect(plainTasks[76]).toContain('launcher');
		expect(plainTasks[901]).toBe('Draw trees in the distance');
	});
});
