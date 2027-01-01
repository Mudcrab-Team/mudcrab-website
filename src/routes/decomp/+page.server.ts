import type { PageServerLoad } from './$types';
import { loadDecompFromD1 } from '#lib/server/decomp.ts';

export const prerender = false;

export const load: PageServerLoad = async ({ platform }) => loadDecompFromD1(platform?.env?.DB);
