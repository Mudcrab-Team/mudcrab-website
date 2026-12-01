import { animate, hover, inView, press, scroll, stagger } from 'motion';
import type { Action } from 'svelte/action';

export const EASE_CARVED: [number, number, number, number] = [0.16, 1, 0.3, 1];
export const EASE_EMPHASIZED: [number, number, number, number] = [0.22, 1, 0.36, 1];
export const EASE_DECEL: [number, number, number, number] = [0.05, 0.7, 0.1, 1];
export const EASE_EXIT: [number, number, number, number] = [0.3, 0, 1, 1];

export const DURATION = {
	quick: 0.16,
	standard: 0.42,
	slow: 0.62,
	ceremonial: 0.85
} as const;

export const SPRING_TACTILE = {
	type: 'spring' as const,
	stiffness: 420,
	damping: 30,
	mass: 0.8
};

export const SPRING_GLIDE = {
	type: 'spring' as const,
	stiffness: 340,
	damping: 32,
	mass: 0.9
};

export function prefersReducedMotion(): boolean {
	return (
		typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
	);
}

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
		y = 18,
		x = 0,
		scale = 1,
		blur = 0,
		delay = 0,
		duration = DURATION.slow,
		amount = node.offsetHeight > 450 ? 'some' : 0.08,
		immediate = false
	} = options;

	node.style.opacity = '0';
	node.style.transform = `translate3d(${x}px, ${y}px, 0) scale(${scale})`;
	if (blur > 0) {
		node.style.filter = `blur(${blur}px)`;
	}

	let controls: ReturnType<typeof animate> | undefined;
	let stopInView: VoidFunction | undefined;

	const run = () => {
		const target: Record<string, string | number> = { opacity: 1, x: 0, y: 0, scale: 1 };
		if (blur > 0) target.filter = 'blur(0px)';

		controls = animate(node, target, {
			duration,
			delay,
			ease: immediate ? EASE_DECEL : EASE_CARVED
		});
	};

	if (immediate) {
		run();
	} else {
		stopInView = inView(
			node,
			() => {
				run();
				stopInView?.();
			},
			{ amount }
		);
	}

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
 * subtle carved rise, soft mist-clear, and gentle scale settle.
 */
