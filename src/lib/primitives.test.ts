import { describe, expect, it } from 'vitest';
import { aspectClassFor, headingIdFor, proseMeasureClass } from './primitives';

describe('primitives helpers', () => {
	it('computes headingIdFor from section id', () => {
		expect(headingIdFor('install')).toBe('install-heading');
		expect(headingIdFor('  controls  ')).toBe('controls-heading');
		expect(headingIdFor('')).toBeUndefined();
		expect(headingIdFor(undefined)).toBeUndefined();
	});

	it('defaults figure aspect to 16/9 and honors overrides', () => {
		expect(aspectClassFor()).toBe(aspectClassFor('16/9'));
		expect(aspectClassFor('auto')).not.toBe(aspectClassFor('16/9'));
	});

	it('defaults prose measure to narrow and widens on request', () => {
		expect(proseMeasureClass()).toBe(proseMeasureClass('narrow'));
		expect(proseMeasureClass('wide')).not.toBe(proseMeasureClass());
	});
});
