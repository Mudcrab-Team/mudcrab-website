import { describe, expect, it } from 'vitest';
import { plural } from './plural';

describe('plural', () => {
	it('uses the singular only for one', () => {
		expect(plural(1, 'result', 'results')).toBe('result');
		expect(plural(0, 'result', 'results')).toBe('results');
		expect(plural(2, 'result', 'results')).toBe('results');
	});
});
