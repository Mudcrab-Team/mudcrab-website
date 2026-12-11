import type { RequestHandler } from '@sveltejs/kit';
import { loadBoardData } from '#lib/server/board.ts';

// Prerendered: GitHub is contacted once per build and served as a static asset.
export const prerender = true;

export const GET: RequestHandler = async ({ fetch, platform }) =>
	Response.json(await loadBoardData(fetch, platform));
