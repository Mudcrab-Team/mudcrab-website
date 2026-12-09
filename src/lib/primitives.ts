export type FigureAspect = '21/9' | '16/9' | '4/3' | 'auto';
export type ProseMeasure = 'narrow' | 'wide';

const FIGURE_ASPECT_CLASSES: Record<FigureAspect, string> = {
	'21/9': 'aspect-[21/9] max-sm:min-h-52',
	'16/9': 'aspect-video',
	'4/3': 'aspect-[4/3]',
	auto: 'h-auto'
};

export function headingIdFor(id?: string): string | undefined {
	const trimmed = id?.trim();
	return trimmed ? `${trimmed}-heading` : undefined;
}

export function aspectClassFor(aspect: FigureAspect = '16/9'): string {
	return FIGURE_ASPECT_CLASSES[aspect];
}

export function proseMeasureClass(measure: ProseMeasure = 'narrow'): string {
	return measure === 'wide' ? 'max-w-[76ch]' : 'max-w-[65ch]';
}
