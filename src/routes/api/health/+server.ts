import { json, type RequestHandler } from '@sveltejs/kit';
import { getCacheAgeSeconds } from '$lib/server/cache';

export const GET: RequestHandler = ({ platform }) => {
	const commit = platform?.env?.PUBLIC_COMMIT || 'dev';
	return json(
		{
			status: 'ok',
			time: new Date().toISOString(),
			commit,
			githubCache: {
				changes: getCacheAgeSeconds('changes'),
				releases: getCacheAgeSeconds('releases'),
				board: getCacheAgeSeconds('board')
			}
		},
		{
			headers: {
				'cache-control': 'no-store'
			}
		}
	);
};

export const fallback: RequestHandler = () => {
	return new Response('Method Not Allowed', {
		status: 405,
		headers: {
			Allow: 'GET',
			'cache-control': 'no-store'
		}
	});
};
