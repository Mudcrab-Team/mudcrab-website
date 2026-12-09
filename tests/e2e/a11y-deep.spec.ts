import { AxeBuilder } from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const MAIN_ROUTES = ['/', '/play', '/modding', '/releases', '/roadmap'] as const;
const ALL_ROUTES = [
	...MAIN_ROUTES,
	'/feedback',
	'/offline',
	'/this-page-does-not-exist-404'
] as const;
const THEMES = ['mudcrab', 'mudcrab-light'] as const;
const AXE_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'];

async function gotoReady(page: Page, route: string) {
	const res = await page.goto(route, { waitUntil: 'load' });
	const expectedStatus = route.includes('404') ? 404 : 200;
	expect(res?.status(), `Unexpected HTTP status on ${route}`).toBe(expectedStatus);
	await page.locator('h1').waitFor();
}

async function openSearchDialog(page: Page) {
	await gotoReady(page, '/');
	await page.getByRole('button', { name: 'Search' }).click();
	const dialog = page.getByRole('dialog');
	await expect(dialog).toBeVisible();
	return dialog;
}

async function setTheme(page: Page, theme: (typeof THEMES)[number]) {
	const current = await page.evaluate(() => document.documentElement.getAttribute('data-theme'));
	if (current !== theme) {
		const btn = page
			.locator('button[aria-label*="Switch to"][aria-label*="theme"]:visible')
			.first();
		await btn.click();
	}
	await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
}

