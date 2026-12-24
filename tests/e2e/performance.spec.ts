import { expect, test } from '@playwright/test';

const ROUTES = ['/', '/play', '/modding', '/releases', '/roadmap'] as const;

// Measured baseline across the 5 routes (desktop & mobile on first load):
// Requests: 70-80 (/: 70, /play: 72, /modding: 76, /releases: 77, /roadmap: 80; CI, 2026-12-23)
// Bytes: 789,620-1,370,075 (/: ~1.21 MB, /play: ~0.87 MB, /modding: ~1.04 MB, /releases: ~1.37 MB, /roadmap: ~1.02 MB)
// Thresholds = measured max +15% (ceil(80 * 1.15) = 92 requests; ceil(1_370_075 * 1.15) = 1_575_587 bytes).
const MAX_REQUESTS = 92;
const MAX_TRANSFER_BYTES = 1_575_587;

for (const route of ROUTES) {
	test(`images on ${route} have dimensions, valid alt, and prioritized LCP`, async ({ page }) => {
		await page.goto(route, { waitUntil: 'domcontentloaded' });

		const imgReport = await page.evaluate(() => {
			const imgs = Array.from(document.querySelectorAll('img'));
			return imgs.map((img) => ({
				src: img.getAttribute('src') ?? '',
				width: img.getAttribute('width'),
				height: img.getAttribute('height'),
				alt: img.getAttribute('alt'),
				role: img.getAttribute('role'),
				fetchpriority: img.getAttribute('fetchpriority'),
				loading: img.getAttribute('loading'),
				srcset: img.getAttribute('srcset')
			}));
		});

		expect(imgReport.length).toBeGreaterThan(0);

		for (const img of imgReport) {
			expect(img.width, `missing width on ${img.src}`).toBeTruthy();
			expect(img.height, `missing height on ${img.src}`).toBeTruthy();
			expect(img.alt !== null, `missing alt attribute on ${img.src}`).toBe(true);
			if (img.alt === '') {
				expect(img.role, `empty alt without role=presentation on ${img.src}`).toBe('presentation');
			}
		}

		const lcpImgs = imgReport.filter((img) => img.fetchpriority === 'high');
		expect(lcpImgs.length, `expected hero/LCP image with fetchpriority=high on ${route}`).toBe(1);
		expect(lcpImgs[0].loading, `hero/LCP image must not be lazy on ${route}`).not.toBe('lazy');
		expect(lcpImgs[0].srcset, `hero/LCP image must have srcset on ${route}`).toBeTruthy();
	});

	test(`first load on ${route} stays within resource and byte budgets`, async ({ page }) => {
		let requestCount = 0;
		let totalBytes = 0;

		page.on('response', async (res) => {
			requestCount += 1;
			const cl = res.headers()['content-length'];
			if (cl && /^\d+$/.test(cl)) {
				totalBytes += Number(cl);
				return;
			}
			try {
				const body = await res.body();
				totalBytes += body.byteLength;
			} catch {
				// Ignore responses whose body is unavailable (e.g. redirects or aborted).
			}
		});

		await page.goto(route, { waitUntil: 'networkidle' });

		expect(requestCount, `too many requests on ${route}: ${requestCount}`).toBeLessThanOrEqual(
			MAX_REQUESTS
		);
		expect(totalBytes, `too many bytes on ${route}: ${totalBytes}`).toBeLessThanOrEqual(
			MAX_TRANSFER_BYTES
		);
	});
}
