import { describe, expect, it } from 'vitest';
import { evaluateBundleBudget, type BundleBudgets, type BundleMetrics } from './bundle-budget';

const KB = 1024;

const defaultBudgets: BundleBudgets = {
	totalJsGzKB: 270,
	maxJsChunkGzKB: 120,
	totalCssGzKB: 40
};

describe('evaluateBundleBudget', () => {
	const cases: {
		name: string;
		metrics: BundleMetrics;
		budgets?: BundleBudgets;
		expectedPassed: boolean;
		expectedRowPass: [boolean, boolean, boolean];
	}[] = [
		{
			name: 'all metrics comfortably under budget',
			metrics: {
				totalJsGzBytes: 234 * KB,
				maxJsChunkGzBytes: 31 * KB,
				maxJsChunkName: 'chunk-a.js',
				totalCssGzBytes: 36 * KB
			},
			expectedPassed: true,
			expectedRowPass: [true, true, true]
		},
		{
			name: 'all metrics exactly at budget',
			metrics: {
				totalJsGzBytes: 270 * KB,
				maxJsChunkGzBytes: 120 * KB,
				maxJsChunkName: 'exact.js',
				totalCssGzBytes: 40 * KB
			},
			expectedPassed: true,
			expectedRowPass: [true, true, true]
		},
		{
			name: 'total JS exceeds budget by 0.01 KB',
			metrics: {
				totalJsGzBytes: 270 * KB + 11,
				maxJsChunkGzBytes: 50 * KB,
				maxJsChunkName: 'chunk.js',
				totalCssGzBytes: 30 * KB
			},
			expectedPassed: false,
			expectedRowPass: [false, true, true]
		},
		{
			name: 'largest JS chunk exceeds 120 KB',
			metrics: {
				totalJsGzBytes: 200 * KB,
				maxJsChunkGzBytes: 121 * KB,
				maxJsChunkName: 'huge.js',
				totalCssGzBytes: 25 * KB
			},
			expectedPassed: false,
			expectedRowPass: [true, false, true]
		},
		{
			name: 'total CSS exceeds 40 KB',
			metrics: {
				totalJsGzBytes: 200 * KB,
				maxJsChunkGzBytes: 40 * KB,
				maxJsChunkName: 'small.js',
				totalCssGzBytes: 41 * KB
			},
			expectedPassed: false,
			expectedRowPass: [true, true, false]
		},
		{
			name: 'both JS and CSS exceed budget',
			metrics: {
				totalJsGzBytes: 300 * KB,
				maxJsChunkGzBytes: 150 * KB,
				maxJsChunkName: 'mega.js',
				totalCssGzBytes: 48 * KB
			},
			expectedPassed: false,
			expectedRowPass: [false, false, false]
		},
		{
			name: 'zero-byte empty build passes',
			metrics: {
				totalJsGzBytes: 0,
				maxJsChunkGzBytes: 0,
				maxJsChunkName: '',
				totalCssGzBytes: 0
			},
			expectedPassed: true,
			expectedRowPass: [true, true, true]
		},
		{
			name: 'custom tighter budgets fail current baseline',
			metrics: {
				totalJsGzBytes: 234 * KB,
				maxJsChunkGzBytes: 31 * KB,
				maxJsChunkName: 'app.js',
				totalCssGzBytes: 36 * KB
			},
			budgets: { totalJsGzKB: 200, maxJsChunkGzKB: 30, totalCssGzKB: 35 },
			expectedPassed: false,
			expectedRowPass: [false, false, false]
		},
		{
			name: 'fractional KB rounding stays accurate below budget',
			metrics: {
				totalJsGzBytes: Math.floor(269.99 * KB),
				maxJsChunkGzBytes: Math.floor(119.99 * KB),
				maxJsChunkName: 'edge.js',
				totalCssGzBytes: Math.floor(39.99 * KB)
			},
			expectedPassed: true,
			expectedRowPass: [true, true, true]
		}
	];

	it.each(cases)(
		'$name',
		({ metrics, budgets = defaultBudgets, expectedPassed, expectedRowPass }) => {
			const result = evaluateBundleBudget(metrics, budgets);
			expect(result.passed).toBe(expectedPassed);
			expect(result.rows.map((r) => r.passed)).toEqual(expectedRowPass);
		}
	);

	it.each([
		{ bytes: 232 * KB, budget: 250, expected: true },
		{ bytes: 250 * KB, budget: 250, expected: true },
		{ bytes: 251 * KB, budget: 250, expected: false }
	])('evaluates maxImageKB ($bytes bytes vs $budget KB)', ({ bytes, budget, expected }) => {
		const result = evaluateBundleBudget(
			{
				totalJsGzBytes: 234 * KB,
				maxJsChunkGzBytes: 31 * KB,
				maxJsChunkName: 'app.js',
				totalCssGzBytes: 36 * KB,
				maxImageBytes: bytes,
				maxImageName: 'valley-ruins.jpg'
			},
			{ ...defaultBudgets, maxImageKB: budget }
		);
		expect(result.passed).toBe(expected);
		expect(result.rows).toHaveLength(4);
		expect(result.rows[3].passed).toBe(expected);
	});
});
