import { AxeBuilder } from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test.describe('/feedback page', () => {
	test.beforeEach(async ({ page }, testInfo) => {
		const octet = ((testInfo.workerIndex * 37 + testInfo.title.length) % 200) + 10;
		const proj = testInfo.project.name.includes('mobile') ? 2 : 1;
		await page.setExtraHTTPHeaders({ 'cf-connecting-ip': `198.51.${proj}.${octet}` });
	});
	test('loads with one h1, privacy note, no header nav entry, and clean axe scan', async ({
		page
	}) => {
		const res = await page.goto('/feedback', { waitUntil: 'domcontentloaded' });
		expect(res?.status()).toBe(200);
		await expect(page.locator('h1')).toHaveCount(1);
		await expect(page.locator('.privacy-note')).toContainText(/never store your\s+raw IP/i);

		// Must not appear in header nav, must appear in footer
		await expect(page.locator('header nav a[href="/feedback"]')).toHaveCount(0);
		await expect(page.locator('footer a[href="/feedback"]')).toBeVisible();

		const axe = await new AxeBuilder({ page }).analyze();
		expect(axe.violations).toEqual([]);
	});

	test('is linked from /play and /modding', async ({ page }) => {
		await page.goto('/play', { waitUntil: 'domcontentloaded' });
		await expect(page.locator('main a[href="/feedback"]')).toBeVisible();

		await page.goto('/modding', { waitUntil: 'domcontentloaded' });
		await expect(page.locator('main a[href="/feedback"]')).toBeVisible();
	});

	test('has no horizontal overflow on mobile or desktop', async ({ page }) => {
		await page.goto('/feedback', { waitUntil: 'domcontentloaded' });
		const overflow = await page.evaluate(
			() => document.documentElement.scrollWidth > window.innerWidth
		);
		expect(overflow).toBe(false);
	});

	test('shows validation errors with aria-invalid on short/empty submit', async ({ page }) => {
		await page.goto('/feedback', { waitUntil: 'domcontentloaded' });
		await page.fill('#feedback-message', 'short');
		await page.fill('#feedback-contact', 'not valid');
		await page.click('button[type="submit"]');

		await expect(page.locator('#feedback-message')).toHaveAttribute('aria-invalid', 'true');
		await expect(page.locator('#feedback-message-error')).toBeVisible();
		await expect(page.locator('#feedback-contact')).toHaveAttribute('aria-invalid', 'true');
		await expect(page.locator('#feedback-contact-error')).toBeVisible();
	});

	test('reveals mod fields for compatibility report and submits successfully', async ({ page }) => {
		await page.goto('/feedback', { waitUntil: 'domcontentloaded' });

		await expect(page.locator('#feedback-mod-name')).toHaveCount(0);
		await page.click('label[for="feedback-kind-compatibility"]');
		await expect(page.locator('#feedback-mod-name')).toBeVisible();
		await expect(page.locator('#feedback-mod-version')).toBeVisible();

		await page.fill('#feedback-mod-name', 'SkyUI');
		await page.fill('#feedback-mod-version', '5.2SE');
		await page.fill('#feedback-message', 'Inventory menu opens cleanly at 1440p.');
		await page.fill('#feedback-contact', '@skyui_tester');
		await page.click('button[type="submit"]');

		await expect(page.getByText('Report received')).toBeVisible();
	});

	test('supports keyboard-only submission path', async ({ page }) => {
		await page.goto('/feedback', { waitUntil: 'domcontentloaded' });

		await page.locator('#feedback-message').focus();
		await page.keyboard.type('Keyboard navigation test bug report.');
		await page.keyboard.press('Tab'); // contact
		await page.keyboard.type('keyboard@example.com');
		await page.keyboard.press('Tab'); // submit button
		await page.keyboard.press('Enter');

		await expect(page.getByText('Report received')).toBeVisible();
	});

	test('silently accepts honeypot submission with success UI', async ({ page }) => {
		await page.goto('/feedback', { waitUntil: 'domcontentloaded' });
		await page.evaluate(() => {
			const hp = document.getElementById('feedback-website') as HTMLInputElement | null;
			if (hp) hp.value = 'https://spam.example';
		});
		await page.fill('#feedback-message', 'Spammy message with honeypot filled.');
		await page.click('button[type="submit"]');

		await expect(page.getByText('Report received')).toBeVisible();
	});

	test('keyboard tab order skips honeypot field', async ({ page }) => {
		await page.goto('/feedback', { waitUntil: 'domcontentloaded' });
		await page.locator('#feedback-kind-bug').focus();
		for (let i = 0; i < 12; i++) {
			const activeId = await page.evaluate(() => document.activeElement?.id ?? '');
			expect(activeId).not.toBe('feedback-website');
			await page.keyboard.press('Tab');
		}
	});
});
