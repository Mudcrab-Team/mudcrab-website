import { describe, expect, it } from 'vitest';
import { SUGGESTED_ENTRY_IDS, searchEntries, type SearchEntry } from './entries';
import { isWithinOneEdit, normalise, search, tokenise } from './search';

const sampleEntries: SearchEntry[] = [
	{
		id: 'exact-title',
		title: 'Install',
		path: '/play',
		anchor: '#install',
		section: 'Play',
		summary: 'Build and run the game.',
		keywords: ['setup']
	},
	{
		id: 'prefix-title',
		title: 'Install and run',
		path: '/play',
		anchor: '#install',
		section: 'Play',
		summary: 'Full steps to build.',
		keywords: ['cargo']
	},
	{
		id: 'word-prefix-title',
		title: 'How to install Mudcrab',
		path: '/play',
		anchor: '#install',
		section: 'Play',
		summary: 'Step by step.',
		keywords: ['guide']
	},
	{
		id: 'keyword-match',
		title: 'Getting started',
		path: '/play',
		anchor: '#install',
		section: 'Play',
		summary: 'Start exploring.',
		keywords: ['install', 'launcher']
	},
	{
		id: 'summary-match',
		title: 'Quickstart',
		path: '/play',
		anchor: '#install',
		section: 'Play',
		summary: 'Covers install steps for new players.',
		keywords: ['start']
	},
	{
		id: 'multi-all',
		title: 'Mod Organizer 2 setup',
		path: '/modding',
		anchor: '#mo2',
		section: 'Modding',
		summary: 'Overlay your Skyrim mod profile.',
		keywords: ['mo2', 'profile']
	},
	{
		id: 'multi-partial',
		title: 'Modding limits',
		path: '/modding',
		anchor: '#limits-heading',
		section: 'Modding',
		summary: 'What formats do not convert.',
		keywords: ['skse']
	},
	{
		id: 'diacritic-entry',
		title: 'Café résumé guide',
		path: '/help' as SearchEntry['path'],
		section: 'Help',
		summary: 'Handling naïve diacritics.',
		keywords: ['über']
	},
	{
		id: 'regex-entry',
		title: 'Flags .*() [test]',
		path: '/play',
		section: 'Play',
		summary: 'Special characters in flags.',
		keywords: ['--help']
	}
];

describe('normalise and tokenise', () => {
	it('lowercases and trims whitespace', () => {
		expect(normalise('  Hello   WORLD  ')).toBe('hello world');
	});

	it('strips diacritics', () => {
		expect(normalise('Café Résumé Naïve')).toBe('cafe resume naive');
	});

	it('tokenises empty and whitespace strings to empty array', () => {
		expect(tokenise('')).toEqual([]);
		expect(tokenise('   \t\n  ')).toEqual([]);
	});

	it('tokenises multi-word query', () => {
		expect(tokenise('  Mod   Organizer  2 ')).toEqual(['mod', 'organizer', '2']);
	});
});

describe('isWithinOneEdit', () => {
	it('accepts identical strings', () => {
		expect(isWithinOneEdit('install', 'install')).toBe(true);
	});

	it('accepts 1 substitution', () => {
		expect(isWithinOneEdit('instell', 'install')).toBe(true);
	});

	it('accepts 1 insertion', () => {
		expect(isWithinOneEdit('instal', 'install')).toBe(true);
	});

	it('accepts 1 deletion', () => {
		expect(isWithinOneEdit('installl', 'install')).toBe(true);
	});

	it('accepts 1 adjacent transposition', () => {
		expect(isWithinOneEdit('instlal', 'install')).toBe(true);
	});

	it('rejects 2 edits', () => {
		expect(isWithinOneEdit('ixstxll', 'install')).toBe(false);
	});

	it('rejects length difference > 1', () => {
		expect(isWithinOneEdit('inst', 'install')).toBe(false);
	});
});

