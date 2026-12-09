import { defineConfig } from '@playwright/test';

const executablePath = process.env.PW_CHROMIUM || undefined;

export default defineConfig({
	testDir: 'tests/e2e',
	fullyParallel: false,
	workers: 1,
	reporter: [['list'], ['html', { open: 'never' }]],
	use: {
		baseURL: 'http://localhost:4173',
		trace: 'on-first-retry'
	},
	webServer: {
		command: 'bun run build && bunx vite preview --port 4173 --strictPort',
		url: 'http://localhost:4173',
		reuseExistingServer: !process.env.CI,
		timeout: 120_000
	},
	projects: [
		{
			name: 'chromium-desktop',
			use: {
				viewport: { width: 1440, height: 900 },
				...(executablePath ? { launchOptions: { executablePath } } : {})
			}
		},
		{
			name: 'chromium-mobile',
			use: {
				viewport: { width: 375, height: 812 },
				...(executablePath ? { launchOptions: { executablePath } } : {})
			}
		},
		{
			name: 'visual',
			testDir: 'tests/visual',
			snapshotPathTemplate: 'tests/visual/__screenshots__/{projectName}/{arg}-{platform}{ext}',
			use: {
				reducedMotion: 'reduce',
				...(executablePath ? { launchOptions: { executablePath } } : {})
			}
		}
	]
});
