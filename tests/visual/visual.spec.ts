import { expect, test } from '@playwright/test';
import { mockGitHubApi } from '../helpers/github-mock';

const ROUTES = [
	{ path: '/', slug: 'home' },
	{ path: '/play', slug: 'play' },
	{ path: '/modding', slug: 'modding' },
	{ path: '/releases', slug: 'releases' },
	{ path: '/roadmap', slug: 'roadmap' },
	{ path: '/feedback', slug: 'feedback' },
	{ path: '/offline', slug: 'offline' }
] as const;

const VIEWPORTS = [
	{ name: 'desktop', width: 1440, height: 900, maxCapHeight: 1440 },
	{ name: 'mobile', width: 375, height: 812, maxCapHeight: 1800 }
] as const;

for (const vp of VIEWPORTS) {
	for (const route of ROUTES) {
		test(`visual ${route.slug} (${vp.name})`, async ({ page }) => {
			await mockGitHubApi(page);
			await page.setViewportSize({ width: vp.width, height: vp.height });
			await page.emulateMedia({ reducedMotion: 'reduce' });

			await page.goto(route.path, { waitUntil: 'networkidle' });
			await page.evaluate(() => document.fonts.ready);

			const docHeight = await page.evaluate(() => document.documentElement.scrollHeight);
			const masks = [page.locator('.mist, .fx, [role="alert"]')];
			if (route.path === '/releases') {
				masks.push(page.locator('#journal, #latest'));
			}
			if (route.path === '/roadmap') {
				masks.push(page.locator('#board'));
			}

			await expect(page).toHaveScreenshot(`${route.slug}-${vp.name}.png`, {
				fullPage: true,
				clip: { x: 0, y: 0, width: vp.width, height: Math.min(docHeight, vp.maxCapHeight) },
				animations: 'disabled',
				caret: 'hide',
				maxDiffPixelRatio: 0.02,
				threshold: 0.2,
				mask: masks
			});
		});
	}
}
