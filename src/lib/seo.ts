export const DEFAULT_OG_IMAGE = '/og/og-default.png';

export interface SeoInput {
	title: string;
	description: string;
	path: string;
	image?: string;
	type?: 'website' | 'article';
}

export interface SeoMeta {
	title: string;
	description: string;
	canonical: string;
	image: string;
	type: 'website' | 'article';
}

export function clampDescription(text: string, max = 160): string {
	const clean = text.replace(/\s+/g, ' ').trim();
	if (clean.length <= max) return clean;
	return `${clean.slice(0, max - 1).trimEnd()}…`;
}

export function joinSiteUrl(path: string, baseUrl = ''): string {
	if (/^https?:\/\//i.test(path)) return path;
	const base = baseUrl.replace(/\/+$/, '');
	const normalizedPath = path.startsWith('/') ? path : `/${path}`;
	return `${base}${normalizedPath}`;
}

export function seo(input: SeoInput, baseUrl = ''): SeoMeta {
	const title = input.title.includes('Mudcrab') ? input.title : `${input.title} · Mudcrab`;
	const description = clampDescription(input.description, 160);
	const canonical = joinSiteUrl(input.path, baseUrl);
	const image = joinSiteUrl(input.image || DEFAULT_OG_IMAGE, baseUrl);
	return {
		title,
		description,
		canonical,
		image,
		type: input.type ?? 'website'
	};
}