describe('search()', () => {
	it('returns empty array for empty query', () => {
		expect(search('', sampleEntries)).toEqual([]);
	});

	it('returns empty array for whitespace-only query', () => {
		expect(search('   ', sampleEntries)).toEqual([]);
	});

	it('returns empty array when limit <= 0', () => {
		expect(search('install', sampleEntries, 0)).toEqual([]);
	});

	it('ranks exact title > title prefix > title word prefix > keyword > summary', () => {
		const res = search('install', sampleEntries, 10);
		expect(res.map((r) => r.entry.id)).toEqual([
			'exact-title',
			'prefix-title',
			'word-prefix-title',
			'keyword-match',
			'summary-match'
		]);
	});

	it('ranks title prefix above summary match', () => {
		const res = search('instal', sampleEntries, 10);
		const prefixIdx = res.findIndex((r) => r.entry.id === 'prefix-title');
		const summaryIdx = res.findIndex((r) => r.entry.id === 'summary-match');
		expect(prefixIdx).toBeGreaterThanOrEqual(0);
		expect(summaryIdx).toBeGreaterThan(prefixIdx);
	});

	it('respects limit parameter', () => {
		expect(search('install', sampleEntries, 2)).toHaveLength(2);
		expect(search('install', sampleEntries, 3)).toHaveLength(3);
	});

	it('defaults limit to 8', () => {
		const many: SearchEntry[] = Array.from({ length: 12 }, (_, i) => ({
			id: `item-${i}`,
			title: `Install step ${i}`,
			path: '/play',
			section: 'Play',
			summary: 'Step.',
			keywords: ['install']
		}));
		expect(search('install', many)).toHaveLength(8);
	});

	it('matches diacritics agnostically in query and entry', () => {
		const res1 = search('cafe', sampleEntries);
		expect(res1[0]?.entry.id).toBe('diacritic-entry');
		const res2 = search('résumé', sampleEntries);
		expect(res2[0]?.entry.id).toBe('diacritic-entry');
	});

	it('provides accurate highlight ranges on title', () => {
		const res = search('install', sampleEntries, 10);
		const exact = res.find((r) => r.entry.id === 'exact-title')!;
		expect(exact.matches).toEqual([{ start: 0, end: 7 }]);

		const word = res.find((r) => r.entry.id === 'word-prefix-title')!;
		expect(word.matches).toEqual([{ start: 7, end: 14 }]);
		expect(word.entry.title.slice(word.matches[0].start, word.matches[0].end)).toBe('install');
	});

	it('merges overlapping highlight ranges', () => {
		const res = search('install and', sampleEntries, 5);
		const prefix = res.find((r) => r.entry.id === 'prefix-title')!;
		expect(prefix.matches).toEqual([{ start: 0, end: 11 }]);
	});

	it('enforces multi-token AND priority with partial-credit fallback', () => {
		const res = search('modding setup', sampleEntries, 10);
		expect(res[0]?.entry.id).toBe('multi-all');
		expect(res.some((r) => r.entry.id === 'multi-partial')).toBe(true);
	});

	it('supports typo tolerance (1 edit) on tokens >= 5 chars', () => {
		const res = search('instlal', sampleEntries, 10);
		expect(res.length).toBeGreaterThan(0);
		expect(res[0]?.entry.id).toBe('exact-title');
	});

	it('does NOT apply typo tolerance on short tokens (< 5 chars)', () => {
		const res = search('mo9', sampleEntries, 10);
		expect(res).toEqual([]);
	});

	it('handles special regex characters safely without throwing', () => {
		expect(() => search('.*([test', sampleEntries)).not.toThrow();
		const res = search('.*()', sampleEntries);
		expect(res[0]?.entry.id).toBe('regex-entry');
	});

	it('handles long queries without crashing', () => {
		const longQuery = 'install '.repeat(40).trim();
		const res = search(longQuery, sampleEntries);
		expect(res.length).toBeGreaterThan(0);
	});

	it('maintains stable ordering by score then entry order on ties', () => {
		const tied: SearchEntry[] = [
			{
				id: 'first',
				title: 'Alpha guide',
				path: '/play',
				section: 'Play',
				summary: 'First.',
				keywords: ['alpha']
			},
			{
				id: 'second',
				title: 'Alpha guide',
				path: '/modding',
				section: 'Modding',
				summary: 'Second.',
				keywords: ['alpha']
			}
		];
		const res = search('alpha', tied);
		expect(res.map((r) => r.entry.id)).toEqual(['first', 'second']);
	});

	it('covers transposition vs non-adjacent swap, 1-edit boundary at length 5, and substring/summary/keyword tiers', () => {
		// Adjacent transposition vs non-adjacent 2-char difference
		expect(isWithinOneEdit('abcde', 'abdce')).toBe(true);
		expect(isWithinOneEdit('abcde', 'aecdb')).toBe(false);
		expect(isWithinOneEdit('abcde', 'axcye')).toBe(false);
		expect(isWithinOneEdit('abcde', 'abce')).toBe(true);
		expect(isWithinOneEdit('abcde', 'axbycd')).toBe(false);

		// 5-char boundary: typo tolerance applies at length 5, not at length 4
		const entries: SearchEntry[] = [
			{
				id: 'sub-title',
				title: 'Preloader',
				path: '/play',
				section: 'Play',
				summary: 'None',
				keywords: []
			},
			{
				id: 'kw-exact',
				title: 'Unrelated A',
				path: '/play',
				section: 'Play',
				summary: 'None',
				keywords: ['shader']
			},
			{
				id: 'kw-word-sub',
				title: 'Unrelated B',
				path: '/play',
				section: 'Play',
				summary: 'None',
				keywords: ['reshade']
			},
			{
				id: 'sum-match',
				title: 'Unrelated C',
				path: '/play',
				section: 'Play',
				summary: 'Supports shader caches here',
				keywords: []
			}
		];
		const bySub = search('load', entries);
		expect(bySub[0]?.entry.id).toBe('sub-title');
		expect(bySub[0]?.matches).toEqual([{ start: 3, end: 7 }]);

		const byTypo5 = search('shadr', entries);
		expect(byTypo5.some((r) => r.entry.id === 'kw-exact')).toBe(true);
		expect(search('loadx', entries)).toEqual([]);

		const ranked = search('shader', entries);
		expect(ranked.map((r) => r.entry.id)).toEqual(['kw-exact', 'sum-match']);
		const kwSub = search('shad', entries);
		expect(kwSub.some((r) => r.entry.id === 'kw-word-sub')).toBe(true);
	});
});

