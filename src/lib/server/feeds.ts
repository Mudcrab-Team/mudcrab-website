export function escapeXml(value: string): string {
	return value
		.replace(/&/g, '&amp;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;')
		.replace(/"/g, '&quot;')
		.replace(/'/g, '&apos;');
}

export function toRfc3339(value: string | number | Date): string {
	const d = value instanceof Date ? value : new Date(value);
	if (Number.isNaN(d.getTime())) {
		return new Date(0).toISOString();
	}
	return d.toISOString();
}

export function buildRobotsTxt(siteUrl: string): string {
	const base = siteUrl.replace(/\/+$/, '');
	return [
		'User-agent: *',
		'Allow: /',
		'Disallow: /components',
		'Disallow: /api/',
		'',
		`Sitemap: ${base}/sitemap.xml`,
		''
	].join('\n');
}

export interface SitemapEntry {
	path: string;
	lastmod?: string;
}

export function buildSitemapXml(siteUrl: string, routes: SitemapEntry[]): string {
	const base = siteUrl.replace(/\/+$/, '');
	const urls = routes
		.map((route) => {
			const loc = `${base}${route.path.startsWith('/') ? route.path : `/${route.path}`}`;
			const lastmodTag = route.lastmod
				? `\n    <lastmod>${escapeXml(toRfc3339(route.lastmod).slice(0, 10))}</lastmod>`
				: '';
			return `  <url>\n    <loc>${escapeXml(loc)}</loc>${lastmodTag}\n  </url>`;
		})
		.join('\n');

	return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
}

export interface AtomEntry {
	id: string;
	title: string;
	url: string;
	updated: string;
	summary?: string;
}

export interface AtomFeedMeta {
	/** Feed path on the site, e.g. `/releases/feed.xml`. */
	path: string;
	/** Path of the human-readable page the feed belongs to, e.g. `/releases`. */
	pagePath: string;
	title: string;
	subtitle: string;
}

const RELEASES_FEED: AtomFeedMeta = {
	path: '/releases/feed.xml',
	pagePath: '/releases',
	title: 'Mudcrab Releases & Changes',
	subtitle: 'Weekly merged changes and releases for the Mudcrab open-source Skyrim engine.'
};

export function buildAtomFeed(
	siteUrl: string,
	entries: AtomEntry[],
	updatedAt: string,
	meta: AtomFeedMeta = RELEASES_FEED
): string {
	const base = siteUrl.replace(/\/+$/, '');
	const feedUpdated = toRfc3339(updatedAt);
	const items = entries
		.map((entry) => {
			const updated = toRfc3339(entry.updated);
			const summaryTag = entry.summary
				? `\n    <summary type="text">${escapeXml(entry.summary)}</summary>`
				: '';
			return [
				'  <entry>',
				`    <id>${escapeXml(entry.id)}</id>`,
				`    <title>${escapeXml(entry.title)}</title>`,
				`    <link href="${escapeXml(entry.url)}" />`,
				`    <updated>${escapeXml(updated)}</updated>${summaryTag}`,
				'  </entry>'
			].join('\n');
		})
		.join('\n');

	const body = items ? `\n${items}\n` : '\n';
	return [
		'<?xml version="1.0" encoding="UTF-8"?>',
		'<feed xmlns="http://www.w3.org/2005/Atom">',
		`  <id>${escapeXml(base)}${meta.path}</id>`,
		`  <title>${escapeXml(meta.title)}</title>`,
		`  <link href="${escapeXml(base)}${meta.path}" rel="self" />`,
		`  <link href="${escapeXml(base)}${meta.pagePath}" />`,
		`  <updated>${escapeXml(feedUpdated)}</updated>`,
		'  <author>',
		'    <name>Mudcrab Team</name>',
		'  </author>',
		`  <subtitle>${escapeXml(meta.subtitle)}</subtitle>${body}</feed>`,
		''
	].join('\n');
}
