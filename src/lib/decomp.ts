import snapshotData from './decomp-snapshot.json';

export type DecompSegment = {
	title: string;
	functions: number;
	accepted: number;
	bytes: number;
	acceptedBytes: number;
};

export type DecompArea = {
	label: string;
	accepted: number;
	functions: number;
	left: number;
};

export type DecompDailyPoint = {
	date: string;
	bytes: number;
	functions: number;
	newBytes: number;
};

export type DecompContributor = {
	rank: number;
	handle: string;
	functions: number;
	bytes: number;
	tier: string;
};

export type DecompSnapshot = {
	repoUrl: string;
	siteUrl: string;
	targetBuildId: string;
	updatedAt: string;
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
};

export const decompSnapshot = snapshotData as DecompSnapshot;

export function formatMB(bytes: number): string {
	return bytes >= 1e6 ? `${(bytes / 1e6).toFixed(2)} MB` : `${(bytes / 1e3).toFixed(1)} KB`;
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