// ---------------------------------------------------------------------------
// (a) KEYBOARD: skip link, tab traversal, focus order, focus indicator, roving
// ---------------------------------------------------------------------------
test.describe('(a) keyboard navigation and focus', () => {
	for (const route of ALL_ROUTES) {
		test(`keyboard: skip link, focus order, no trap, visible focus on ${route}`, async ({
			page
		}) => {
			await gotoReady(page, route);

			// First Tab stop must be the skip link
			await page.keyboard.press('Tab');
			const firstActive = await page.evaluate(() => {
				const el = document.activeElement as HTMLElement | null;
				return {
					tag: el?.tagName.toLowerCase() ?? '',
					href: el?.getAttribute('href') ?? '',
					text: el?.textContent?.trim() ?? ''
				};
			});
			expect(firstActive.tag).toBe('a');
			expect(firstActive.href).toBe('#main');
			expect(firstActive.text.toLowerCase()).toContain('skip');

			// Activating skip link moves focus to or inside #main
			await page.keyboard.press('Enter');
			const afterSkip = await page.evaluate(() => {
				const el = document.activeElement;
				const main = document.getElementById('main');
				return Boolean(el && main && (el === main || main.contains(el)));
			});
			expect(afterSkip, `Skip link should focus #main on ${route}`).toBe(true);

			// Reload to tab cleanly from top through interactive elements
			await gotoReady(page, route);

			const focusStops: {
				id: string;
				x: number;
				y: number;
				sticky: boolean;
				inFooter: boolean;
				hasFocusRing: boolean;
				contrastOk: boolean;
			}[] = [];

			const maxTabs = 45;
			let wrapped = false;
			for (let i = 0; i < maxTabs; i++) {
				await page.keyboard.press('Tab');
				const info = await page.evaluate(() => {
					const el = document.activeElement as HTMLElement | null;
					if (!el || el === document.body || el === document.documentElement) {
						return { done: true } as const;
					}
					const rect = el.getBoundingClientRect();
					const cs = getComputedStyle(el);

					let sticky = false;
					let cur: HTMLElement | null = el;
					while (cur && cur !== document.body) {
						const pos = getComputedStyle(cur).position;
						if (pos === 'sticky' || pos === 'fixed') {
							sticky = true;
							break;
						}
						cur = cur.parentElement;
					}

					const outlineWidth = parseFloat(cs.outlineWidth) || 0;
					const hasOutline = cs.outlineStyle !== 'none' && outlineWidth >= 2;
					const hasShadow = cs.boxShadow !== 'none' && cs.boxShadow.trim() !== '';

					// Contrast check for outlineColor against nearest opaque ancestor bg
					const parseRgb = (c: string) => {
						const m = c.match(/rgba?\(([^)]+)\)/);
						if (!m) return null;
						const parts = m[1].split(/[ ,/]+/).map(Number);
						return { r: parts[0], g: parts[1], b: parts[2], a: parts[3] ?? 1 };
					};
					const lum = (c: { r: number; g: number; b: number }) => {
						const f = (x: number) => {
							const v = x / 255;
							return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
						};
						return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b);
					};
					let bgNode: HTMLElement | null = el.parentElement;
					let bg = { r: 8, g: 12, b: 18, a: 1 };
					while (bgNode) {
						const parsed = parseRgb(getComputedStyle(bgNode).backgroundColor);
						if (parsed && parsed.a > 0.85) {
							bg = parsed;
							break;
						}
						bgNode = bgNode.parentElement;
					}
					let contrastOk = true;
					if (hasOutline) {
						const fg = parseRgb(cs.outlineColor);
						if (fg && fg.a > 0.5) {
							const l1 = lum(fg);
							const l2 = lum(bg);
							const ratio = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
							contrastOk = ratio >= 3;
						}
					}

					const key = `${el.tagName}:${el.id}:${el.getAttribute('href') ?? ''}:${el.textContent?.trim().slice(0, 24) ?? ''}`;
					return {
						done: false,
						key,
						x: Math.round(rect.left + window.scrollX),
						y: Math.round(rect.top + window.scrollY),
						sticky,
						inFooter: Boolean(el.closest('footer')),
						hasFocusRing: hasOutline || hasShadow,
						contrastOk
					} as const;
				});

				if (info.done) {
					wrapped = true;
					break;
				}
				if (focusStops.length > 3 && info.key === focusStops[0].id) {
					wrapped = true;
					break;
				}
				focusStops.push({
					id: info.key,
					x: info.x,
					y: info.y,
					sticky: info.sticky,
					inFooter: info.inFooter,
					hasFocusRing: info.hasFocusRing,
					contrastOk: info.contrastOk
				});
			}

			expect(focusStops.length).toBeGreaterThan(2);
			for (const stop of focusStops) {
				expect(stop.hasFocusRing, `Missing focus indicator on ${stop.id} (${route})`).toBe(true);
				expect(stop.contrastOk, `Low focus ring contrast on ${stop.id} (${route})`).toBe(true);
			}

			// Monotonic non-decreasing y order (40px tolerance for row items, excluding sticky bars and new grid columns)
			const flowStops = focusStops.filter((s) => !s.sticky && !s.inFooter);
			for (let i = 1; i < flowStops.length; i++) {
				const movedToNextColumn = flowStops[i].x > flowStops[i - 1].x + 80;
				if (movedToNextColumn) continue;
				expect(
					flowStops[i].y,
					`Focus order jumped up from ${flowStops[i - 1].id} (y=${flowStops[i - 1].y}) to ${flowStops[i].id} (y=${flowStops[i].y}) on ${route}`
				).toBeGreaterThanOrEqual(flowStops[i - 1].y - 40);
			}

			// No keyboard trap: Shift+Tab returns to previous element
			if (!wrapped && focusStops.length >= 2) {
				const lastId = focusStops[focusStops.length - 1].id;
				await page.keyboard.press('Shift+Tab');
				const prevId = await page.evaluate(() => {
					const el = document.activeElement as HTMLElement | null;
					return el
						? `${el.tagName}:${el.id}:${el.getAttribute('href') ?? ''}:${el.textContent?.trim().slice(0, 24) ?? ''}`
						: '';
				});
				expect(prevId).not.toBe(lastId);
			}
		});
	}

	test('keyboard: search dialog traps focus inside dialog and restores trigger focus on Escape', async ({
		page
	}) => {
		await gotoReady(page, '/');
		const trigger = page.getByRole('button', { name: 'Search' });
		await trigger.click();
		const dialog = page.getByRole('dialog');
		await expect(dialog).toBeVisible();

		for (let i = 0; i < 6; i++) {
			await page.keyboard.press('Tab');
			const inside = await page.evaluate(() => {
				const d = document.querySelector('[role="dialog"]');
				return Boolean(d && d.contains(document.activeElement));
			});
			expect(inside, 'Focus escaped search dialog').toBe(true);
		}

		await page.keyboard.press('Escape');
		await expect(dialog).toBeHidden();
		await expect(trigger).toBeFocused();
	});

	test('keyboard: roving tabindex on /play radio group and /roadmap tabs', async ({ page }) => {
		await gotoReady(page, '/play');
		const radios = page.locator('input[type="radio"][name="source"]');
		await expect(radios).toHaveCount(2);
		await radios.first().focus();
		await expect(radios.first()).toBeChecked();
		await page.keyboard.press('ArrowRight');
		await expect(radios.nth(1)).toBeChecked();

		await gotoReady(page, '/roadmap');
		const tablistCounts = await page.evaluate(() => {
			return Array.from(document.querySelectorAll('[role="tablist"]'))
				.filter((list) => (list as HTMLElement).offsetParent !== null)
				.map(
					(list) =>
						Array.from(list.querySelectorAll('[role="tab"]')).filter(
							(el) =>
								(el as HTMLElement).offsetParent !== null && el.getAttribute('tabindex') === '0'
						).length
				);
		});
		expect(tablistCounts.length).toBeGreaterThanOrEqual(1);
		for (const count of tablistCounts) {
			expect(count).toBe(1);
		}
	});
});

