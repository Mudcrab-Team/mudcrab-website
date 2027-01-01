import type { RequestHandler } from './$types';
import { loadDecompFromD1 } from '#lib/server/decomp.ts';

export const prerender = false;

export const GET: RequestHandler = async ({ platform }) => {
	const data = await loadDecompFromD1(platform?.env?.DB);
	return Response.json(data, {
		headers: {
			'cache-control': 'public, max-age=300, stale-while-revalidate=600'
		}
	});
};
