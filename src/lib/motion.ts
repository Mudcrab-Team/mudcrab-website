import { animate, cubicBezier, hover, inView, press, scroll, stagger } from 'motion';
import type { Action } from 'svelte/action';
import type { TransitionConfig } from 'svelte/transition';

/** The one easing curve of the site; matches --ease-standard in theme.css. */
export const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];
const easeFn = cubicBezier(...EASE);

export const DURATION = {
	quick: 0.16,
	standard: 0.42
} as const;

export const SPRING_TACTILE = {
	type: 'spring' as const,
	stiffness: 420,
	damping: 30,
	mass: 0.8
};

export function prefersReducedMotion(): boolean {
	return (
		typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
	);
}

/** Svelte enter/exit transition: fade with a short vertical travel. Instant under reduced motion. */
export function rise(
	_node: Element,
	{ y = 10, duration = 220, delay = 0 }: { y?: number; duration?: number; delay?: number } = {}
): TransitionConfig {
	const still = prefersReducedMotion();
	return {
		duration: still ? 0 : duration,
		delay: still ? 0 : delay,
		easing: easeFn,
		css: (t, u) => (y ? `opacity: ${t}; transform: translateY(${u * y}px)` : `opacity: ${t}`)
	};
}

/** Slides one highlight under whichever tab in the list has aria-selected="true". */
export const glide: Action<HTMLElement> = (list) => {
	if (prefersReducedMotion()) return {};
	const mark = document.createElement('span');
	mark.className = 'glide';
	mark.setAttribute('aria-hidden', 'true');
	list.insertBefore(mark, list.firstChild);
	list.dataset.glide = '';
	const place = () => {
		const tab = list.querySelector<HTMLElement>('[aria-selected="true"]');
		mark.style.opacity = tab ? '1' : '0';
		if (!tab) return;
		mark.style.width = `${tab.offsetWidth}px`;
		mark.style.height = `${tab.offsetHeight}px`;
		mark.style.transform = `translate(${tab.offsetLeft}px, ${tab.offsetTop}px)`;
	};
	place();
	const frame = prefersReducedMotion()
		? 0
		: requestAnimationFrame(() => mark.classList.add('ready'));
	const changes = new MutationObserver(place);
	changes.observe(list, { subtree: true, attributes: true, attributeFilter: ['aria-selected'] });
	const sizes = new ResizeObserver(place);
	sizes.observe(list);
	for (const child of list.children) sizes.observe(child);
	return {
		destroy() {
			cancelAnimationFrame(frame);
			changes.disconnect();
			sizes.disconnect();
			mark.remove();
		}
	};
};

/**
 * Eases a swapping panel from its old height to the incoming child's height, so tabs and filters
 * never snap the page. Pass whatever changes with the swap; children should be self-start.
 */
export const holdHeight: Action<HTMLElement, unknown> = (node) => {
	let last = node.offsetHeight;
	let running: Animation | undefined;
	const sizes = new ResizeObserver(() => {
		if (!running) last = node.offsetHeight;
	});
	sizes.observe(node);
	return {
		update() {
			const next = node.lastElementChild as HTMLElement | null;
			if (!next || prefersReducedMotion()) return;
			const from = running ? node.offsetHeight : last;
			running?.cancel();
			running = undefined;
			const to = next.offsetHeight;
			if (Math.abs(to - from) < 2) return;
			node.style.overflow = 'clip';
			const mine = node.animate(
				{ height: [`${from}px`, `${to}px`] },
				{ duration: 240, easing: `cubic-bezier(${EASE.join(',')})` }
			);
			running = mine;
			mine.onfinish = () => {
				running = undefined;
				node.style.overflow = '';
				last = node.offsetHeight;
			};
		},
		destroy() {
			sizes.disconnect();
			running?.cancel();
		}
	};
};

/** Marks a diagram so CSS can draw it in the first time it scrolls into view. */
export const drawIn: Action<HTMLElement> = (node) => {
	if (prefersReducedMotion()) return {};
	node.dataset.draw = 'pending';
	const stop = inView(
		node,
		() => {
			node.dataset.draw = 'run';
			stop();
		},
		{ amount: 0.2 }
	);
	return { destroy: () => stop() };
};

export type RevealOptions = {
	y?: number;
	x?: number;
	scale?: number;
	blur?: number;
	delay?: number;
	duration?: number;
	amount?: number | 'some' | 'all';
	immediate?: boolean;
};

