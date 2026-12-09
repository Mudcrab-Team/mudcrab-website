import { expect, test } from '@playwright/test';

test.describe('PWA & Service Worker', () => {
	test.use({ serviceWorkers: 'allow' });

	test('registers and activates service worker, caches / for offline reload, and falls back to /offline', async ({
		page,
		context
	}) => {
		await page.goto('/', { waitUntil: 'networkidle' });

		const swState = await page.evaluate(async () => {
			if (!('serviceWorker' in navigator)) return { supported: false, active: false };
			const reg = await navigator.serviceWorker.ready;
			return {
				supported: true,
				active: Boolean(reg.active),
				scriptURL: reg.active?.scriptURL ?? ''
			};
		});

		expect(swState.supported).toBe(true);
		expect(swState.active).toBe(true);
		expect(swState.scriptURL).toContain('/service-worker.js');

		// Reload once so the activated SW controls the client and '/' is in runtime cache
		await page.reload({ waitUntil: 'networkidle' });

		// Go offline and reload '/' -> still renders h1
		await context.setOffline(true);
		await page.reload({ waitUntil: 'domcontentloaded' });
		await expect(page.locator('h1')).toBeVisible();

		// Navigate to a not-yet-visited page offline -> /offline fallback
		await page.goto('/modding', { waitUntil: 'domcontentloaded' });
		await expect(page.locator('h1')).toContainText(/offline/i);
		await expect(page.getByRole('button', { name: /try again/i })).toBeVisible();

		await context.setOffline(false);
	});

	test('/api/health and feedback POST bypass the service worker cache', async ({ page }) => {
		await page.goto('/', { waitUntil: 'networkidle' });
		await page.evaluate(async () => {
			await navigator.serviceWorker.ready;
		});
		await page.reload({ waitUntil: 'networkidle' });

		const healthResult = await page.evaluate(async () => {
			const r1 = await fetch('/api/health').then((r) => r.json() as Promise<{ time: string }>);
			await new Promise((r) => setTimeout(r, 25));
			const r2 = await fetch('/api/health').then((r) => r.json() as Promise<{ time: string }>);
			const cachedHealth = await caches.match('/api/health');
			return { t1: r1.time, t2: r2.time, cachedHealth: Boolean(cachedHealth) };
		});

		expect(healthResult.t1).toBeTruthy();
		expect(healthResult.t2).toBeTruthy();
		expect(healthResult.t1).not.toBe(healthResult.t2);
		expect(healthResult.cachedHealth).toBe(false);

		const feedbackCached = await page.evaluate(async () => {
			const form = new FormData();
			form.set('kind', 'bug');
			form.set('summary', 'test');
			await fetch('/feedback', { method: 'POST', body: form });
			const cached = await caches.match('/feedback');
			return Boolean(cached);
		});
		expect(feedbackCached).toBe(false);
	});

	test('manifest.webmanifest is valid JSON and PNG icons have expected IHDR dimensions', async ({
		request
	}) => {
		const res = await request.get('/manifest.webmanifest');
		expect(res.status()).toBe(200);
		const manifest = (await res.json()) as {
			name: string;
			short_name: string;
			display: string;
			background_color: string;
			theme_color: string;
			icons: Array<{ src: string; sizes: string; type: string; purpose?: string }>;
		};

		expect(manifest.name).toBe('Mudcrab');
		expect(manifest.short_name).toBe('Mudcrab');
		expect(manifest.display).toBe('standalone');
		expect(manifest.background_color).toBe('#080c12');
		expect(manifest.theme_color).toBe('#080c12');
		expect(manifest.icons.length).toBeGreaterThanOrEqual(3);

		for (const icon of manifest.icons) {
			const iconRes = await request.get(icon.src);
			expect(iconRes.status()).toBe(200);
			const buf = await iconRes.body();
			// PNG signature + IHDR width (bytes 16..20) & height (bytes 20..24)
			expect(buf.subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0a');
			const width = buf.readUInt32BE(16);
			const height = buf.readUInt32BE(20);
			const [expectedW, expectedH] = icon.sizes.split('x').map(Number);
			expect(width).toBe(expectedW);
			expect(height).toBe(expectedH);
		}
	});

	test('/offline route has noindex and Try again button', async ({ page }) => {
		await page.goto('/offline', { waitUntil: 'domcontentloaded' });
		await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex');
		await expect(page.locator('h1')).toContainText(/offline/i);
		await expect(page.getByRole('button', { name: /try again/i })).toBeVisible();
	});

	test('dev server does not register the service worker', async ({ page }) => {
		let devReachable = false;
		try {
			const probe = await page.request.get('http://localhost:5174/', { timeout: 1500 });
			devReachable = probe.ok();
		} catch {
			devReachable = false;
		}
		test.skip(!devReachable, 'Dev server on :5174 is not running');

		await page.goto('http://localhost:5174/', { waitUntil: 'networkidle' });
		const registrations = await page.evaluate(async () => {
			if (!('serviceWorker' in navigator)) return 0;
			const regs = await navigator.serviceWorker.getRegistrations();
			return regs.length;
		});
		expect(registrations).toBe(0);
	});
});
