import type { PageServerLoad } from './$types';
import { loadBoardData, type BoardData } from '#lib/server/board.ts';
import { prerendered } from '#lib/server/prerendered.ts';

export type { KanbanCard, KanbanColumn } from '#lib/server/board.ts';

export const prerender = false;

export const load: PageServerLoad = ({ fetch, platform, url }) =>
	prerendered<BoardData>(platform, url, '/roadmap/data.json', () => loadBoardData(fetch, platform));
