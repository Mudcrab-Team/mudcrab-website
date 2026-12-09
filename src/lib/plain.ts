/**
 * Labels for merged GitHub pull requests. The title shown here is always the author's own title,
 * with its conventional prefix removed. Plain-language summaries live in journal.ts.
 */

export type ChangeKind = 'new' | 'fix' | 'faster' | 'idea' | 'upkeep' | '';

export const kindLabel: Record<ChangeKind, string> = {
	new: 'New',
	fix: 'Fix',
	faster: 'Faster',
	idea: 'Proposal',
	upkeep: 'Upkeep',
	'': 'Change'
};

const kinds: Record<string, ChangeKind> = {
	feat: 'new',
	fix: 'fix',
	perf: 'faster',
	proposal: 'idea'
};
const upkeepWords = [
	'chore',
	'ci',
	'test',
	'testing',
	'tests',
	'build',
	'refactor',
	'docs',
	'style',
	'tooling'
];

/** Areas named in a PR's conventional scope, e.g. feat(engine): ... */
const areas: Record<string, string> = {
	engine: 'Engine',
	converter: 'Converter',
	launcher: 'Launcher',
	mo2: 'Mod Organizer 2',
	shared: 'Shared file formats'
};

/** Display order for area groups; anything else falls into "Other". */
export const areaOrder = [
	'Engine',
	'Converter',
	'Launcher',
	'Mod Organizer 2',
	'Shared file formats',
	'Other'
];

export function describeTitle(raw: string) {
	const m = raw.match(/^([a-z0-9+/ -]+?)(?:\(([^)]*)\))?!?:\s*(.+)$/i);
	const prefix = m ? `${m[1]} ${m[2] ?? ''}`.toLowerCase().split(/[^a-z0-9]+/) : [];
	const rest = m ? m[3] : raw;
	const title = rest.charAt(0).toUpperCase() + rest.slice(1);
	const isUpkeep =
		(!!m && upkeepWords.includes(m[1].toLowerCase())) ||
		/^(governance|contributing|code_of_conduct)\b/i.test(raw);
	const kind: ChangeKind = isUpkeep ? 'upkeep' : (prefix.map((w) => kinds[w]).find(Boolean) ?? '');
	const area = prefix.map((w) => areas[w]).find(Boolean) ?? 'Other';
	return { kind, isUpkeep, title, area };
}
