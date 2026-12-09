import { AxeBuilder } from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { searchEntries } from '../../src/lib/search/entries';

test('drift guard: every search entry path returns 200 and every anchor exists', async ({
	page
}) => {
	const byPath = new Map<string, Set<string>>();
	for (const entry of searchEntries) {
		if (!byPath.has(entry.path)) byPath.set(entry.path, new Set());
		if (entry.anchor) byPath.get(entry.path)!.add(entry.anchor.slice(1));
	}

	for (const [path, anchors] of byPath) {
		const res = await page.goto(path, { waitUntil: 'domcontentloaded' });
		expect(res?.status(), `Path ${path} should return 200`).toBe(200);
		for (const id of anchors) {
			const count = await page.locator(`[id="${id}"]`).count();
			expect(count, `Anchor #${id} must exist on ${path}`).toBeGreaterThanOrEqual(1);
		}
	}
});

test('search dialog opens via /, Ctrl+K, and header button, navigates, and restores focus', async ({
	page
}) => {
	await page.goto('/', { waitUntil: 'domcontentloaded' });

	// 1. Open with header button
	const trigger = page.getByRole('button', { name: 'Search' });
	await trigger.click();
	const dialog = page.getByRole('dialog');
	await expect(dialog).toBeVisible();

	// Empty query shows 5 suggested entries
	const options = dialog.getByRole('option');
	await expect(options).toHaveCount(5);

	// Escape closes and returns focus to trigger
	await page.keyboard.press('Escape');
	await expect(dialog).toBeHidden();
	await expect(trigger).toBeFocused();

	// 2. Open with /
	await page.keyboard.press('/');
	await expect(dialog).toBeVisible();
	const input = dialog.getByRole('combobox');
	await expect(input).toBeFocused();
	await page.keyboard.press('Escape');
	await expect(dialog).toBeHidden();

	// 3. Open with Ctrl+K
	await page.keyboard.press('Control+k');
	await expect(dialog).toBeVisible();

	// Type 'install', navigate with arrows, verify aria-activedescendant, Enter navigates
	await input.fill('install');
	const firstActive = await input.getAttribute('aria-activedescendant');
	expect(firstActive).toBeTruthy();

	await page.keyboard.press('ArrowDown');
	const secondActive = await input.getAttribute('aria-activedescendant');
	expect(secondActive).toBeTruthy();
	expect(secondActive).not.toBe(firstActive);

	await page.keyboard.press('Home');
	expect(await input.getAttribute('aria-activedescendant')).toBe(firstActive);

	await page.keyboard.press('Enter');
	await expect(dialog).toBeHidden();
	await expect(page).toHaveURL(/\/play#install$/);
});

test('pressing / inside an input field does not open search dialog', async ({ page }) => {
	await page.goto('/roadmap', { waitUntil: 'domcontentloaded' });
	const roadmapInput = page.locator('#roadmap-search');
	await roadmapInput.click();
	await page.keyboard.type('/');
	await expect(page.getByRole('dialog')).toBeHidden();
	await expect(roadmapInput).toHaveValue('/');
});

test('search dialog focus trap, no-results live region, and axe accessibility', async ({
	page
}) => {
	await page.goto('/', { waitUntil: 'domcontentloaded' });
	await page.getByRole('button', { name: 'Search' }).click();

	const dialog = page.getByRole('dialog');
	await expect(dialog).toBeVisible();
	const input = dialog.getByRole('combobox');

	// Focus trap: Tab cycles inside dialog
	await page.keyboard.press('Tab');
	const insideAfterTab = await page.evaluate(() => {
		const dlg = document.querySelector('[role="dialog"]');
		return Boolean(dlg && dlg.contains(document.activeElement));
	});
	expect(insideAfterTab).toBe(true);

	// No-results state + live region
	await input.fill('zzzznonexistent');
	await expect(dialog.getByRole('status')).toContainText('No results for zzzznonexistent');
	await expect(dialog.getByRole('button', { name: 'Play' })).toBeVisible();
	await expect(dialog.getByRole('button', { name: 'Modding' })).toBeVisible();
	await expect(dialog.getByRole('button', { name: 'Roadmap' })).toBeVisible();

	// Axe clean with dialog open
	await input.fill('install');
	const axe = await new AxeBuilder({ page }).analyze();
	const seriousOrCritical = axe.violations.filter(
		(v) => v.impact === 'serious' || v.impact === 'critical'
	);
	expect(seriousOrCritical).toEqual([]);
});

test('search dialog fits mobile viewport as full-height sheet without horizontal scroll', async ({
	page
}) => {
	await page.setViewportSize({ width: 375, height: 812 });
	await page.goto('/', { waitUntil: 'domcontentloaded' });
	await page.getByRole('button', { name: 'Search' }).click();

	const dialog = page.getByRole('dialog');
	await expect(dialog).toBeVisible();
	const box = await dialog.boundingBox();
	expect(box?.width).toBeGreaterThanOrEqual(374);
	expect(box?.height).toBeGreaterThanOrEqual(800);

	const hScroll = await page.evaluate(
		() => document.documentElement.scrollWidth <= window.innerWidth
	);
	expect(hScroll).toBe(true);
});

test('search dialog respects prefers-reduced-motion', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await page.goto('/', { waitUntil: 'domcontentloaded' });
	await page.getByRole('button', { name: 'Search' }).click();

	const dialog = page.getByRole('dialog');
	await expect(dialog).toBeVisible();
	const animName = await dialog.evaluate((el) => getComputedStyle(el).animationName);
	expect(animName).toBe('none');
});
