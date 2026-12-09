import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const stopSpy = vi.fn();
const inViewCallbacks: Array<() => void> = [];

vi.mock('motion', () => ({
	animate: vi.fn(() => ({ stop: stopSpy })),
	cubicBezier: vi.fn(() => (t: number) => t),
	hover: vi.fn((_node: unknown, cb: () => () => void) => {
		const leave = cb();
		leave?.();
		return stopSpy;
	}),
	inView: vi.fn((_node: unknown, cb: () => void) => {
		inViewCallbacks.push(cb);
		return stopSpy;
	}),
	press: vi.fn((_node: unknown, cb: () => () => void) => {
		const release = cb();
		release?.();
		return stopSpy;
	}),
	scroll: vi.fn(() => stopSpy),
	stagger: vi.fn((step: number) => step)
}));

import {
	ambient,
	diamondRule,
	disclosure,
	disclosureToggle,
	drawIn,
	DURATION,
	EASE,
	glide,
	holdHeight,
	inscribeReveal,
	pageTransition,
	panelEnter,
	parallax,
	prefersReducedMotion,
	reveal,
	rise,
	SPRING_TACTILE,
	staggerReveal,
	tactile,
	torchGlow
} from './motion';

function makeNode(top = 2000, height = 100) {
	const attrs = new Map<string, string>();
	const classes = new Set<string>();
	const listeners = new Map<string, Array<(e: unknown) => void>>();
	const styleProps = new Map<string, string>();
	const child = {
		offsetHeight: height,
		offsetWidth: 120,
		offsetLeft: 10,
		offsetTop: 5,
		style: { opacity: '', transform: '' }
	};
	const node = {
		dataset: {} as Record<string, string>,
		style: {
			opacity: '',
			transform: '',
			width: '',
			height: '',
			overflow: '',
			setProperty: (k: string, v: string) => styleProps.set(k, v),
			getPropertyValue: (k: string) => styleProps.get(k) ?? ''
		},
		classList: {
			add: (c: string) => classes.add(c),
			remove: (c: string) => classes.delete(c),
			has: (c: string) => classes.has(c)
		},
		children: [child],
		firstChild: child,
		lastElementChild: child,
		offsetHeight: height,
		getBoundingClientRect: () => ({ top, left: 10, right: 200, bottom: top + height }),
		insertBefore: vi.fn(),
		querySelector: vi.fn(() => child),
		querySelectorAll: vi.fn(() => [child, { ...child, style: { opacity: '', transform: '' } }]),
		setAttribute: vi.fn((k: string, v: string) => attrs.set(k, v)),
		toggleAttribute: vi.fn((k: string, force?: boolean) => {
			if (force) attrs.set(k, '');
			else attrs.delete(k);
		}),
		hasAttribute: (k: string) => attrs.has(k),
		addEventListener: vi.fn((ev: string, fn: (e: unknown) => void) => {
			listeners.set(ev, [...(listeners.get(ev) ?? []), fn]);
		}),
		removeEventListener: vi.fn(),
		emit: (ev: string, payload: unknown) => {
			for (const fn of listeners.get(ev) ?? []) fn(payload);
		},
		animate: vi.fn(() => ({ cancel: vi.fn(), onfinish: null as null | (() => void) })),
		remove: vi.fn()
	};
	return node as unknown as HTMLElement & {
		hasAttribute: (k: string) => boolean;
		emit: (ev: string, payload: unknown) => void;
	};
}

