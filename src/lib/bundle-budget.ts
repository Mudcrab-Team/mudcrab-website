export type BundleBudgets = {
	totalJsGzKB: number;
	maxJsChunkGzKB: number;
	totalCssGzKB: number;
	maxImageKB?: number;
};

export type BundleMetrics = {
	totalJsGzBytes: number;
	maxJsChunkGzBytes: number;
	maxJsChunkName: string;
	totalCssGzBytes: number;
	maxImageBytes?: number;
	maxImageName?: string;
};

export type BudgetCheckRow = {
	metric: string;
	actualKB: number;
	budgetKB: number;
	passed: boolean;
};

export type BudgetEvaluation = {
	passed: boolean;
	rows: BudgetCheckRow[];
};

export function toKB(bytes: number): number {
	return Math.round((bytes / 1024) * 100) / 100;
}

export function evaluateBundleBudget(
	metrics: BundleMetrics,
	budgets: BundleBudgets
): BudgetEvaluation {
	const totalJsKB = toKB(metrics.totalJsGzBytes);
	const maxJsKB = toKB(metrics.maxJsChunkGzBytes);
	const totalCssKB = toKB(metrics.totalCssGzBytes);

	const rows: BudgetCheckRow[] = [
		{
			metric: 'Total JS (gzip)',
			actualKB: totalJsKB,
			budgetKB: budgets.totalJsGzKB,
			passed: totalJsKB <= budgets.totalJsGzKB
		},
		{
			metric: `Largest JS chunk (${metrics.maxJsChunkName || 'none'})`,
			actualKB: maxJsKB,
			budgetKB: budgets.maxJsChunkGzKB,
			passed: maxJsKB <= budgets.maxJsChunkGzKB
		},
		{
			metric: 'Total CSS (gzip)',
			actualKB: totalCssKB,
			budgetKB: budgets.totalCssGzKB,
			passed: totalCssKB <= budgets.totalCssGzKB
		}
	];

	if (budgets.maxImageKB !== undefined && metrics.maxImageBytes !== undefined) {
		const maxImageKB = toKB(metrics.maxImageBytes);
		rows.push({
			metric: `Largest referenced image (${metrics.maxImageName || 'none'})`,
			actualKB: maxImageKB,
			budgetKB: budgets.maxImageKB,
			passed: maxImageKB <= budgets.maxImageKB
		});
	}

	return {
		passed: rows.every((r) => r.passed),
		rows
	};
}
