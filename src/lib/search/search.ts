import type { SearchEntry } from './entries';

export type HighlightRange = {
	start: number;
	end: number;
};

export type SearchResult = {
	entry: SearchEntry;
	score: number;
	matches: HighlightRange[];
};

/** Normalise text: lowercase, strip diacritics, collapse whitespace. */
export function normalise(input: string): string {
	return input
		.normalize('NFD')
		.replace(/[\u0300-\u036f]/g, '')
		.toLowerCase()
		.trim()
		.replace(/\s+/g, ' ');
}

export function tokenise(input: string): string[] {
	const norm = normalise(input);
	return norm ? norm.split(' ') : [];
}

/**
 * Bounded Damerau-Levenshtein distance with maxEdit=1.
 * Returns true if `a` and `b` are within 1 edit (insert, delete, substitute, or adjacent transposition).
 */
export function isWithinOneEdit(a: string, b: string): boolean {
	if (a === b) return true;
	const la = a.length;
	const lb = b.length;
	if (Math.abs(la - lb) > 1) return false;

	if (la === lb) {
		let diffs = 0;
		let first = -1;
		for (let i = 0; i < la; i++) {
			if (a[i] !== b[i]) {
				diffs++;
				if (diffs === 1) first = i;
				else if (diffs === 2) {
					// Adjacent transposition check
					return i === first + 1 && a[first] === b[i] && a[i] === b[first];
				}
			}
		}
		return diffs === 1;
	}

	// Length differs by 1: ensure shorter is `s`, longer is `l`
	const [s, l] = la < lb ? [a, b] : [b, a];
	let i = 0;
	let j = 0;
	let skipped = false;
	while (i < s.length && j < l.length) {
		if (s[i] === l[j]) {
			i++;
			j++;
		} else if (!skipped) {
			skipped = true;
			j++;
		} else {
			return false;
		}
	}
	return true;
}

type NormMap = {
	norm: string;
	starts: number[];
	ends: number[];
};

/** Normalises a title while keeping a character map back to original string indices. */
function buildNormMap(title: string): NormMap {
	let norm = '';
	const starts: number[] = [];
	const ends: number[] = [];
	let prevSpace = true;

	for (let i = 0; i < title.length;) {
		const cp = title.codePointAt(i)!;
		const charLen = cp > 0xffff ? 2 : 1;
		const raw = title.slice(i, i + charLen);
		const stripped = raw
			.normalize('NFD')
			.replace(/[\u0300-\u036f]/g, '')
			.toLowerCase();

		for (const ch of stripped) {
			if (/\s/.test(ch)) {
				if (!prevSpace && norm.length > 0) {
					norm += ' ';
					starts.push(i);
					ends.push(i + charLen);
					prevSpace = true;
				}
			} else {
				norm += ch;
				starts.push(i);
				ends.push(i + charLen);
				prevSpace = false;
			}
		}
		i += charLen;
	}

	if (norm.endsWith(' ')) {
		norm = norm.slice(0, -1);
		starts.pop();
		ends.pop();
	}

	return { norm, starts, ends };
}

function mergeRanges(ranges: HighlightRange[]): HighlightRange[] {
	if (ranges.length <= 1) return ranges;
	const sorted = [...ranges].sort((a, b) => a.start - b.start || a.end - b.end);
	const out: HighlightRange[] = [sorted[0]];
	for (let i = 1; i < sorted.length; i++) {
		const prev = out[out.length - 1];
		const cur = sorted[i];
		if (cur.start <= prev.end) {
			prev.end = Math.max(prev.end, cur.end);
		} else {
			out.push({ ...cur });
		}
	}
	return out;
}

type WordSpan = { word: string; normStart: number; normEnd: number };

function splitWordsWithSpans(norm: string): WordSpan[] {
	const out: WordSpan[] = [];
	let i = 0;
	while (i < norm.length) {
		while (i < norm.length && norm[i] === ' ') i++;
		if (i >= norm.length) break;
		const start = i;
		while (i < norm.length && norm[i] !== ' ') i++;
		out.push({ word: norm.slice(start, i), normStart: start, normEnd: i });
	}
	return out;
}

function mapRange(map: NormMap, normStart: number, normEnd: number): HighlightRange | null {
	if (normStart < 0 || normEnd <= normStart || normEnd > map.norm.length) return null;
	return {
		start: map.starts[normStart],
		end: map.ends[normEnd - 1]
	};
}