// ---------------------------------------------------------------------------
// (b) SEMANTICS: landmarks, headings, links, images, forms, dialogs, live regions
// ---------------------------------------------------------------------------
test.describe('(b) semantic structure and accessible names', () => {
	test('unique document titles across all routes', async ({ page }) => {
		const titles = new Map<string, string>();
		for (const route of ALL_ROUTES) {
			await gotoReady(page, route);
			const title = (await page.title()).trim();
			expect(title.length, `Empty title on ${route}`).toBeGreaterThan(0);
			expect(
				titles.has(title),
				`Duplicate title "${title}" on ${route} and ${titles.get(title)}`
			).toBe(false);
			titles.set(title, route);
		}
	});

	for (const route of ALL_ROUTES) {
		test(`semantics: landmarks, headings, links, images, ids on ${route}`, async ({ page }) => {
			await gotoReady(page, route);
			const report = await page.evaluate(() => {
				const mains = document.querySelectorAll('main');
				const headers = document.querySelectorAll(
					'header:not(main header, article header, section header, aside header, nav header)'
				);
				const footers = document.querySelectorAll('footer');
				const navs = Array.from(document.querySelectorAll('nav'));
				const navLabels = navs.map(
					(n) => n.getAttribute('aria-label') || n.getAttribute('aria-labelledby') || ''
				);
				const lang = document.documentElement.getAttribute('lang') || '';

				const headings = Array.from(document.querySelectorAll('h1, h2, h3, h4, h5, h6'))
					.filter((h) => (h as HTMLElement).offsetParent !== null)
					.map((h) => ({
						level: Number(h.tagName.slice(1)),
						text: (h.textContent || '').trim()
					}));

				const h1s = document.querySelectorAll('h1');

				const emptyButtons = Array.from(document.querySelectorAll('button'))
					.filter((b) => (b as HTMLElement).offsetParent !== null)
					.filter((b) => {
						const hasForLabel = b.id
							? Boolean(
									document.querySelector(`label[for="${CSS.escape(b.id)}"]`)?.textContent?.trim()
								)
							: false;
						return !(
							b.getAttribute('aria-label') ||
							b.getAttribute('aria-labelledby') ||
							b.textContent?.trim() ||
							hasForLabel
						);
					});

				const badLinks: string[] = [];
				const missingNewTab: string[] = [];
				for (const a of Array.from(document.querySelectorAll<HTMLAnchorElement>('a[href]'))) {
					if (a.offsetParent === null) continue;
					const text = (a.getAttribute('aria-label') || a.textContent || '')
						.replace(/\s+/g, ' ')
						.trim();
					if (
						!text ||
						['click here', 'read more', 'here', 'more', 'link'].includes(text.toLowerCase())
					) {
						badLinks.push(a.getAttribute('href') || text);
					}
					if (a.target === '_blank' && !/opens in new tab/i.test(text)) {
						missingNewTab.push(`${text} (${a.getAttribute('href')})`);
					}
				}

				const imgsWithoutAlt = Array.from(document.querySelectorAll('img')).filter(
					(img) => !img.hasAttribute('alt')
				).length;
				const focusableDecorativeImgs = Array.from(document.querySelectorAll('img[alt=""]')).filter(
					(img) => (img as HTMLElement).tabIndex >= 0
				).length;

				const positiveTabindex = Array.from(document.querySelectorAll('[tabindex]')).filter(
					(el) => Number(el.getAttribute('tabindex')) > 0
				).length;

				const idCounts = new Map<string, number>();
				for (const el of Array.from(document.querySelectorAll('[id]'))) {
					idCounts.set(el.id, (idCounts.get(el.id) ?? 0) + 1);
				}
				const duplicateIds = Array.from(idCounts.entries())
					.filter(([, count]) => count > 1)
					.map(([id]) => id);

				return {
					mainCount: mains.length,
					headerCount: headers.length,
					footerCount: footers.length,
					navCount: navs.length,
					navLabels,
					lang,
					h1Count: h1s.length,
					headings,
					emptyButtonsCount: emptyButtons.length,
					badLinks,
					missingNewTab,
					imgsWithoutAlt,
					focusableDecorativeImgs,
					positiveTabindex,
					duplicateIds
				};
			});

			expect(report.mainCount).toBe(1);
			expect(report.headerCount).toBe(1);
			expect(report.footerCount).toBe(1);
			expect(report.lang.length).toBeGreaterThan(0);
			expect(report.h1Count).toBe(1);

			if (report.navCount > 1) {
				const nonEmpty = report.navLabels.filter((l) => l.trim().length > 0);
				expect(nonEmpty.length, `All <nav> landmarks need aria-label on ${route}`).toBe(
					report.navCount
				);
				expect(new Set(nonEmpty).size, `Duplicate <nav> labels on ${route}`).toBe(nonEmpty.length);
			}

			for (let i = 0; i < report.headings.length; i++) {
				expect(report.headings[i].text.length, `Empty heading on ${route}`).toBeGreaterThan(0);
				if (i > 0) {
					expect(
						report.headings[i].level - report.headings[i - 1].level,
						`Skipped heading level on ${route}: h${report.headings[i - 1].level} -> h${report.headings[i].level}`
					).toBeLessThanOrEqual(1);
				}
			}

			expect(report.emptyButtonsCount).toBe(0);
			expect(report.badLinks).toEqual([]);
			expect(report.missingNewTab).toEqual([]);
			expect(report.imgsWithoutAlt).toBe(0);
			expect(report.focusableDecorativeImgs).toBe(0);
			expect(report.positiveTabindex).toBe(0);
			expect(report.duplicateIds).toEqual([]);
		});
	}

	test('semantics: form labels, descriptions, and live regions on /feedback and search dialog', async ({
		page
	}) => {
		await gotoReady(page, '/feedback');
		const unlabeled = await page.evaluate(() => {
			const controls = Array.from(
				document.querySelectorAll<HTMLElement>('input:not([type="hidden"]), select, textarea')
			).filter((el) => el.getAttribute('aria-hidden') !== 'true' && el.tabIndex !== -1);
			return controls
				.filter((el) => {
					const id = el.id;
					const hasFor = id
						? Boolean(document.querySelector(`label[for="${CSS.escape(id)}"]`))
						: false;
					const hasWrap = Boolean(el.closest('label'));
					const hasAria = Boolean(
						el.getAttribute('aria-label') || el.getAttribute('aria-labelledby')
					);
					return !(hasFor || hasWrap || hasAria);
				})
				.map((el) => el.id || el.tagName);
		});
		expect(unlabeled).toEqual([]);

		// Trigger validation error to verify aria-describedby points to visible error
		await page.fill('#feedback-message', 'hi');
		await page.click('button[type="submit"]');
		await expect(page.locator('#feedback-message')).toHaveAttribute(
			'aria-describedby',
			/feedback-message-error/
		);

		// Live region on search dialog
		const dialog = await openSearchDialog(page);
		await expect(dialog).toHaveAttribute('aria-modal', 'true');
		const liveRegion = dialog.locator('[aria-live]');
		await expect(liveRegion).toHaveCount(1);
	});
});