export const reveal: Action<HTMLElement, RevealOptions | undefined> = (node, options = {}) => {
	if (prefersReducedMotion()) return {};

	const {
		y = 14,
		x = 0,
		scale = 1,
		delay = 0,
		duration = DURATION.standard,
		amount = 'some',
		immediate = false
	} = options;

	const rect = node.getBoundingClientRect();
	if (immediate || rect.top < window.innerHeight * 0.95) {
		return {};
	}

	node.style.transform = `translate3d(${x}px, ${y}px, 0) scale(${scale})`;

	let controls: ReturnType<typeof animate> | undefined;
	let stopInView: VoidFunction | undefined;

	const run = () => {
		controls = animate(
			node,
			{ x: 0, y: 0, scale: 1 },
			{
				duration,
				delay,
				ease: EASE
			}
		);
	};

	stopInView = inView(
		node,
		() => {
			run();
			stopInView?.();
		},
		{ amount }
	);

	return {
		destroy() {
			stopInView?.();
			controls?.stop();
		}
	};
};

export type InscribeRevealOptions = {
	immediate?: boolean;
	delay?: number;
	duration?: number;
	y?: number;
	blur?: number;
};

/**
 * Skyrim-inspired "Location Discovered" heading reveal:
 * subtle carved rise and gentle scale settle using transform/opacity only.
 */
export const inscribeReveal: Action<HTMLElement, InscribeRevealOptions | undefined> = (
	node,
	options = {}
) => {
	const { immediate = false, delay = 0, duration = DURATION.standard, y = 14 } = options;

	return reveal(node, {
		y,
		scale: 0.99,
		blur: 0,
		delay,
		duration,
		amount: 'some',
		immediate
	});
};

export type StaggerRevealOptions = {
	selector?: string;
	y?: number;
	x?: number;
	scale?: number;
	step?: number;
	maxTotal?: number;
	delay?: number;
	duration?: number;
	amount?: number | 'some' | 'all';
	immediate?: boolean;
};

export const staggerReveal: Action<HTMLElement, StaggerRevealOptions | undefined> = (
	node,
	options = {}
) => {
	if (prefersReducedMotion()) return {};

	const {
		selector = ':scope > *',
		y = 18,
		x = 0,
		scale = 0.985,
		step = 0.06,
		maxTotal = 0.42,
		delay = 0,
		duration = DURATION.standard,
		amount = 'some',
		immediate = false
	} = options;

	const items = Array.from(node.querySelectorAll<HTMLElement>(selector));
	if (items.length === 0) return {};

	const rect = node.getBoundingClientRect();
	if (immediate || rect.top < window.innerHeight * 0.95) {
		return {};
	}

	const effectiveStep = items.length > 1 ? Math.min(step, maxTotal / (items.length - 1)) : 0;

	for (const item of items) {
		item.style.transform = `translate3d(${x}px, ${y}px, 0) scale(${scale})`;
	}

	let controls: ReturnType<typeof animate> | undefined;
	let stopInView: VoidFunction | undefined;

	const run = () => {
		controls = animate(
			items,
			{ x: 0, y: 0, scale: 1 },
			{
				duration,
				delay: stagger(effectiveStep, { startDelay: delay }),
				ease: EASE
			}
		);
	};

	stopInView = inView(
		node,
		() => {
			run();
			stopInView?.();
		},
		{ amount }
	);

	return {
		destroy() {
			stopInView?.();
			controls?.stop();
		}
	};
};

export const diamondRule: Action<HTMLElement> = (node) => {
	if (prefersReducedMotion()) return {};

	const rect = node.getBoundingClientRect();
	if (rect.top < window.innerHeight * 0.95) {
		return {};
	}

	node.style.transform = 'scaleX(0.18)';

	let controls: ReturnType<typeof animate> | undefined;

	const stopInView = inView(
		node,
		() => {
			controls = animate(node, { scaleX: 1 }, { duration: 0.45, ease: EASE });
			stopInView();
		},
		{ amount: 'some' }
	);

	return {
		destroy() {
			stopInView();
			controls?.stop();
		}
	};
};

export type TactileOptions = {
	hoverY?: number;
	hoverScale?: number;
	pressScale?: number;
};

