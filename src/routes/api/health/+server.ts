import type { RequestHandler } from '@sveltejs/kit';

export const GET: RequestHandler = ({ platform }) => {
	const commit = platform?.env?.PUBLIC_COMMIT || 'dev';
	return Response.json(
		{
			status: 'ok',
			time: new Date().toISOString(),
			commit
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
