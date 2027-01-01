import type { RequestHandler } from '@sveltejs/kit';
import {
	DECOMP_MAX_PAYLOAD_BYTES,
	saveDecompToD1,
	timingSafeEqual,
	validateDecompSnapshot
} from '#lib/server/decomp.ts';

export const POST: RequestHandler = async ({ request, platform }) => {
	const db = platform?.env?.DB;
	const expectedToken = platform?.env?.DECOMP_INGEST_TOKEN;
	if (!db || !expectedToken) {
		return Response.json(
			{ ok: false, error: 'Decomp ingest is not configured.' },
			{ status: 503, headers: { 'cache-control': 'no-store' } }
		);
	}

	const authHeader = request.headers.get('authorization') ?? '';
	const match = authHeader.match(/^Bearer\s+(\S+)$/i);
	if (!match || !(await timingSafeEqual(match[1], expectedToken))) {
		return Response.json(
			{ ok: false, error: 'Unauthorized.' },
			{ status: 401, headers: { 'cache-control': 'no-store' } }
		);
	}

	const contentLength = Number(request.headers.get('content-length') ?? '0');
	if (Number.isFinite(contentLength) && contentLength > DECOMP_MAX_PAYLOAD_BYTES) {
		return Response.json(
			{ ok: false, error: 'Payload too large.' },
			{ status: 413, headers: { 'cache-control': 'no-store' } }
		);
	}

	const rawText = await request.text();
	if (new TextEncoder().encode(rawText).byteLength > DECOMP_MAX_PAYLOAD_BYTES) {
		return Response.json(
			{ ok: false, error: 'Payload too large.' },
			{ status: 413, headers: { 'cache-control': 'no-store' } }
		);
	}

	let parsedJson: unknown;
	try {
		parsedJson = JSON.parse(rawText);
	} catch {
		return Response.json(
			{ ok: false, error: 'Invalid JSON body.' },
			{ status: 400, headers: { 'cache-control': 'no-store' } }
		);
	}

	const validated = validateDecompSnapshot(parsedJson);
	if (!validated.ok) {
		return Response.json(
			{ ok: false, error: validated.error },
			{ status: 400, headers: { 'cache-control': 'no-store' } }
		);
	}

	const result = await saveDecompToD1(db, validated.value);
	return Response.json(
		{ ok: true, ...result },
		{ status: 200, headers: { 'cache-control': 'no-store' } }
	);
};

export const fallback: RequestHandler = () =>
	new Response('Method Not Allowed', {
		status: 405,
		headers: {
			Allow: 'POST',
			'cache-control': 'no-store'
		}
	});