// ---------------------------------------------------------------------------
// (c) REFLOW (WCAG 1.4.10): 320x256 (400% zoom) and 720x450 (200% zoom)
// ---------------------------------------------------------------------------
test.describe('(c) reflow at 320x256 and 720x450', () => {
	for (const route of [...MAIN_ROUTES, '/feedback', '/offline'] as const) {
		for (const vp of [
			{ width: 320, height: 256, label: '400%' },
			{ width: 720, height: 450, label: '200%' }
		]) {
			test(`reflow ${vp.label} (${vp.width}x${vp.height}) on ${route}`, async ({
				page,
				viewport
			}) => {
				test.skip(
					(viewport?.width ?? 1440) < 1024,
					'Viewport-explicit reflow runs once on desktop'
				);
				await page.setViewportSize({ width: vp.width, height: vp.height });
				await gotoReady(page, route);

				const check = await page.evaluate(() => {
					const docScroll = document.documentElement.scrollWidth;
					const winW = window.innerWidth;
					const clipped: string[] = [];
					for (const el of Array.from(document.querySelectorAll<HTMLElement>('main *, footer *'))) {
						if (el.closest('pre, code, [role="tablist"], .sr-only, svg')) continue;
						const r = el.getBoundingClientRect();
						if (r.width === 0 || r.height === 0) continue;
						const hasOwnText = Array.from(el.childNodes).some(
							(n) => n.nodeType === 3 && Boolean(n.textContent?.trim())
						);
						if (!hasOwnText) continue;
						const cs = getComputedStyle(el);
						if (cs.overflowX === 'hidden' && el.scrollWidth > el.clientWidth + 2) {
							clipped.push(el.textContent?.trim().slice(0, 30) ?? el.tagName);
						}
					}
					return { docScroll, winW, clipped };
				});

				expect(
					check.docScroll,
					`Horizontal overflow at ${vp.width}px on ${route}`
				).toBeLessThanOrEqual(check.winW);
				expect(check.clipped, `Clipped text at ${vp.width}px on ${route}`).toEqual([]);
			});
		}
	}
});

