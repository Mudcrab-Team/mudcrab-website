import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { prefersReducedMotion, rise } from './motion';

describe('motion helpers', () => {
	let reduced = false;

	beforeEach(() => {
		reduced = false;
		vi.stubGlobal('window', {
			innerHeight: 800,
			matchMedia: vi.fn(() => ({ matches: reduced }))
		});
	});

	afterEach(() => {
		vi.unstubAllGlobals();
	});

	it('prefersReducedMotion() reflects media query', () => {
		expect(prefersReducedMotion()).toBe(false);
		reduced = true;
		expect(prefersReducedMotion()).toBe(true);
	});

	it('rise() respects reduced motion and builds CSS transform/opacity', () => {
		const node = {} as HTMLElement;
		const normal = rise(node, { y: 12, duration: 200, delay: 50 });
		expect(normal.duration).toBe(200);
		expect(normal.delay).toBe(50);
		expect(normal.css?.(0.5, 0.5)).toContain('translateY(6px)');

		const noY = rise(node, { y: 0 });
		expect(noY.css?.(0.5, 0.5)).toBe('opacity: 0.5');

		reduced = true;
		const still = rise(node);
		expect(still.duration).toBe(220);
		expect(still.delay).toBe(0);
		expect(still.css?.(0.5, 0.5)).toBe('opacity: 0.5');
	});
});
