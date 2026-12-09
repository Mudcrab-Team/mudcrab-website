import { describe, expect, it } from 'vitest';
import { aspectClassFor, headingIdFor, proseMeasureClass } from './primitives';

describe('primitives helpers', () => {
	it('computes headingIdFor from section id', () => {
		expect(headingIdFor('install')).toBe('install-heading');
		expect(headingIdFor('  controls  ')).toBe('controls-heading');
		expect(headingIdFor('')).toBeUndefined();
		expect(headingIdFor(undefined)).toBeUndefined();
	});

	it('maps Figure aspect presets to aspect classes', () => {
		expect(aspectClassFor('21/9')).toContain('aspect-[21/9]');
		expect(aspectClassFor('16/9')).toBe('aspect-video');
		expect(aspectClassFor('4/3')).toBe('aspect-[4/3]');
		expect(aspectClassFor('auto')).toBe('h-auto');
	});

	it('maps Prose measure presets to ch widths', () => {
		expect(proseMeasureClass('narrow')).toBe('max-w-[65ch]');
		expect(proseMeasureClass('wide')).toBe('max-w-[76ch]');
	});
});
