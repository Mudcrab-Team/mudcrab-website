import { describe, expect, it } from 'vitest';
import { headingIdFor } from './primitives';

describe('primitives helpers', () => {
	it('computes headingIdFor from section id', () => {
		expect(headingIdFor('install')).toBe('install-heading');
		expect(headingIdFor('  controls  ')).toBe('controls-heading');
		expect(headingIdFor('')).toBeUndefined();
		expect(headingIdFor(undefined)).toBeUndefined();
	});
});
