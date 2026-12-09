/** WAI-ARIA tablist keyboard handling: arrow keys, Home and End with roving focus. */
export function tabKeydown<T extends string>(
	event: KeyboardEvent,
	ids: readonly T[],
	current: T,
	select: (id: T) => void,
	tabId: (id: T) => string
) {
	const i = ids.indexOf(current);
	let next = i;
	if (event.key === 'ArrowRight' || event.key === 'ArrowDown') next = (i + 1) % ids.length;
	else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp')
		next = (i - 1 + ids.length) % ids.length;
	else if (event.key === 'Home') next = 0;
	else if (event.key === 'End') next = ids.length - 1;
	else return;
	event.preventDefault();
	select(ids[next]);
	document.getElementById(tabId(ids[next]))?.focus();
}