export function search(query: string, entries: SearchEntry[], limit = 8): SearchResult[] {
	const normQuery = normalise(query);
	const tokens = normQuery ? normQuery.split(' ') : [];
	if (tokens.length === 0 || limit <= 0) return [];

	const scored: { result: SearchResult; index: number }[] = [];

	for (let index = 0; index < entries.length; index++) {
		const entry = entries[index];
		const titleMap = buildNormMap(entry.title);
		const normTitle = titleMap.norm;
		const titleWords = splitWordsWithSpans(normTitle);
		const normKeywords = entry.keywords.map(normalise).filter(Boolean);
		const keywordWords = normKeywords.flatMap((kw) => kw.split(' '));
		const normSummary = normalise(entry.summary);
		const summaryWords = normSummary ? normSummary.split(' ') : [];

		let score = 0;
		let matchedTokens = 0;
		const rawRanges: HighlightRange[] = [];

		// Whole-query title tiers
		if (normTitle === normQuery) {
			score += 2000;
		} else if (normTitle.startsWith(normQuery)) {
			score += 1200;
			const r = mapRange(titleMap, 0, normQuery.length);
			if (r) rawRanges.push(r);
		}

		for (const token of tokens) {
			let tokenBest = 0;
			let tokenRange: HighlightRange | null = null;

			// 1. Title word prefix or exact word match
			for (const tw of titleWords) {
				if (tw.word === token) {
					if (600 > tokenBest) {
						tokenBest = 600;
						tokenRange = mapRange(titleMap, tw.normStart, tw.normEnd);
					}
				} else if (tw.word.startsWith(token)) {
					if (480 > tokenBest) {
						tokenBest = 480;
						tokenRange = mapRange(titleMap, tw.normStart, tw.normStart + token.length);
					}
				} else {
					const subIdx = tw.word.indexOf(token);
					if (subIdx > 0 && 360 > tokenBest) {
						tokenBest = 360;
						tokenRange = mapRange(
							titleMap,
							tw.normStart + subIdx,
							tw.normStart + subIdx + token.length
						);
					}
				}
			}

			// 2. Keyword match (exact > prefix > substring)
			if (tokenBest < 300) {
				for (const kw of normKeywords) {
					if (kw === token) {
						tokenBest = Math.max(tokenBest, 300);
					} else if (kw.startsWith(token)) {
						tokenBest = Math.max(tokenBest, 260);
					}
				}
				for (const kwWord of keywordWords) {
					if (kwWord === token) {
						tokenBest = Math.max(tokenBest, 280);
					} else if (kwWord.startsWith(token)) {
						tokenBest = Math.max(tokenBest, 240);
					} else if (kwWord.includes(token)) {
						tokenBest = Math.max(tokenBest, 200);
					}
				}
			}

			// 3. Summary match (word prefix > substring)
			if (tokenBest < 150) {
				for (const sw of summaryWords) {
					if (sw === token) {
						tokenBest = Math.max(tokenBest, 150);
					} else if (sw.startsWith(token)) {
						tokenBest = Math.max(tokenBest, 130);
					}
				}
				if (tokenBest < 100 && normSummary.includes(token)) {
					tokenBest = 100;
				}
			}

			// 4. Typo tolerance (1 edit on tokens >= 5 chars)
			if (tokenBest === 0 && token.length >= 5) {
				for (const tw of titleWords) {
					if (tw.word.length >= 4 && isWithinOneEdit(token, tw.word)) {
						if (90 > tokenBest) {
							tokenBest = 90;
							tokenRange = mapRange(titleMap, tw.normStart, tw.normEnd);
						}
					}
				}
				if (tokenBest === 0) {
					for (const kwWord of keywordWords) {
						if (kwWord.length >= 4 && isWithinOneEdit(token, kwWord)) {
							tokenBest = Math.max(tokenBest, 60);
						}
					}
				}
				if (tokenBest === 0) {
					for (const sw of summaryWords) {
						if (sw.length >= 4 && isWithinOneEdit(token, sw)) {
							tokenBest = Math.max(tokenBest, 30);
						}
					}
				}
			}

			if (tokenBest > 0) {
				matchedTokens++;
				score += tokenBest;
				if (tokenRange) rawRanges.push(tokenRange);
			}
		}

		if (matchedTokens === 0) continue;

		// Full title highlight on exact match
		if (normTitle === normQuery && titleMap.norm.length > 0) {
			const full = mapRange(titleMap, 0, titleMap.norm.length);
			if (full) rawRanges.push(full);
		}

		// Multi-token AND bonus so matching all tokens always beats partial credit
		if (tokens.length > 1 && matchedTokens === tokens.length) {
			score += 1000;
		}

		scored.push({
			result: {
				entry,
				score,
				matches: mergeRanges(rawRanges)
			},
			index
		});
	}

	scored.sort((a, b) => b.result.score - a.result.score || a.index - b.index);
	return scored.slice(0, limit).map((item) => item.result);
}
