import { AxeBuilder } from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const ROUTES = ['/', '/play', '/modding', '/releases', '/roadmap'] as const;
const EXTERNAL_IGNORED_HOSTS = [
	'github.com',
	'api.github.com',
	'discord.gg',
	'youtube.com',
	'instagram.com'
];

function isIgnoredExternal(url: string): boolean {
	try {
		const host = new URL(url).hostname;
		return EXTERNAL_IGNORED_HOSTS.some((h) => host === h || host.endsWith(`.${h}`));
	} catch {
		return false;
	}
}

for (const route of ROUTES) {
	test(`route ${route}: status, h1, title, no errors, no h-scroll, external links, a11y`, async ({
		page
	}) => {
		const consoleErrors: string[] = [];
		const failedRequests: string[] = [];

		page.on('console', (msg) => {
			if (msg.type() === 'error') consoleErrors.push(msg.text());
		});
		page.on('requestfailed', (req) => {
			if (!isIgnoredExternal(req.url())) {
				failedRequests.push(`${req.url()} (${req.failure()?.errorText ?? 'failed'})`);
			}
		});

		const res = await page.goto(route, { waitUntil: 'domcontentloaded' });
		expect(res?.status()).toBe(200);

		const title = await page.title();
		expect(title.trim().length).toBeGreaterThan(0);

		await expect(page.locator('h1')).toHaveCount(1);

		const hScroll = await page.evaluate(
			() => document.documentElement.scrollWidth <= window.innerWidth
		);
		expect(hScroll, `Horizontal scroll detected on ${route}`).toBe(true);

		const badLinks = await page.evaluate(() => {
			return Array.from(document.querySelectorAll<HTMLAnchorElement>('a[target="_blank"]'))
				.filter((a) => !(a.getAttribute('rel') ?? '').split(/\s+/).includes('noopener'))
				.map((a) => a.href);
		});
		expect(badLinks, `Links missing rel=noopener on ${route}`).toEqual([]);

		const axe = await new AxeBuilder({ page }).analyze();
		const seriousOrCritical = axe.violations.filter(
			(v) => v.impact === 'serious' || v.impact === 'critical'
		);
		expect(
			seriousOrCritical,
			`Axe serious/critical violations on ${route}: ${JSON.stringify(
				seriousOrCritical.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.length }))
			)}`
		).toEqual([]);

		expect(consoleErrors, `Console errors on ${route}`).toEqual([]);
		expect(failedRequests, `Failed requests on ${route}`).toEqual([]);
	});
}

test('header navigation reaches each page', async ({ page, viewport }) => {
	await page.goto('/', { waitUntil: 'domcontentloaded' });
	const isMobile = (viewport?.width ?? 1440) < 1024;
	const targets = [
		{ label: 'Get started', path: '/play' },
		{ label: 'Modding', path: '/modding' },
		{ label: 'Roadmap', path: '/roadmap' },
		{ label: 'Releases', path: '/releases' }
	];

	for (const target of targets) {
		if (isMobile) {
			await page.getByRole('button', { name: 'Open menu' }).click();
			await page
				.getByRole('navigation', { name: 'Mobile navigation' })
				.getByRole('link', { name: target.label })
				.click();
		} else {
			await page
				.getByRole('navigation', { name: 'Main navigation' })
				.getByRole('link', { name: target.label })
				.click();
		}
		await expect(page).toHaveURL(new RegExp(`${target.path}$`));
	}
});

test('roadmap tabs switch with keyboard arrow keys and update aria-selected', async ({ page }) => {
	await page.goto('/roadmap', { waitUntil: 'domcontentloaded' });
	const visibleTabs = page.locator('[role="tab"]:visible');
	const count = await visibleTabs.count();
	expect(count).toBeGreaterThan(1);

	const firstTab = visibleTabs.nth(0);
	const secondTab = visibleTabs.nth(1);
	await firstTab.focus();
	await expect(firstTab).toHaveAttribute('aria-selected', 'true');

	await page.keyboard.press('ArrowRight');
	await expect(secondTab).toHaveAttribute('aria-selected', 'true');
	await expect(firstTab).toHaveAttribute('aria-selected', 'false');
});

test('play page Copy button shows feedback and writes to clipboard', async ({ page, context }) => {
	await context.grantPermissions(['clipboard-read', 'clipboard-write']);
	await page.goto('/play', { waitUntil: 'domcontentloaded' });

	const copyBtn = page.getByRole('button', { name: 'Copy code' }).first();
	await copyBtn.click();

	await expect(page.getByRole('button', { name: 'Code copied' }).first()).toBeVisible();
	const clipboardText = await page.evaluate(() => navigator.clipboard.readText());
	expect(clipboardText.trim().length).toBeGreaterThan(0);
});

test('prefers-reduced-motion: reduce leaves 0 finite animations on home after load', async ({
	page
}) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await page.goto('/', { waitUntil: 'load' });
	await page.waitForTimeout(200);

	const finiteAnimations = await page.evaluate(() => {
		return document
			.getAnimations()
			.filter((a) => Number.isFinite(a.effect?.getComputedTiming().duration)).length;
	});
	expect(finiteAnimations).toBe(0);
});

