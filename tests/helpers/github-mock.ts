import type { Page } from '@playwright/test';
import snapshot from '../../src/lib/server/changes-snapshot.json' with { type: 'json' };

/**
 * Route-mocks browser-side GitHub API requests with the bundled snapshot data
 * so pages and client fetches are deterministic in tests.
 */
export async function mockGitHubApi(page: Page): Promise<void> {
	await page.route('https://api.github.com/**', async (route) => {
		const url = route.request().url();
		if (url.includes('/releases')) {
			await route.fulfill({
				status: 200,
				contentType: 'application/json',
				body: JSON.stringify([])
			});
			return;
		}
		if (url.includes('/pulls') || url.includes('/commits')) {
			await route.fulfill({
				status: 200,
				contentType: 'application/json',
				body: JSON.stringify(snapshot.changes ?? [])
			});
			return;
		}
		await route.fulfill({
			status: 200,
			contentType: 'application/json',
			body: JSON.stringify({})
		});
	});
}