describe('searchEntries integrity', () => {
	const validPaths = new Set(['/', '/play', '/modding', '/releases', '/roadmap', '/feedback']);
	const validSections = new Set(['Home', 'Play', 'Modding', 'Releases', 'Roadmap', 'Help']);

	it('has at least 35 entries', () => {
		expect(searchEntries.length).toBeGreaterThanOrEqual(35);
	});

	it('has unique ids', () => {
		const ids = searchEntries.map((e) => e.id);
		expect(new Set(ids).size).toBe(ids.length);
	});

	it('has valid paths and sections', () => {
		for (const entry of searchEntries) {
			expect(validPaths.has(entry.path)).toBe(true);
			expect(validSections.has(entry.section)).toBe(true);
			expect(
				entry.anchor === undefined || (entry.anchor.startsWith('#') && entry.anchor.length > 1)
			).toBe(true);
		}
	});

	it('has summaries <= 140 chars and non-empty', () => {
		for (const entry of searchEntries) {
			expect(entry.summary.trim().length).toBeGreaterThan(0);
			expect(entry.summary.length).toBeLessThanOrEqual(140);
		}
	});

	it('has non-empty keywords for every entry', () => {
		for (const entry of searchEntries) {
			expect(entry.keywords.length).toBeGreaterThan(0);
			for (const kw of entry.keywords) {
				expect(kw.trim().length).toBeGreaterThan(0);
			}
		}
	});

	it('includes all SUGGESTED_ENTRY_IDS', () => {
		const idSet = new Set(searchEntries.map((e) => e.id));
		for (const id of SUGGESTED_ENTRY_IDS) {
			expect(idSet.has(id)).toBe(true);
		}
	});

	it('finds real entries for key user queries', () => {
		expect(search('mo2', searchEntries)[0]?.entry.path).toBe('/modding');
		expect(search('noclip', searchEntries)[0]?.entry.path).toBe('/play');
		expect(search('atom feed', searchEntries)[0]?.entry.path).toBe('/releases');
		expect(search('feedback', searchEntries)[0]?.entry.path).toBe('/feedback');
	});
});
