import snapshotData from './decomp-snapshot.json';

export type DecompSegment = {
	title: string;
	functions: number;
	accepted: number;
	bytes: number;
	acceptedBytes: number;
};

export type DecompClassItem = {
	name: string;
	functions: number;
	bytes: number;
};

export type DecompArea = {
	label: string;
	accepted: number;
	functions: number;
	left: number;
	topClasses?: DecompClassItem[];
};

export type DecompDailyPoint = {
	date: string;
	bytes: number;
	functions: number;
	newBytes: number;
	families?: Record<string, number>;
	distinctModels?: number;
};

export type DecompContributor = {
	rank: number;
	handle: string;
	functions: number;
	bytes: number;
	tier: string;
	recent24h?: number;
	recent7d?: number;
};

export type DecompCosts = {
	inputTokens: number;
	outputTokens: number;
	boatHours: number;
	accepted: number;
	avgInputPerFunc: number;
	avgOutputPerFunc: number;
	avgBoatSeconds: number;
	orchestratorIncluded: boolean;
	incompleteRuns: number;
};

export type DecompWorkItem = {
	id: string;
	title: string;
	status: string;
	owner: string;
	acceptance: string;
	issueUrl: string | null;
};

export type DecompMilestone = {
	date: string;
	title: string;
	detail: string;
};

export type DecompSnapshot = {
	repoUrl: string;
	siteUrl: string;
	targetBuildId: string;
	updatedAt: string;
	phase?: string;
	agentPrompt?: string;
	denominator: {
		functions: number;
		bytes: number;
	};
	summary: {
		matchedFunctions: number;
		matchedBytes: number;
		namedFunctions: number;
		mappedFunctions: number;
		remainingFunctions: number;
		remainingBytes: number;
		neitherFunctions: number;
		totalInventoried: number;
	};
	segments: DecompSegment[];
	areas: DecompArea[];
	daily: {
		source: string;
		bytesAxisMax: number;
		functionsAxisMax: number;
		series: DecompDailyPoint[];
	};
	leaderboard: {
		totalContributors: number;
		top: DecompContributor[];
	};
	costs?: DecompCosts | null;
	workItems?: DecompWorkItem[];
	milestones?: DecompMilestone[];
};

/** Stacking order & colorblind-validated palette matching skyrim_decomp/tools/site_charts.py. */
export const MODEL_FAMILIES = [
	{ name: 'Claude', color: '#d9644a' },
	{ name: 'GPT / Codex', color: '#3f86e0' },
	{ name: 'Scripts and tools', color: '#c08c14' },
	{ name: 'Other models', color: '#a97bd0' },
	{ name: 'Contributors (human / unstated)', color: '#2e9a5c' },
	{ name: 'Not reported', color: '#7d807a' }
] as const;

export const decompSnapshot = snapshotData as DecompSnapshot;

export function formatMB(bytes: number): string {
	return bytes >= 1e6 ? `${(bytes / 1e6).toFixed(2)} MB` : `${(bytes / 1e3).toFixed(1)} KB`;
}

export function formatTokens(n: number): string {
	if (n >= 1e6) return `${(n / 1e6).toFixed(1)}M`;
	if (n >= 1e3) return `${(n / 1e3).toFixed(1)}K`;
	return n.toLocaleString('en-US');
}

export function formatPct(part: number, whole: number): string {
	if (whole <= 0) return '0.0%';
	return `${((part / whole) * 100).toFixed(1)}%`;
}

export function formatAxisBytes(bytes: number): string {
	if (bytes <= 0) return '0';
	if (bytes >= 1e6) return `${Number((bytes / 1e6).toFixed(1))} MB`;
	return `${Math.round(bytes / 1e3)} KB`;
}

export function formatAxisCount(n: number): string {
	if (n <= 0) return '0';
	if (n >= 1e3) return `${Number((n / 1e3).toFixed(0))}K`;
	return String(n);
}

const SHORT_MONTHS = [
	'Jan',
	'Feb',
	'Mar',
	'Apr',
	'May',
	'Jun',
	'Jul',
	'Aug',
	'Sep',
	'Oct',
	'Nov',
	'Dec'
] as const;

export function formatShortDate(iso: string): string {
	const [y, m, d] = iso.slice(0, 10).split('-').map(Number);
	if (!y || !m || !d) return iso;
	return `${SHORT_MONTHS[m - 1]} ${d}`;
}

export function formatFullDate(iso: string): string {
	const [y, m, d] = iso.slice(0, 10).split('-').map(Number);
	if (!y || !m || !d) return iso;
	return `${d} ${SHORT_MONTHS[m - 1]} ${y}`;
}
