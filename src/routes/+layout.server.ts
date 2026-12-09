import type { LayoutServerLoad } from './$types';
import { resolveSiteOrigin } from '$lib/site';

export const load: LayoutServerLoad = ({ url, platform }) => {
	return {
		origin: resolveSiteOrigin(url.origin, platform?.env?.PUBLIC_SITE_URL)
	};
};