// ---------------------------------------------------------------------------
// (d) TEXT SPACING (WCAG 1.4.12)
// ---------------------------------------------------------------------------
test.describe('(d) WCAG 1.4.12 text spacing override', () => {
	for (const route of [...MAIN_ROUTES, '/feedback'] as const) {
		test(`text spacing override causes no clipping or overlap on ${route}`, async ({ page }) => {
			await gotoReady(page, route);
			await page.addStyleTag({
				content: `
					* {
						line-height: 1.5 !important;
						letter-spacing: 0.12em !important;
						word-spacing: 0.16em !important;
					}
					p {
						margin-bottom: 2em !important;
					}
				`
			});

			const issues = await page.evaluate(() => {
				const clipped: string[] = [];
				const blocks: { text: string; rect: DOMRect }[] = [];

				for (const el of Array.from(
					document.querySelectorAll<HTMLElement>(
						'main p, main h1, main h2, main h3, main li, main button, main a'
					)
				)) {
					if (el.closest('.sr-only, pre, code, [aria-hidden="true"], [inert]')) continue;
					const rect = el.getBoundingClientRect();
					if (rect.width === 0 || rect.height === 0) continue;
					const cs = getComputedStyle(el);
					const hasOwnText = Array.from(el.childNodes).some(
						(n) => n.nodeType === 3 && Boolean(n.textContent?.trim())
					);
					if (hasOwnText && cs.overflowY === 'hidden' && el.scrollHeight > el.clientHeight + 2) {
						clipped.push(el.textContent?.trim().slice(0, 30) ?? el.tagName);
					}
					if (el.matches('main p, main h1, main h2, main h3')) {
						blocks.push({ text: el.textContent?.trim().slice(0, 24) ?? '', rect });
					}
				}

				const overlaps: string[] = [];
				for (let i = 1; i < blocks.length; i++) {
					const a = blocks[i - 1].rect;
					const b = blocks[i].rect;
					const xOverlap = Math.min(a.right, b.right) - Math.max(a.left, b.left);
					const yOverlap = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
					if (xOverlap > 2 && yOverlap > 2) {
						overlaps.push(`${blocks[i - 1].text} <> ${blocks[i].text}`);
					}
				}

				return { clipped, overlaps };
			});

			expect(issues.clipped, `Clipped text under 1.4.12 spacing on ${route}`).toEqual([]);
			expect(issues.overlaps, `Overlapping text blocks under 1.4.12 spacing on ${route}`).toEqual(
				[]
			);
		});
	}
});