export const tactile: Action<HTMLElement, TactileOptions | undefined> = (node, options = {}) => {
	if (prefersReducedMotion()) return {};

	const { hoverY = -2, hoverScale = 1, pressScale = 0.975 } = options;

	const stopHover =
		hoverY !== 0 || hoverScale !== 1
			? hover(node, () => {
					animate(node, { y: hoverY, scale: hoverScale }, SPRING_TACTILE);
					return () => {
						animate(node, { y: 0, scale: 1 }, SPRING_TACTILE);
					};
				})
			: undefined;

	const stopPress = press(node, () => {
		animate(node, { scale: pressScale }, { duration: 0.09, ease: EASE });
		return () => {
			animate(node, { scale: 1 }, SPRING_TACTILE);
		};
	});

	return {
		destroy() {
			stopHover?.();
			stopPress();
		}
	};
};

export type TorchGlowOptions = {
	tone?: 'ember' | 'frost';
};

/**
 * Pointer-tracking warm ember or mountain frost radial glow on cards & panels.
 */
export const torchGlow: Action<HTMLElement, TorchGlowOptions | undefined> = (
	node,
	options = {}
) => {
	if (prefersReducedMotion()) return {};

	const { tone = 'ember' } = options;
	node.classList.add('torch-surface');
	node.dataset.torchTone = tone;

	const onMove = (e: PointerEvent) => {
		if (e.pointerType !== 'mouse') return;
		const rect = node.getBoundingClientRect();
		node.style.setProperty('--torch-x', `${e.clientX - rect.left}px`);
		node.style.setProperty('--torch-y', `${e.clientY - rect.top}px`);
		node.dataset.torchActive = 'true';
	};

	const onLeave = () => {
		delete node.dataset.torchActive;
	};

	node.addEventListener('pointermove', onMove, { passive: true });
	node.addEventListener('pointerleave', onLeave, { passive: true });

	return {
		destroy() {
			node.removeEventListener('pointermove', onMove);
			node.removeEventListener('pointerleave', onLeave);
			delete node.dataset.torchActive;
			delete node.dataset.torchTone;
			node.classList.remove('torch-surface');
		}
	};
};

export const panelEnter: Action<
	HTMLElement,
	{ x?: number; y?: number; scale?: number; duration?: number } | undefined
> = (node, options = {}) => {
	if (prefersReducedMotion()) return {};

	const { x = 0, y = 10, scale = 0.992, duration = 0.3 } = options;
	const controls = animate(
		node,
		{ opacity: [0, 1], x: [x, 0], y: [y, 0], scale: [scale, 1] },
		{ duration, ease: EASE }
	);

	return {
		destroy() {
			controls.stop();
		}
	};
};

/** Fallback entrance for browsers without view transitions, which handle both exit and entry. */
export const pageTransition: Action<HTMLElement> = (node) => {
	if (prefersReducedMotion() || 'startViewTransition' in document) return {};

	const controls = animate(
		node,
		{ opacity: [0, 1], y: [14, 0], scale: [0.994, 1] },
		{ duration: DURATION.standard, ease: EASE }
	);

	return {
		destroy() {
			controls.stop();
		}
	};
};

export const disclosure: Action<HTMLElement, { y?: number; duration?: number } | undefined> = (
	node,
	options = {}
) => {
	if (prefersReducedMotion() || options?.duration === 0) return {};

	const { y = -6, duration = 0.26 } = options;
	const controls = animate(node, { opacity: [0, 1], y: [y, 0] }, { duration, ease: EASE });

	return {
		destroy() {
			controls.stop();
		}
	};
};

export const parallax: Action<HTMLElement, { offset?: number; scale?: number } | undefined> = (
	node,
	options = {}
) => {
	if (prefersReducedMotion()) return {};

	const { offset = 16, scale = 1 } = options;
	const stop = scroll(
		animate(node, { y: [-offset, offset], scale: [scale, scale] }, { ease: 'linear' }),
		{
			target: node,
			offset: ['start end', 'end start']
		}
	);

	return {
		destroy() {
			stop();
		}
	};
};

/** No-op: native <details> height easing is handled in CSS via ::details-content. */
export const disclosureToggle: Action<HTMLDetailsElement> = () => ({});

/** Pauses a node's endless decorative animations while it is off screen or tab is hidden. */
export const ambient: Action<HTMLElement> = (node) => {
	let visible = false;
	const sync = () => node.toggleAttribute('data-still', !visible || document.hidden);
	const watch = new IntersectionObserver(([entry]) => {
		visible = entry.isIntersecting;
		sync();
	});
	watch.observe(node);
	document.addEventListener('visibilitychange', sync);
	sync();
	return {
		destroy() {
			watch.disconnect();
			document.removeEventListener('visibilitychange', sync);
		}
	};
};
