import { animate, hover, inView, press, scroll, stagger } from 'motion';
import type { Action } from 'svelte/action';

export const EASE_EMPHASIZED: [number, number, number, number] = [0.22, 1, 0.36, 1];
export const EASE_DECEL: [number, number, number, number] = [0.05, 0.7, 0.1, 1];
export const EASE_EXIT: [number, number, number, number] = [0.3, 0, 1, 1];

export const DURATION = {
	quick: 0.15,
	standard: 0.38,
	slow: 0.55
} as const;

export function prefersReducedMotion(): boolean {
	return (
		typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
	);
}

export type RevealOptions = {
	y?: number;
	x?: number;
	scale?: number;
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
		delay = 0,
		duration = DURATION.slow,
		amount = 0.1,
		immediate = false
	} = options;

	node.style.opacity = '0';
	node.style.transform = `translate3d(${x}px, ${y}px, 0) scale(${scale})`;

	let controls: ReturnType<typeof animate> | undefined;
	let stopInView: VoidFunction | undefined;

	const run = () => {
		controls = animate(
			node,
			{ opacity: 1, x: 0, y: 0, scale: 1 },
			{
				duration,
				delay,
				ease: immediate ? EASE_DECEL : EASE_EMPHASIZED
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
		amount = 0.08,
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
				ease: EASE_EMPHASIZED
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
	node.style.transform = 'scaleX(0.45)';
	if (diamond) {
		diamond.style.transform = 'rotate(0deg) scale(0.4)';
	}

	let ruleControls: ReturnType<typeof animate> | undefined;
	let diamondControls: ReturnType<typeof animate> | undefined;
	let stopInView: VoidFunction | undefined;

	stopInView = inView(
		node,
		() => {
			ruleControls = animate(
				node,
				{ opacity: 1, scaleX: 1 },
				{ duration: 0.6, ease: EASE_EMPHASIZED }
			);
			if (diamond) {
				diamondControls = animate(
					diamond,
					{ rotate: 45, scale: 1 },
					{ duration: 0.5, delay: 0.12, ease: EASE_EMPHASIZED }
				);
			}
			stopInView?.();
		},
		{ amount: 0.5 }
	);

	return {
		destroy() {
			stopInView?.();
			ruleControls?.stop();
			diamondControls?.stop();
		}
	};
};

export const tactile: Action<HTMLElement, { hoverY?: number; pressScale?: number } | undefined> = (
	node,
	options = {}
) => {
	if (prefersReducedMotion()) return {};

	const { hoverY = -2, pressScale = 0.975 } = options;

	const stopHover =
		hoverY !== 0
			? hover(node, () => {
					animate(node, { y: hoverY }, { duration: DURATION.quick, ease: EASE_EMPHASIZED });
					return () => {
						animate(node, { y: 0 }, { duration: 0.22, ease: EASE_EMPHASIZED });
					};
				})
			: undefined;

	const stopPress = press(node, () => {
		animate(node, { scale: pressScale }, { duration: 0.1, ease: EASE_EMPHASIZED });
		return () => {
			animate(node, { scale: 1 }, { duration: 0.22, ease: EASE_EMPHASIZED });
		};
	});

	return {
		destroy() {
			stopHover?.();
			stopPress();
		}
	};
};

export const panelEnter: Action<HTMLElement, { y?: number; duration?: number } | undefined> = (
	node,
	options = {}
) => {
	if (prefersReducedMotion()) return {};

	const { y = 10, duration = 0.28 } = options;
	const controls = animate(
		node,
		{ opacity: [0, 1], y: [y, 0] },
		{ duration, ease: EASE_EMPHASIZED }
	);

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
	let { target, suffix = '', duration = 0.85 } = options;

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
			ease: EASE_EMPHASIZED,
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
		{ amount: 0.5 }
	);

	return {
		update(next) {
			target = next.target;
			suffix = next.suffix ?? '';
			duration = next.duration ?? 0.85;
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
			duration: 0.85,
			ease: EASE_EMPHASIZED,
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
		{ amount: 0.5 }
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

export const parallax: Action<HTMLElement, { offset?: number } | undefined> = (
	node,
	options = {}
) => {
	if (prefersReducedMotion()) return {};

	const { offset = 16 } = options;
	const stop = scroll(animate(node, { y: [-offset, offset] }, { ease: 'linear' }), {
		target: node,
		offset: ['start end', 'end start']
	});

	return {
		destroy() {
			stop();
		}
	};
};
