import { expect, test } from '@playwright/test';

test.describe('Web app manifest', () => {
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
});
