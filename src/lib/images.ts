export type ImageDimensions = {
	width: number;
	height: number;
};

/** Intrinsic pixel dimensions for static/images assets (keeps CLS at zero). */
export const IMAGE_DIMENSIONS: Record<string, ImageDimensions> = {
	'/images/feedback-hearth.webp': { width: 1600, height: 900 },
	'/images/hero-mountain.webp': { width: 1600, height: 900 },
	'/images/path-mod.webp': { width: 1200, height: 896 },
	'/images/path-play.webp': { width: 1200, height: 896 },
	'/images/play-hero.webp': { width: 1600, height: 500 },
	'/images/roadmap-journal.webp': { width: 1600, height: 900 },
	'/images/showcase-01.webp': { width: 1600, height: 900 },
	'/images/showcase-02.webp': { width: 1600, height: 900 },
	'/images/showcase-03.webp': { width: 1600, height: 900 },
	'/images/showcase-04.webp': { width: 1600, height: 900 },
	'/images/showcase-05.webp': { width: 1600, height: 900 },
	'/images/showcase-06.webp': { width: 1600, height: 900 },
	'/images/valley.webp': { width: 1600, height: 893 }
};

export const RESPONSIVE_WIDTHS = [640, 960, 1440] as const;

export const RESPONSIVE_IMAGE_BASES = new Set([
	'/images/feedback-hearth.webp',
	'/images/hero-mountain.webp',
	'/images/path-mod.webp',
	'/images/path-play.webp',
	'/images/play-hero.webp',
	'/images/roadmap-journal.webp',
	'/images/showcase-01.webp',
	'/images/showcase-02.webp',
	'/images/showcase-03.webp',
	'/images/showcase-04.webp',
	'/images/showcase-05.webp',
	'/images/showcase-06.webp',
	'/images/valley.webp'
]);

export function imageDimensions(src: string): ImageDimensions | undefined {
	return IMAGE_DIMENSIONS[src];
}

/** Build a responsive WebP srcset for hero/PageHero images that have generated width variants. */
export function buildResponsiveSrcset(
	src: string,
	widths: readonly number[] = RESPONSIVE_WIDTHS
): string | undefined {
	if (!RESPONSIVE_IMAGE_BASES.has(src)) return undefined;
	const dot = src.lastIndexOf('.');
	if (dot === -1) return undefined;
	const stem = src.slice(0, dot);
	const originalDims = IMAGE_DIMENSIONS[src];
	const entries = widths
		.filter((w) => !originalDims || w < originalDims.width)
		.map((w) => `${stem}-${w}.webp ${w}w`);
	if (originalDims && !widths.includes(originalDims.width)) {
		entries.push(`${src} ${originalDims.width}w`);
	}
	return entries.length > 0 ? entries.join(', ') : undefined;
}