test('GET /api/health returns 200 and JSON with status ok', async ({ request }) => {
	const res = await request.get('/api/health');
	expect(res.status()).toBe(200);
	expect(res.headers()['cache-control']).toBe('no-store');
	const body = await res.json();
	expect(body.status).toBe('ok');
	expect(typeof body.time).toBe('string');
	expect(body.githubCache).toMatchObject({
		changes: expect.anything(),
		releases: expect.anything(),
		board: expect.anything()
	});
});

test('home path cards have no kicker text, release tabs show counts, play prerequisite cards are outside accordion', async ({
	page
}) => {
	await page.goto('/', { waitUntil: 'domcontentloaded' });
	const guides = page.locator('#guides');
	await expect(guides.locator('.eyebrow')).toHaveCount(0);
	await expect(guides.getByText('Players', { exact: true })).toHaveCount(0);
	await expect(guides.getByText('Modders', { exact: true })).toHaveCount(0);

	await page.goto('/releases', { waitUntil: 'domcontentloaded' });
	const releaseTabs = page.locator('#changes [role="tab"]');
	const tabCount = await releaseTabs.count();
	expect(tabCount).toBeGreaterThan(0);
	for (let i = 0; i < tabCount; i++) {
		await expect(releaseTabs.nth(i)).toHaveText(
			/^(All|Engine|Conv\.|Converter|Gen\.|General)\s+\d+$/i
		);
	}

	await page.goto('/play', { waitUntil: 'domcontentloaded' });
	const prereqs = page.locator('[data-testid="prerequisite-cards"]');
	await expect(prereqs).toBeVisible();
	const insideAccordion = await prereqs.evaluate((el) => Boolean(el.closest('.accordion')));
	expect(insideAccordion).toBe(false);
});

test('security headers on / and static asset, plus no CSP console violations', async ({
	page,
	request
}) => {
	const cspViolations: string[] = [];
	page.on('console', (msg) => {
		if (msg.text().includes('Content Security Policy')) cspViolations.push(msg.text());
	});

	for (const route of ROUTES) {
		const res = await page.goto(route, { waitUntil: 'domcontentloaded' });
		expect(res?.status()).toBe(200);
		if (route === '/') {
			const headers = res?.headers() ?? {};
			expect(headers['content-security-policy']).toBeTruthy();
			expect(headers['x-content-type-options']).toBe('nosniff');
			expect(headers['referrer-policy']).toBe('strict-origin-when-cross-origin');
			expect(headers['permissions-policy']).toContain('camera=()');
			expect(headers['cross-origin-opener-policy']).toBe('same-origin');
			expect(headers['strict-transport-security']).toContain('max-age=63072000');
		}
	}
	expect(cspViolations).toEqual([]);

	const assetRes = await request.get('/og/og-default.png');
	expect(assetRes.status()).toBe(200);
});

test('robots.txt, sitemap.xml, and releases/feed.xml return valid responses and XML', async ({
	page,
	request,
	baseURL
}) => {
	const origin = new URL(baseURL ?? 'http://localhost:4173').origin;
	const robots = await request.get('/robots.txt');
	expect(robots.status()).toBe(200);
	const robotsText = await robots.text();
	expect(robotsText).toContain('Disallow: /components');
	expect(robotsText).toContain('Disallow: /api/');
	expect(robotsText).toContain(`Sitemap: ${origin}/sitemap.xml`);

	const sitemap = await request.get('/sitemap.xml');
	expect(sitemap.status()).toBe(200);
	expect(sitemap.headers()['content-type']).toContain('application/xml');
	const sitemapXml = await sitemap.text();
	expect(sitemapXml).toContain(`<loc>${origin}/</loc>`);

	const feed = await request.get('/releases/feed.xml');
	expect(feed.status()).toBe(200);
	expect(feed.headers()['content-type']).toContain('application/atom+xml');
	const feedXml = await feed.text();
	expect(feedXml).toContain(`<id>${origin}/releases/feed.xml</id>`);

	await page.goto('/', { waitUntil: 'domcontentloaded' });
	const parsed = await page.evaluate(
		({ sXml, fXml }) => {
			const parser = new DOMParser();
			const sDoc = parser.parseFromString(sXml, 'application/xml');
			const fDoc = parser.parseFromString(fXml, 'application/xml');
			return {
				sErr: sDoc.querySelector('parsererror')?.textContent ?? null,
				sUrls: sDoc.querySelectorAll('url').length,
				fErr: fDoc.querySelector('parsererror')?.textContent ?? null,
				fEntries: fDoc.querySelectorAll('entry').length
			};
		},
		{ sXml: sitemapXml, fXml: feedXml }
	);
	expect(parsed.sErr).toBeNull();
	expect(parsed.sUrls).toBe(6);
	expect(parsed.fErr).toBeNull();
	expect(parsed.fEntries).toBeGreaterThan(0);
});