// ---------------------------------------------------------------------------
// (e) CONTRAST per THEME (desktop only)
// ---------------------------------------------------------------------------
test.describe('(e) color contrast across all themes', () => {
	for (const theme of THEMES) {
		for (const route of MAIN_ROUTES) {
			test(`axe color-contrast 0 violations on ${route} (${theme})`, async ({ page, viewport }) => {
				test.skip((viewport?.width ?? 1440) < 1024, 'Theme contrast matrix runs on desktop');
				await gotoReady(page, route);
				await setTheme(page, theme);

				const axe = await new AxeBuilder({ page }).withRules(['color-contrast']).analyze();
				expect(
					axe.violations,
					`Contrast violations on ${route} (${theme}): ${JSON.stringify(
						axe.violations.map((v) => ({
							id: v.id,
							nodes: v.nodes.map((n) => n.html.slice(0, 80))
						}))
					)}`
				).toEqual([]);
			});
		}
	}
});

// ---------------------------------------------------------------------------
// (f) FORCED COLORS (Windows High Contrast / forced-colors: active)
// ---------------------------------------------------------------------------
test.describe('(f) forced-colors active', () => {
	for (const route of [...MAIN_ROUTES, '/feedback'] as const) {
		test(`forced-colors renders h1, borders/outlines, and images on ${route}`, async ({
			page,
			viewport
		}) => {
			test.skip((viewport?.width ?? 1440) < 1024, 'Forced-colors CSS check runs on desktop');
			await page.emulateMedia({ forcedColors: 'active' });
			await gotoReady(page, route);

			await expect(page.locator('h1')).toBeVisible();

			const check = await page.evaluate(() => {
				const buttons = Array.from(
					document.querySelectorAll<HTMLElement>('main .btn, main button.btn, main a.btn')
				)
					.filter((b) => b.offsetParent !== null)
					.map((b) => {
						const cs = getComputedStyle(b);
						return {
							text: b.textContent?.trim().slice(0, 20) ?? '',
							hasBorderOrOutline: cs.borderTopStyle !== 'none' || cs.outlineStyle !== 'none'
						};
					});
				const imgsHidden = Array.from(document.querySelectorAll<HTMLImageElement>('main img'))
					.filter(
						(img) => img.offsetParent !== null && !img.closest('[aria-hidden="true"], [inert]')
					)
					.filter((img) => img.complete && img.naturalWidth > 0)
					.filter(
						(img) =>
							getComputedStyle(img).visibility === 'hidden' || getComputedStyle(img).opacity === '0'
					).length;
				return {
					badButtons: buttons.filter((b) => !b.hasBorderOrOutline),
					imgsHidden
				};
			});

			expect(check.badButtons).toEqual([]);
			expect(check.imgsHidden).toBe(0);
		});
	}
});

