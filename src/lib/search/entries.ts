export type SearchSection = 'Home' | 'Play' | 'Modding' | 'Releases' | 'Roadmap' | 'Help';

export type SearchEntry = {
	id: string;
	title: string;
	path: '/' | '/play' | '/modding' | '/releases' | '/roadmap' | '/feedback';
	anchor?: `#${string}`;
	section: SearchSection;
	summary: string;
	keywords: string[];
};

export const SUGGESTED_ENTRY_IDS = [
	'play-install',
	'modding-mo2',
	'roadmap-phases',
	'releases-journal',
	'help-feedback'
] as const;

export const searchEntries: SearchEntry[] = [
	// Home
	{
		id: 'home-showcase',
		title: 'Engine showcase',
		path: '/',
		anchor: '#engine',
		section: 'Home',
		summary: 'Real frames rendered by the Mudcrab Bevy engine from merged pull requests.',
		keywords: ['screenshots', 'showcase', 'bevy', 'whiterun', 'render', 'frames']
	},
	{
		id: 'home-status',
		title: 'What you can do today',
		path: '/',
		anchor: '#status',
		section: 'Home',
		summary:
			'Convert an install, walk the open world, pass load doors, and overlay an MO2 profile.',
		keywords: ['status', 'walk', 'doors', 'gltf', 'ktx2', 'luau', 'sqlite', 'today']
	},
	{
		id: 'home-guides',
		title: 'Choose your path',
		path: '/',
		anchor: '#guides',
		section: 'Home',
		summary:
			'Start with a Skyrim install or synthetic test data, or bring a Mod Organizer 2 load order.',
		keywords: ['path', 'start', 'synthetic', 'load order', 'mo2', 'play']
	},
	{
		id: 'home-road',
		title: 'The road ahead',
		path: '/',
		anchor: '#road',
		section: 'Home',
		summary: 'Overview of the five development phases from asset conversion to co-op and VR.',
		keywords: ['phases', 'waystones', 'plan', 'vr', 'coop', 'ray tracing']
	},
	{
		id: 'home-principles',
		title: 'Parity first',
		path: '/',
		anchor: '#principles',
		section: 'Home',
		summary:
			'Full 1:1 Skyrim parity, optional renderer enhancements, and mod support without SKSE.',
		keywords: ['parity', 'principles', 'skse', 'optional', 'mods', 'ray tracing']
	},
	{
		id: 'home-community',
		title: 'Built in the open',
		path: '/',
		anchor: '#community',
		section: 'Home',
		summary:
			'Contribute converter fixes, rendering, tests, or docs using synthetic data and Discord.',
		keywords: ['community', 'contribute', 'discord', 'github', 'youtube', 'instagram']
	},

	// Play
	{
		id: 'play-install',
		title: 'Install and run',
		path: '/play',
		anchor: '#install',
		section: 'Play',
		summary: 'Build Mudcrab from source with Cargo, run the launcher, and convert your game once.',
		keywords: ['install', 'build', 'cargo', 'launcher', 'convert', 'setup', 'guide']
	},
	{
		id: 'play-prerequisites',
		title: 'Prerequisites and build requirements',
		path: '/play',
		anchor: '#install',
		section: 'Play',
		summary:
			'Requires Skyrim SE, Git, Rust toolchain, C/C++ compiler, Vulkan/DX12/Metal GPU, and 20-30 GB.',
		keywords: ['requirements', 'rustup', 'git', 'compiler', 'vulkan', 'disk', 'linux', 'devenv']
	},
	{
		id: 'play-synthetic',
		title: 'Play with synthetic test data',
		path: '/play',
		anchor: '#install',
		section: 'Play',
		summary:
			'Generate and convert a dummy-content test world without owning Skyrim, then run with --worldspace 1.',
		keywords: ['synthetic', 'dummy-content', 'test world', 'no skyrim', '--worldspace 1']
	},
	{
		id: 'play-direct-engine',
		title: 'Skip the launcher (direct engine)',
		path: '/play',
		anchor: '#install',
		section: 'Play',
		summary:
			'Run the engine binary directly on modern_assets with --assets, --worldspace, and --grid-x/--grid-y.',
		keywords: ['skip launcher', 'direct', '--assets', 'modern_assets', 'cargo run', 'engine']
	},
	{
		id: 'play-controls',
		title: 'In the world (controls & flags)',
		path: '/play',
		anchor: '#controls',
		section: 'Play',
		summary:
			'Walk in first person, press V or run tcl for noclip, and pass worldspace, grid, or INI flags.',
		keywords: ['controls', 'walking', 'noclip', 'tcl', 'v key', 'first person']
	},
	{
		id: 'play-flag-worldspace',
		title: 'Engine flag: --worldspace and --grid-x / --grid-y',
		path: '/play',
		anchor: '#controls',
		section: 'Play',
		summary:
			'Start in another worldspace (default Tamriel 60, synthetic 1) or exterior cell coordinates.',
		keywords: ['--worldspace', '--grid-x', '--grid-y', 'tamriel', 'cell', 'spawn']
	},
	{
		id: 'play-flag-ini',
		title: 'Engine flag: --ini and --help',
		path: '/play',
		anchor: '#controls',
		section: 'Play',
		summary: 'Read view distance settings from your Skyrim INI file or list every engine option.',
		keywords: ['--ini', '--help', 'uGridsToLoad', 'distant terrain', 'settings', 'flags']
	},
	{
		id: 'play-trouble',
		title: 'Troubleshooting',
		path: '/play',
		anchor: '#trouble',
		section: 'Play',
		summary:
			'Answers for launcher detection, noclip startup, debug build speed, GPU encoding, and repairs.',
		keywords: ['troubleshooting', 'faq', 'fixes', 'issues', 'help', 'errors']
	},
	{
		id: 'play-trouble-not-found',
		title: 'Launcher did not find my Skyrim install',
		path: '/play',
		anchor: '#trouble',
		section: 'Play',
		summary:
			'Automatic detection covers Steam; for other installs drop your Skyrim Data folder onto the window.',
		keywords: ['steam', 'data folder', 'drag and drop', 'not found', 'launcher']
	},
	{
		id: 'play-trouble-noclip',
		title: 'Engine started in noclip instead of walking',
		path: '/play',
		anchor: '#trouble',
		section: 'Play',
		summary: 'The engine waits 30s for ground to load; press V or run tcl to retry walking.',
		keywords: ['noclip', 'flying', 'tcl', 'ground', 'stuck', 'walking']
	},
	{
		id: 'play-trouble-slow-debug',
		title: 'Slow debug builds (--profile quick)',
		path: '/play',
		anchor: '#trouble',
		section: 'Play',
		summary:
			'Use cargo build --profile quick --bin engine for ~40s builds, or --release for benchmarks.',
		keywords: ['--profile quick', '--release', 'slow', 'debug', 'compile', 'build']
	},
	{
		id: 'play-trouble-gpu-encoder',
		title: 'Faster texture conversion (--texture-encoder gpu)',
		path: '/play',
		anchor: '#trouble',
		section: 'Play',
		summary: 'Pass --texture-encoder gpu to the converter to encode textures on your GPU.',
		keywords: ['--texture-encoder', 'gpu', 'conversion', 'faster', 'ktx2', 'textures']
	},
	{
		id: 'play-trouble-repair',
		title: 'A few assets failed to convert',
		path: '/play',
		anchor: '#trouble',
		section: 'Play',
		summary:
			'Run converter repair-failed to re-convert only failed files without rebuilding the pack.',
		keywords: ['failed', 'repair-failed', 'rollback', 'preview', 'assets']
	},

	// Modding
	{
		id: 'modding-compatibility',
		title: 'What converts',
		path: '/modding',
		anchor: '#compatibility',
		section: 'Modding',
		summary:
			'Plugins (.esm/.esp/.esl), archives (.bsa/.ba2), .nif models to glTF 2.0, and .dds to KTX2.',
		keywords: [
			'converts',
			'formats',
			'esm',
			'esp',
			'esl',
			'bsa',
			'ba2',
			'nif',
			'dds',
			'gltf',
			'ktx2'
		]
	},
	{
		id: 'modding-pipeline',
		title: 'Conversion pipeline',
		path: '/modding',
		anchor: '#compatibility',
		section: 'Modding',
		summary:
			'Reads Skyrim Data and MO2 in place, converts offline incrementally into an asset pack for Bevy.',
		keywords: ['pipeline', 'converter', 'asset pack', 'incremental', 'bevy']
	},
	{
		id: 'modding-limits',
		title: 'Limits and gaps',
		path: '/modding',
		anchor: '#limits-heading',
		section: 'Modding',
		summary:
			'Papyrus scripts (.pex) translate to Luau but do not run yet; menus and SKSE are not supported.',
		keywords: [
			'limits',
			'gaps',
			'pex',
			'hkx',
			'swf',
			'gfx',
			'skse',
			'papyrus',
			'luau',
			'animations'
		]
	},
	{
		id: 'modding-mo2',
		title: 'Mod Organizer 2 (MO2) setup',
		path: '/modding',
		anchor: '#mo2',
		section: 'Modding',
		summary:
			'Overlay an MO2 profile in place using the launcher or --mo2-instance and --mo2-profile flags.',
		keywords: [
			'mo2',
			'mod organizer 2',
			'--mo2-instance',
			'--mo2-profile',
			'ModOrganizer.ini',
			'profile'
		]
	},
	{
		id: 'modding-glossary',
		title: 'Modding glossary',
		path: '/modding',
		anchor: '#mo2',
		section: 'Modding',
		summary:
			'Plain-word definitions for Plugin, Archive, 3D model/texture, LOD, Load order, MO2, Luau, and SKSE.',
		keywords: ['glossary', 'terms', 'lod', 'load order', 'papyrus', 'luau', 'plugin', 'archive']
	},
	{
		id: 'modding-repair',
		title: 'Repair failed files (repair-failed & check)',
		path: '/modding',
		anchor: '#repair',
		section: 'Modding',
		summary:
			'Validate with check modern_assets --full, preview with repair-failed, and publish with --apply.',
		keywords: ['repair-failed', '--apply', 'check', '--full', 'repair-report.json', 'rollback']
	},
	{
		id: 'modding-phase3',
		title: 'Coming in Phase 3 (Luau & menus)',
		path: '/modding',
		anchor: '#repair',
		section: 'Modding',
		summary:
			'Planned sandboxed Luau scripting with live reload, async web requests, and native Bevy menus.',
		keywords: ['phase 3', 'luau', 'sandbox', 'menus', 'scripting', 'live reload']
	},

	// Releases
	{
		id: 'releases-latest',
		title: 'Latest release',
		path: '/releases',
		anchor: '#follow',
		section: 'Releases',
		summary: 'Tagged versions published on GitHub with downloadable release assets when available.',
		keywords: ['latest', 'release', 'version', 'download', 'tags', 'github']
	},
	{
		id: 'releases-journal',
		title: 'The journal (weekly changes)',
		path: '/releases',
		anchor: '#changes',
		section: 'Releases',
		summary:
			'Plain-word weekly summary of merged pull requests, grouped by area with developers notes.',
		keywords: ['journal', 'changelog', 'weekly', 'changes', 'pull requests', 'developers notes']
	},
	{
		id: 'releases-follow',
		title: 'How to follow releases (Atom feed)',
		path: '/releases',
		anchor: '#follow',
		section: 'Releases',
		summary:
			'Watch GitHub releases, subscribe to the Atom feed at /releases/feed.xml, or join Discord.',
		keywords: ['follow', 'atom', 'rss', 'feed', 'subscribe', 'watch', 'discord']
	},

	// Roadmap
	{
		id: 'roadmap-phases',
		title: 'Quest journal (5 development phases)',
		path: '/roadmap',
		anchor: '#phases',
		section: 'Roadmap',
		summary:
			'Five phases from asset conversion and core renderer to scripting, gameplay, ray tracing, and VR.',
		keywords: ['roadmap', 'quest journal', 'phases', 'milestones', 'plan']
	},
	{
		id: 'roadmap-phase1',
		title: 'Phase 1: Asset modernization pipeline',
		path: '/roadmap',
		anchor: '#phases',
		section: 'Roadmap',
		summary:
			'Built and in testing: convert plugins, archives, models, textures, and scripts for the engine.',
		keywords: ['phase 1', 'asset', 'conversion', 'issue 162', 'testing']
	},
	{
		id: 'roadmap-phase2',
		title: 'Phase 2: Core engine runtime and renderer',
		path: '/roadmap',
		anchor: '#phases',
		section: 'Roadmap',
		summary:
			'Built and in testing: stream exterior and interior cells on Bevy with batched indirect draws.',
		keywords: ['phase 2', 'engine', 'renderer', 'bevy', 'cells', 'streaming']
	},
	{
		id: 'roadmap-phase3',
		title: 'Phase 3: Scripting, menus and launcher',
		path: '/roadmap',
		anchor: '#phases',
		section: 'Roadmap',
		summary:
			'Planned: isolated Luau script sandbox, native Bevy menus, editor types, and setup wizard.',
		keywords: ['phase 3', 'scripting', 'menus', 'launcher', 'wizard', 'luau']
	},
	{
		id: 'roadmap-phase4',
		title: 'Phase 4: Gameplay, physics and persistence',
		path: '/roadmap',
		anchor: '#phases',
		section: 'Roadmap',
		summary:
			'Planned: full Rapier 3D physics, animation blending, combat, AI, and sub-second save snapshots.',
		keywords: ['phase 4', 'gameplay', 'physics', 'rapier', 'combat', 'saves', 'ai']
	},
	{
		id: 'roadmap-phase5',
		title: 'Phase 5: Ray tracing, multiplatform and co-op',
		path: '/roadmap',
		anchor: '#phases',
		section: 'Roadmap',
		summary:
			'Planned: ray-traced GI, DLSS 3/FSR 3, co-op multiplayer, WebAssembly, Android, and OpenXR VR.',
		keywords: ['phase 5', 'ray tracing', 'coop', 'vr', 'openxr', 'android', 'wasm', 'dlss', 'fsr']
	},
	{
		id: 'roadmap-board',
		title: 'Current work (live GitHub board)',
		path: '/roadmap',
		anchor: '#board',
		section: 'Roadmap',
		summary:
			'Search and filter open, done, and chore tasks synced from the Mudcrab GitHub project board.',
		keywords: ['board', 'tasks', 'open', 'done', 'chores', 'search tasks', 'github']
	},

	// Help / Feedback
	{
		id: 'help-feedback',
		title: 'Send feedback or compatibility report',
		path: '/feedback',
		anchor: '#feedback-form',
		section: 'Help',
		summary: 'Report a bug, share how a Skyrim mod behaves in Mudcrab, or suggest an improvement.',
		keywords: ['feedback', 'bug report', 'compatibility', 'mod report', 'contact', 'support']
	}
];
