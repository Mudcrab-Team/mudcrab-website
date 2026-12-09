import fs from 'node:fs';
import path from 'node:path';
import {
	evaluateBundleBudget,
	type BundleBudgets,
	type BundleMetrics
} from '../src/lib/bundle-budget';

const immutableDir = path.resolve('.svelte-kit/output/client/_app/immutable');
const staticImagesDir = path.resolve('static/images');
const srcDirs = [path.resolve('src/routes'), path.resolve('src/components')];
const budgetsPath = path.resolve('budgets.json');

function walk(dir: string, exts: string[]): string[] {
	if (!fs.existsSync(dir)) return [];
	const out: string[] = [];
	for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
		const full = path.join(dir, entry.name);
		if (entry.isDirectory()) {
			out.push(...walk(full, exts));
		} else if (exts.some((ext) => full.endsWith(ext))) {
			out.push(full);
		}
	}
	return out;
}

function findReferencedImages(): Set<string> {
	const refs = new Set<string>();
	for (const dir of srcDirs) {
		for (const file of walk(dir, ['.svelte', '.ts'])) {
			if (file.endsWith('.test.ts')) continue;
			const content = fs.readFileSync(file, 'utf8');
			for (const match of content.matchAll(
				/\/images\/([a-zA-Z0-9._-]+\.(?:webp|jpg|jpeg|png|avif))/g
			)) {
				refs.add(match[1]);
			}
		}
	}
	return refs;
}

if (!fs.existsSync(immutableDir)) {
	console.error(`Missing build output at ${immutableDir}. Run "bun run build" first.`);
	process.exit(1);
}

const budgets = JSON.parse(fs.readFileSync(budgetsPath, 'utf8')) as BundleBudgets;
const files = walk(immutableDir, ['.js', '.css']);

const metrics: BundleMetrics = {
	totalJsGzBytes: 0,
	maxJsChunkGzBytes: 0,
	maxJsChunkName: '',
	totalCssGzBytes: 0,
	maxImageBytes: 0,
	maxImageName: ''
};

for (const file of files) {
	const gz = Bun.gzipSync(fs.readFileSync(file)).byteLength;
	if (file.endsWith('.js')) {
		metrics.totalJsGzBytes += gz;
		if (gz > metrics.maxJsChunkGzBytes) {
			metrics.maxJsChunkGzBytes = gz;
			metrics.maxJsChunkName = path.relative(immutableDir, file);
		}
	} else if (file.endsWith('.css')) {
		metrics.totalCssGzBytes += gz;
	}
}

for (const name of findReferencedImages()) {
	const full = path.join(staticImagesDir, name);
	if (!fs.existsSync(full)) continue;
	const size = fs.statSync(full).size;
	if (size > (metrics.maxImageBytes ?? 0)) {
		metrics.maxImageBytes = size;
		metrics.maxImageName = name;
	}
}

const result = evaluateBundleBudget(metrics, budgets);

console.log('Bundle size report (gzip):');
console.table(
	result.rows.map((r) => ({
		Metric: r.metric,
		'Actual (KB)': r.actualKB.toFixed(2),
		'Budget (KB)': r.budgetKB.toFixed(2),
		Status: r.passed ? 'PASS' : 'FAIL'
	}))
);

if (!result.passed) {
	console.error('Bundle budget breached.');
	process.exit(1);
}
