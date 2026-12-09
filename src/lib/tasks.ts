/**
 * Plain-language names for board tasks, written by hand from each issue's description.
 * A task without an entry shows its own title; the original title is always shown too.
 */
export const plainTasks: Record<number, string> = {
	76: 'Let the launcher install and update Mudcrab versions',
	112: 'Start loading the next area before you reach its door',
	113: 'Avoid changes that force a reconversion between major versions',
	155: 'Keep temporary conversion files inside the output folder you choose',
	162: 'List what is still open to finish Phase 1',
	193: 'Control the player from the command line, with screenshots and recordings',
	228: 'A simple one-click launcher, with an optional ready-made MO2 setup',
	264: 'Replace unexplained fixed numbers with researched game data',
	269: 'Keep game data the converter reads but does not yet save',
	272: 'Crafting stations such as forges are missing from the world',
	275: 'Tools that show what makes a frame slow',
	599: 'Include perks in the converted game data',
	633: 'Notice when a game file changes while the converter is reading it',
	653: 'Night should get dark',
	688: 'Report why some game worlds have no distant terrain',
	767: 'Warn when grass, object or lighting data is missing or cut short',
	776: 'Stop sun shadows from shimmering',
	784: 'Match the original sun shadow settings',
	794: 'Fade sun shadows out in the distance',
	823: 'Make grass match the original in a few unusual cases',
	901: 'Draw trees in the distance',
	912: 'Store distant objects more compactly',
	915: 'Show distant objects in more detail where the original game would',
	1016: 'Stop saving made-up water heights and object sizes'
};
