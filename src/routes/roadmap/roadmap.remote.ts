import { getRequestEvent, query } from '$app/server';
import { loadBoardData } from '#lib/server/board.ts';

/** Remote query for the Mudcrab GitHub Project roadmap board. */
export const getRoadmapBoard = query(async () => {
	const { fetch, platform } = getRequestEvent();
	return loadBoardData(fetch, platform);
});
