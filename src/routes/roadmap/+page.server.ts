import type { PageServerLoad } from './$types';
import { loadBoardData, type BoardData } from '$lib/server/board';
import { prerendered } from '$lib/server/prerendered';

export type { KanbanCard, KanbanColumn } from '$lib/server/board';

export const prerender = false;

export const load: PageServerLoad = ({ fetch, platform, url }) =>
	prerendered<BoardData>(platform, url, '/roadmap/data.json', () => loadBoardData(fetch, platform));