test('visiting /nope returns 404 themed error page and passes axe', async ({ page }) => {
	const res = await page.goto('/nope', { waitUntil: 'domcontentloaded' });
	expect(res?.status()).toBe(404);
	await expect(page.locator('h1')).toHaveCount(1);
	await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex');
	const axe = await new AxeBuilder({ page }).analyze();
	const seriousOrCritical = axe.violations.filter(
		(v) => v.impact === 'serious' || v.impact === 'critical'
	);
	expect(seriousOrCritical).toEqual([]);
});

test('every public page has one canonical, one description, and absolute og:image', async ({
	page,
	baseURL
}) => {
	const origin = new URL(baseURL ?? 'http://localhost:4173').origin;
	for (const route of ROUTES) {
		await page.goto(route, { waitUntil: 'domcontentloaded' });
		await expect(page.locator('link[rel="canonical"]')).toHaveCount(1);
		const canonical =
			(await page.locator('link[rel="canonical"]').getAttribute('content')) ??
			(await page.locator('link[rel="canonical"]').getAttribute('href'));
		expect(canonical).toBe(`${origin}${route}`);
		await expect(page.locator('meta[name="description"]')).toHaveCount(1);
		const ogImage = await page.locator('meta[property="og:image"]').getAttribute('content');
		expect(ogImage).toMatch(/^https?:\/\//);
	}
});

test('layout probes: before-start padding, mobile tab strip mask, and Show more spacing', async ({
	page,
	viewport
}) => {
	await page.goto('/play', { waitUntil: 'domcontentloaded' });
	const padding = await page.evaluate(() => {
		const panel = document.querySelector('[data-probe="before-start-panel"]');
		const body = document.querySelector('[data-probe="before-start-body"]');
		if (!panel || !body) return null;
		const a = panel.getBoundingClientRect();
		const c = body.getBoundingClientRect();
		return { left: Math.round(c.left - a.left), right: Math.round(a.right - c.right) };
	});
	expect(padding).not.toBeNull();
	expect(padding!.left).toBeGreaterThanOrEqual(16);
	expect(padding!.right).toBeGreaterThanOrEqual(16);

	await page.goto('/roadmap', { waitUntil: 'domcontentloaded' });
	const showMoreGap = await page.evaluate(() => {
		const btn = Array.from(document.querySelectorAll('button, a')).find((el) =>
			/show \d+ more/i.test(el.textContent ?? '')
		);
		if (!btn) return null;
		const prev = btn.previousElementSibling || btn.parentElement?.previousElementSibling;
		return prev
			? Math.round(btn.getBoundingClientRect().top - prev.getBoundingClientRect().bottom)
			: 99;
	});
	expect(showMoreGap).not.toBeNull();
	expect(showMoreGap!).toBeGreaterThanOrEqual(16);

	if ((viewport?.width ?? 1440) <= 375) {
		for (const route of ['/roadmap', '/releases']) {
			await page.goto(route, { waitUntil: 'domcontentloaded' });
			const masks = await page.evaluate(() => {
				return Array.from(document.querySelectorAll('[role="tablist"]'))
					.filter((el) => el.getBoundingClientRect().width > 0)
					.map((el) => {
						const cs = getComputedStyle(el);
						return {
							scrolls: el.scrollWidth > el.clientWidth + 2,
							hasMask: cs.maskImage !== 'none' || cs.webkitMaskImage !== 'none'
						};
					});
			});
			expect(masks.length).toBeGreaterThan(0);
			for (const m of masks) {
				if (m.scrolls) expect(m.hasMask).toBe(true);
			}
		}
	}
});

test('Cloudflare Web Analytics beacon is omitted by default when token is unset', async ({
	page
}) => {
	const analyticsRequests: string[] = [];
	page.on('request', (req) => {
		if (req.url().includes('cloudflareinsights.com')) analyticsRequests.push(req.url());
	});
	await page.goto('/', { waitUntil: 'networkidle' });
	await expect(page.locator('script[src*="cloudflareinsights"]')).toHaveCount(0);
	await expect(
		page.getByText('This site uses Cloudflare Web Analytics: no cookies, no personal data.')
	).toHaveCount(0);
	expect(analyticsRequests).toEqual([]);
});

test('/play path selector toggles command sections and persists in sessionStorage', async ({
	page
}) => {
	await page.goto('/play', { waitUntil: 'networkidle' });
	const skyrimSection = page.getByTestId('commands-skyrim');
	const syntheticSection = page.getByTestId('commands-synthetic');

	await expect(
		page.getByText('Your choice only changes which commands are shown below.')
	).toBeVisible();
	await expect(skyrimSection).toBeVisible();
	await expect(syntheticSection).toBeHidden();

	await page.getByText('I do not have the game').click();
	await expect(syntheticSection).toBeVisible();
	await expect(skyrimSection).toBeHidden();

	const stored = await page.evaluate(() => sessionStorage.getItem('mudcrab:play-source'));
	expect(stored).toBe('synthetic');

	await page.reload({ waitUntil: 'networkidle' });
	await expect(syntheticSection).toBeVisible();
	await expect(skyrimSection).toBeHidden();
});