describe('motion helpers', () => {
	let reduced = false;

	beforeEach(() => {
		reduced = false;
		inViewCallbacks.length = 0;
		stopSpy.mockClear();

		vi.stubGlobal('window', {
			innerHeight: 800,
			matchMedia: vi.fn(() => ({ matches: reduced }))
		});
		vi.stubGlobal('document', {
			hidden: false,
			createElement: vi.fn(() => makeNode(0, 40)),
			addEventListener: vi.fn(),
			removeEventListener: vi.fn()
		});
		vi.stubGlobal(
			'requestAnimationFrame',
			vi.fn((cb: () => void) => {
				cb();
				return 1;
			})
		);
		vi.stubGlobal('cancelAnimationFrame', vi.fn());
		vi.stubGlobal(
			'MutationObserver',
			class {
				observe() {}
				disconnect() {}
			}
		);
		vi.stubGlobal(
			'ResizeObserver',
			class {
				observe() {}
				disconnect() {}
			}
		);
		vi.stubGlobal(
			'IntersectionObserver',
			class {
				private cb: (entries: Array<{ isIntersecting: boolean }>) => void;
				constructor(cb: (entries: Array<{ isIntersecting: boolean }>) => void) {
					this.cb = cb;
				}
				observe() {
					this.cb([{ isIntersecting: false }]);
				}
				disconnect() {}
			}
		);
	});

	afterEach(() => {
		vi.unstubAllGlobals();
	});

	it('exports timing constants and prefersReducedMotion()', () => {
		expect(EASE).toHaveLength(4);
		expect(DURATION.quick).toBeLessThan(DURATION.standard);
		expect(SPRING_TACTILE.type).toBe('spring');
		expect(prefersReducedMotion()).toBe(false);
		reduced = true;
		expect(prefersReducedMotion()).toBe(true);
	});

	it('rise() respects reduced motion and builds CSS transform/opacity', () => {
		const node = makeNode();
		const normal = rise(node, { y: 12, duration: 200, delay: 50 });
		expect(normal.duration).toBe(200);
		expect(normal.delay).toBe(50);
		expect(normal.css?.(0.5, 0.5)).toContain('translateY(6px)');

		const noY = rise(node, { y: 0 });
		expect(noY.css?.(0.5, 0.5)).toBe('opacity: 0.5');

		reduced = true;
		const still = rise(node);
		expect(still.duration).toBe(0);
		expect(still.delay).toBe(0);
	});

	it('reveal, inscribeReveal, staggerReveal, and diamondRule animate below-fold nodes and skip above-fold/reduced', () => {
		const below = makeNode(2000);
		const r1 = reveal(below, { y: 10 });
		expect(below.style.opacity).toBe('');
		expect(below.style.transform).toContain('translate3d');
		inViewCallbacks.forEach((cb) => cb());
		r1?.destroy?.();

		const above = makeNode(100);
		expect(reveal(above)).toEqual({});
		expect(inscribeReveal(makeNode(2000))).toBeDefined();

		const list = makeNode(2000);
		const sr = staggerReveal(list);
		inViewCallbacks.forEach((cb) => cb());
		sr?.destroy?.();
		expect(staggerReveal(makeNode(100))).toEqual({});

		const rule = makeNode(2000);
		const dr = diamondRule(rule);
		expect(rule.style.transform).toBe('scaleX(0.18)');
		inViewCallbacks.forEach((cb) => cb());
		dr?.destroy?.();
		expect(diamondRule(makeNode(100))).toEqual({});

		reduced = true;
		expect(reveal(below)).toEqual({});
		expect(staggerReveal(list)).toEqual({});
		expect(diamondRule(rule)).toEqual({});
	});

	it('glide, holdHeight, drawIn, tactile, torchGlow, panelEnter, pageTransition, disclosure, parallax, ambient work and clean up', () => {
		const node = makeNode(2000, 100);

		const g = glide(node);
		expect(node.dataset.glide).toBe('');
		g?.destroy?.();

		const h = holdHeight(node, 1);
		(node.lastElementChild as unknown as { offsetHeight: number }).offsetHeight = 200;
		h?.update?.(2);
		h?.destroy?.();

		const d = drawIn(node);
		expect(node.dataset.draw).toBe('pending');
		inViewCallbacks.forEach((cb) => cb());
		expect(node.dataset.draw).toBe('run');
		d?.destroy?.();

		const t = tactile(node, { hoverY: -2, pressScale: 0.95 });
		t?.destroy?.();
		const tNoHover = tactile(node, { hoverY: 0, hoverScale: 1 });
		tNoHover?.destroy?.();

		const tg = torchGlow(node, { tone: 'frost' });
		node.emit('pointermove', { pointerType: 'mouse', clientX: 50, clientY: 60 });
		expect(node.dataset.torchActive).toBe('true');
		node.emit('pointermove', { pointerType: 'touch', clientX: 50, clientY: 60 });
		node.emit('pointerleave', {});
		expect(node.dataset.torchActive).toBeUndefined();
		tg?.destroy?.();

		panelEnter(node)?.destroy?.();
		pageTransition(node)?.destroy?.();
		disclosure(node)?.destroy?.();
		expect(disclosure(node, { duration: 0 })).toEqual({});
		parallax(node)?.destroy?.();
		expect(disclosureToggle(node as unknown as HTMLDetailsElement)).toEqual({});

		const amb = ambient(node);
		expect(node.hasAttribute('data-still')).toBe(true);
		amb?.destroy?.();

		reduced = true;
		expect(glide(node)).toEqual({});
		expect(drawIn(node)).toEqual({});
		expect(tactile(node)).toEqual({});
		expect(torchGlow(node)).toEqual({});
		expect(panelEnter(node)).toEqual({});
		expect(pageTransition(node)).toEqual({});
		expect(disclosure(node)).toEqual({});
		expect(parallax(node)).toEqual({});
	});
});