// ---------------------------------------------------------------------------
// (g) PREFERS-CONTRAST: MORE (>= 7:1 body text contrast + solid 2px borders)
// ---------------------------------------------------------------------------
test.describe('(g) prefers-contrast: more', () => {
	for (const route of [...MAIN_ROUTES, '/feedback'] as const) {
		test(`prefers-contrast: more enforces >= 7:1 body contrast on ${route}`, async ({
			page,
			viewport
		}) => {
			test.skip((viewport?.width ?? 1440) < 1024, 'Prefers-contrast CSS check runs on desktop');
			await page.emulateMedia({ contrast: 'more' });
			await gotoReady(page, route);

			const minRatio = await page.evaluate(() => {
				const parseRgb = (c: string) => {
					const m = c.match(/rgba?\(([^)]+)\)/);
					if (!m) return null;
					const parts = m[1].split(/[ ,/]+/).map(Number);
					return { r: parts[0], g: parts[1], b: parts[2], a: parts[3] ?? 1 };
				};
				const lum = (c: { r: number; g: number; b: number }) => {
					const f = (x: number) => {
						const v = x / 255;
						return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
					};
					return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b);
				};
				const bgOf = (el: HTMLElement | null) => {
					let cur = el;
					while (cur) {
						const parsed = parseRgb(getComputedStyle(cur).backgroundColor);
						if (parsed && parsed.a > 0.9) return parsed;
						cur = cur.parentElement;
					}
					return { r: 5, g: 8, b: 12, a: 1 };
				};

				let worst = 21;
				for (const p of Array.from(document.querySelectorAll<HTMLElement>('main p'))) {
					if (p.offsetParent === null || !p.textContent?.trim()) continue;
					const fg = parseRgb(getComputedStyle(p).color);
					if (!fg) continue;
					const bg = bgOf(p);
					const l1 = lum(fg);
					const l2 = lum(bg);
					const ratio = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
					if (ratio < worst) worst = ratio;
				}
				return Number(worst.toFixed(2));
			});

			expect(
				minRatio,
				`Body text contrast in prefers-contrast: more on ${route}`
			).toBeGreaterThanOrEqual(7);
		});
	}
});

// ---------------------------------------------------------------------------
// (h) TARGET SIZE: WCAG 2.2 2.5.8 (>= 24x24 hard fail, < 48px soft warning)
// ---------------------------------------------------------------------------
test.describe('(h) target size', () => {
	for (const route of [...MAIN_ROUTES, '/feedback'] as const) {
		test(`target size >= 24x24 (48px soft check) on ${route}`, async ({ page }, testInfo) => {
			await gotoReady(page, route);
			const result = await page.evaluate(() => {
				const hardFail: string[] = [];
				const softWarn: string[] = [];
				const controls = Array.from(
					document.querySelectorAll<HTMLElement>(
						'a[href], button, input:not([type="hidden"]), select, textarea, [role="tab"], [role="radio"], [role="switch"], summary'
					)
				);
				for (const el of controls) {
					if (el.closest('.sr-only') || el.getAttribute('aria-hidden') === 'true') continue;
					const r = el.getBoundingClientRect();
					if (r.width === 0 || r.height === 0) continue;
					const isInlineLink =
						el.tagName === 'A' &&
						!el.classList.contains('btn') &&
						Boolean(el.closest('p, li, dd, td, figcaption'));
					if (isInlineLink) continue;

					const labelEl = el.id
						? document.querySelector<HTMLElement>(`label[for="${CSS.escape(el.id)}"]`)
						: null;
					const effectiveRect = labelEl ? labelEl.getBoundingClientRect() : r;
					const label = `${el.tagName.toLowerCase()}(${el.textContent?.trim().slice(0, 18) || el.getAttribute('aria-label') || ''}) ${Math.round(r.width)}x${Math.round(r.height)}`;
					if (r.width < 24 || r.height < 24) {
						hardFail.push(label);
					} else if (effectiveRect.height < 47.5) {
						softWarn.push(label);
					}
				}
				return { hardFail, softWarn };
			});

			if (result.softWarn.length > 0) {
				await testInfo.attach('target-size-under-48px', {
					body: result.softWarn.join('\n'),
					contentType: 'text/plain'
				});
			}
			expect(result.hardFail, `Controls under 24x24px on ${route}`).toEqual([]);
		});
	}
});

