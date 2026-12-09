import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

export default defineConfig({
	resolve: {
		alias: {
			$lib: fileURLToPath(new URL('./src/lib', import.meta.url))
		}
	},
	test: {
		environment: 'node',
		include: ['src/**/*.test.ts'],
		coverage: {
			provider: 'v8',
			include: [
				'src/lib/**',
				'src/routes/**/*.server.ts',
				'src/routes/**/+server.ts',
				'src/hooks.server.ts'
			],
			exclude: [
				'src/**/*.test.ts',
				'src/**/*.d.ts',
				'src/**/types.ts',
				'src/**/*.json',
				'src/lib/index.ts',
				'src/lib/assets/**',
				'src/lib/motion.ts'
			],
			reporter: ['text', 'html', 'lcov'],
			reportsDirectory: 'coverage',
			thresholds: {
				statements: 95,
				branches: 87,
				functions: 95,
				lines: 96
			}
		}
	}
});
