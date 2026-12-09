import { expect, test } from '@playwright/test';

test('/components renders new layout primitives', async ({ page }) => {
	const res = await page.goto('/components', { waitUntil: 'domcontentloaded' });
	expect(res?.status()).toBe(200);

	const primitives = page.locator('#primitives');
	await expect(primitives).toBeVisible();
	await expect(primitives.getByRole('heading', { level: 2 })).toContainText('Section');
	await expect(primitives.getByTestId('primitive-prose')).toBeVisible();
	await expect(primitives.getByTestId('primitive-figure').locator('figure img')).toBeVisible();
	await expect(primitives.getByTestId('primitive-feature-list').locator('ul li')).toHaveCount(2);
	await expect(primitives.getByTestId('primitive-link-row').locator('a')).toHaveCount(2);

	const tabsDemo = page.getByTestId('tabs-snippet-demo');
	await expect(tabsDemo).toBeVisible();
	await expect(tabsDemo.getByRole('tabpanel')).toContainText('Overview');
	await tabsDemo.getByRole('tab', { name: 'Tokens' }).click();
	await expect(tabsDemo.getByRole('tabpanel')).toContainText('Tokens');
});