// ---------------------------------------------------------------------------
// (i) MOTION: prefers-reduced-motion: reduce + no autoplaying video + aria-hidden ambients
// ---------------------------------------------------------------------------
test.describe('(i) reduced motion and ambient safety', () => {
	for (const route of MAIN_ROUTES) {
		test(`prefers-reduced-motion stops animations and no autoplaying video on ${route}`, async ({
			page,
			viewport
		}) => {
			test.skip((viewport?.width ?? 1440) < 1024, 'Reduced-motion check runs on desktop');
			await page.emulateMedia({ reducedMotion: 'reduce' });
			await gotoReady(page, route);
			await page.waitForTimeout(100);

			const motion = await page.evaluate(() => {
				const activeLong = document.getAnimations().filter((a) => {
					const timing = a.effect?.getComputedTiming();
					const dur = typeof timing?.duration === 'number' ? timing.duration : 0;
					return a.playState === 'running' && dur > 1;
				}).length;

				const longTransitions = Array.from(document.querySelectorAll<HTMLElement>('main *'))
					.filter((el) => el.offsetParent !== null)
					.filter((el) => {
						const d = parseFloat(getComputedStyle(el).transitionDuration) * 1000;
						return d > 1;
					}).length;

				const autoVideos = document.querySelectorAll('video[autoplay]').length;

				const unhiddenAmbients = Array.from(
					document.querySelectorAll<HTMLElement>('.fx, .mist')
				).filter((el) => el.getAttribute('aria-hidden') !== 'true').length;

				return { activeLong, longTransitions, autoVideos, unhiddenAmbients };
			});

			expect(motion.activeLong).toBe(0);
			expect(motion.longTransitions).toBe(0);
			expect(motion.autoVideos).toBe(0);
			expect(motion.unhiddenAmbients).toBe(0);
		});
	}
});

// ---------------------------------------------------------------------------
// (j) AXE FULL: wcag2a, wcag2aa, wcag21a, wcag21aa, wcag22aa, best-practice
// ---------------------------------------------------------------------------
test.describe('(j) axe-core full WCAG 2.2 AA + best-practice', () => {
	for (const route of ALL_ROUTES) {
		test(`axe full 0 violations on ${route}`, async ({ page }, testInfo) => {
			await gotoReady(page, route);
			const axe = await new AxeBuilder({ page }).withTags(AXE_TAGS).analyze();
			if (axe.incomplete.length > 0) {
				await testInfo.attach('axe-incomplete', {
					body: JSON.stringify(
						axe.incomplete.map((i) => ({ id: i.id, nodes: i.nodes.length })),
						null,
						2
					),
					contentType: 'application/json'
				});
			}
			expect(
				axe.violations,
				`Axe violations on ${route}: ${JSON.stringify(
					axe.violations.map((v) => ({
						id: v.id,
						impact: v.impact,
						nodes: v.nodes.map((n) => n.html.slice(0, 80))
					}))
				)}`
			).toEqual([]);
		});
	}

	test('axe full 0 violations on open search dialog', async ({ page }, testInfo) => {
		await openSearchDialog(page);
		const axe = await new AxeBuilder({ page }).withTags(AXE_TAGS).analyze();
		if (axe.incomplete.length > 0) {
			await testInfo.attach('axe-incomplete', {
				body: JSON.stringify(
					axe.incomplete.map((i) => ({ id: i.id, nodes: i.nodes.length })),
					null,
					2
				),
				contentType: 'application/json'
			});
		}
		expect(axe.violations).toEqual([]);
	});
});