export const inscribeReveal: Action<HTMLElement, InscribeRevealOptions | undefined> = (
	node,
	options = {}
) => {
	const { immediate = false, delay = 0, duration = DURATION.slow, y = 16, blur = 4 } = options;

	return reveal(node, {
		y,
		scale: 0.985,
		blur,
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

	const effectiveStep = items.length > 1 ? Math.min(step, maxTotal / (items.length - 1)) : 0;

	for (const item of items) {
		item.style.opacity = '0';
		item.style.transform = `translate3d(${x}px, ${y}px, 0) scale(${scale})`;
	}

	let controls: ReturnType<typeof animate> | undefined;
	let stopInView: VoidFunction | undefined;

	const run = () => {
		controls = animate(
			items,
			{ opacity: 1, x: 0, y: 0, scale: 1 },
			{
				duration,
				delay: stagger(effectiveStep, { startDelay: delay }),
				ease: EASE_CARVED
			}
		);
	};

	if (immediate) {
		run();
	} else {
		stopInView = inView(
			node,
			() => {
				run();
				stopInView?.();
			},
			{ amount }
		);
	}

	return {
		destroy() {
			stopInView?.();
			controls?.stop();
		}
	};
};

export const diamondRule: Action<HTMLElement> = (node) => {
	if (prefersReducedMotion()) return {};

	const diamond = node.querySelector<HTMLElement>('span');
	node.style.opacity = '0';
	node.style.transform = 'scaleX(0.18)';
	if (diamond) {
		diamond.style.transform = 'rotate(-45deg) scale(0.3)';
	}

	let ruleControls: ReturnType<typeof animate> | undefined;
	let diamondControls: ReturnType<typeof animate> | undefined;
	let glowControls: ReturnType<typeof animate> | undefined;
	let stopInView: VoidFunction | undefined;

	stopInView = inView(
		node,
		() => {
			ruleControls = animate(
				node,
				{ opacity: 1, scaleX: 1 },
				{ duration: 0.72, ease: EASE_CARVED }
			);
			if (diamond) {
				diamondControls = animate(
					diamond,
					{ rotate: 45, scale: 1 },
					{ duration: 0.56, delay: 0.14, ease: EASE_CARVED }
				);
				glowControls = animate(
					diamond,
					{
						boxShadow: [
							'0 0 0px rgb(211 140 38 / 0)',
							'0 0 14px rgb(211 140 38 / 0.75)',
							'0 0 6px rgb(211 140 38 / 0.25)'
						]
					},
					{ duration: 0.8, delay: 0.2, ease: EASE_CARVED }
				);
			}
			stopInView?.();
		},
		{ amount: 'some' }
	);

	return {
		destroy() {
			stopInView?.();
			ruleControls?.stop();
			diamondControls?.stop();
			glowControls?.stop();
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
		animate(node, { scale: pressScale }, { duration: 0.09, ease: EASE_CARVED });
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
		{ duration, ease: EASE_CARVED }
	);

	return {
		destroy() {
			controls.stop();
		}
	};
};

export const pageTransition: Action<HTMLElement> = (node) => {
	if (prefersReducedMotion()) return {};

	const controls = animate(
		node,
		{ opacity: [0, 1], y: [14, 0], scale: [0.994, 1] },
		{ duration: DURATION.standard, ease: EASE_CARVED }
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
	if (prefersReducedMotion()) return {};

	const { y = -6, duration = 0.26 } = options;
	const controls = animate(node, { opacity: [0, 1], y: [y, 0] }, { duration, ease: EASE_CARVED });

	return {
		destroy() {
			controls.stop();
		}
	};
};

export const countUp: Action<
	HTMLElement,
	{ target: number; suffix?: string; duration?: number }
> = (node, options) => {
	let { target, suffix = '', duration = 0.95 } = options;

	if (prefersReducedMotion()) {
		node.textContent = `${target}${suffix}`;
		return {};
	}

	let controls: ReturnType<typeof animate> | undefined;
	let hasRun = false;

	const run = (to: number) => {
		controls?.stop();
		controls = animate(0, to, {
			duration,
			ease: EASE_CARVED,
			onUpdate: (v) => {
				node.textContent = `${Math.round(v)}${suffix}`;
			}
		});
	};

	const stopInView = inView(
		node,
		() => {
			hasRun = true;
			run(target);
			stopInView();
		},
		{ amount: 'some' }
	);

	return {
		update(next) {
			target = next.target;
			suffix = next.suffix ?? '';
			duration = next.duration ?? 0.95;
			if (hasRun) {
				run(target);
			}
		},
		destroy() {
			stopInView();
			controls?.stop();
		}
	};
};

export const progressFill: Action<HTMLProgressElement, number> = (node, target) => {
	if (prefersReducedMotion()) return {};

	node.value = 0;
	let controls: ReturnType<typeof animate> | undefined;
	let hasRun = false;

	const run = (to: number) => {
		controls?.stop();
		controls = animate(0, to, {
			duration: 0.95,
			ease: EASE_CARVED,
			onUpdate: (v) => {
				node.value = v;
			}
		});
	};

	const stopInView = inView(
		node,
		() => {
			hasRun = true;
			run(target);
			stopInView();
		},
		{ amount: 'some' }
	);

	return {
		update(next) {
			target = next;
			if (hasRun) {
				run(target);
			}
		},
		destroy() {
			stopInView();
			controls?.stop();
		}
	};
};

export const scrollProgress: Action<HTMLElement> = (node) => {
	if (prefersReducedMotion()) return {};

	const stop = scroll(animate(node, { scaleX: [0, 1] }, { ease: 'linear' }));
	return {
		destroy() {
			stop();
		}
	};
};

/**
 * Nordic Compass Progress Bar:
 * Expects `[data-compass-bar]` and `[data-compass-tip]` inside `node`.
 */
export const compassScroll: Action<HTMLElement> = (node) => {
	if (prefersReducedMotion()) return {};

	const bar = node.querySelector<HTMLElement>('[data-compass-bar]');
	const tip = node.querySelector<HTMLElement>('[data-compass-tip]');
	if (!bar) return {};

	const stop = scroll((progress: number) => {
		bar.style.transform = `scaleX(${progress})`;
		if (tip) {
			const x = progress * window.innerWidth;
			tip.style.transform = `translate3d(${x}px, -50%, 0) rotate(45deg)`;
			tip.style.opacity = progress > 0.005 ? '1' : '0';
		}
	});

	return {
		destroy() {
			stop();
		}
	};
};

/**
 * Glides a highlight bar or pill to match `target` along `x` or `y`.
 */
export function animateIndicator(
	indicator: HTMLElement | undefined,
	target: HTMLElement | null | undefined,
	axis: 'x' | 'y' = 'x'
) {
	if (!indicator || !target) return;

	if (prefersReducedMotion()) {
		if (axis === 'x') {
			indicator.style.transform = `translateX(${target.offsetLeft}px)`;
			indicator.style.width = `${target.offsetWidth}px`;
		} else {
			indicator.style.transform = `translateY(${target.offsetTop}px)`;
			indicator.style.height = `${target.offsetHeight}px`;
		}
		indicator.style.opacity = '1';
		return;
	}

	if (axis === 'x') {
		animate(
			indicator,
			{
				x: target.offsetLeft,
				width: target.offsetWidth,
				opacity: 1
			},
			SPRING_GLIDE
		);
	} else {
		animate(
			indicator,
			{
				y: target.offsetTop,
				height: target.offsetHeight,
				opacity: 1
			},
			SPRING_GLIDE
		);
	}
}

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
