/**
 * Plain-language journal entries, written by hand from the pull request descriptions in
 * Mudcrab-Team/mudcrab. Each entry lists the pull requests it covers: a change that no entry
 * covers is shown with its own title instead of being folded into a summary.
 */
export type JournalNote = { text: string; prs: number[] };

/** Keyed by the Monday of the week, then by area. */
export const journal: Record<string, Record<string, JournalNote[]>> = {
	'2026-11-30': {
		Engine: [
			{
				text: 'Distant trees from the original game are now converted, streamed and drawn.',
				prs: [1200]
			},
			{
				text: 'Sun shadows fade out toward the end of their range, and low-detail distant land and objects no longer cast or receive them.',
				prs: [794]
			},
			{
				text: 'Some distant objects now switch to their most detailed distant version where the original game would.',
				prs: [1185]
			},
			{
				text: 'Guessed stand-in values for water height and object size were removed.',
				prs: [1186]
			},
			{
				text: 'For contributors: an optional build shows what makes a frame slow, and automatic overhead screenshots keep their ground shadows.',
				prs: [586, 1178]
			}
		],
		Converter: [
			{
				text: 'A new report shows which game worlds have distant terrain, and gives a reason for each one that does not.',
				prs: [1187]
			},
			{ text: 'The most detailed distant objects are stored more compactly.', prs: [1201] },
			{
				text: 'Distant terrain that Mudcrab builds itself keeps its original colours, matching the ground nearby.',
				prs: [1188]
			}
		],
		Other: [
			{
				text: 'Game worlds that borrow settings from a parent world now inherit its default water and distant terrain, and each uses its own distant-object detail setting.',
				prs: [1181]
			}
		]
	},
	'2026-11-23': {
		Engine: [
			{
				text: 'Nearby lighting moved closer to the original under the Skyrim visual profile.',
				prs: [1103]
			},
			{
				text: "The player's height and eye level now follow the character's race and size.",
				prs: [1137]
			},
			{ text: 'The engine opens its world data in parallel at startup.', prs: [1136] },
			{
				text: 'The engine raises the system limit on open files, which on macOS could stop assets loading at long view distances.',
				prs: [1147]
			}
		],
		Converter: [
			{
				text: 'Converted scripts keep the full length of a list even when some of its slots are empty.',
				prs: [1139]
			}
		]
	}
};

/** A title for each week, shown only while the change it names is listed. */
export const headlines: Record<string, { text: string; pr: number }> = {
	'2026-11-30': { text: 'Trees rise on the far hills', pr: 1200 },
	'2026-11-23': { text: 'Every traveller stands at their own height', pr: 1137 }
};

export function weekOf(iso: string): string {
	const d = new Date(iso);
	d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
	return d.toISOString().slice(0, 10);
}
