import { afterEach, describe, expect, it, vi } from 'vitest';
import { tabKeydown } from './tabs';

describe('tabKeydown', () => {
	const ids = ['a', 'b', 'c'] as const;

	afterEach(() => {
		vi.unstubAllGlobals();
	});

	function makeEvent(key: string) {
		return { key, preventDefault: vi.fn() } as unknown as KeyboardEvent;
	}

	it('moves forward on ArrowRight and ArrowDown with wrap-around', () => {
		const focus = vi.fn();
		vi.stubGlobal('document', { getElementById: vi.fn(() => ({ focus })) });
		const select = vi.fn();

		const e1 = makeEvent('ArrowRight');
		tabKeydown(e1, ids, 'a', select, (id) => `tab-${id}`);
		expect(e1.preventDefault).toHaveBeenCalledOnce();
		expect(select).toHaveBeenCalledWith('b');
		expect(focus).toHaveBeenCalledOnce();

		const e2 = makeEvent('ArrowDown');
		tabKeydown(e2, ids, 'c', select, (id) => `tab-${id}`);
		expect(select).toHaveBeenLastCalledWith('a');
	});

	it('moves backward on ArrowLeft and ArrowUp with wrap-around', () => {
		const focus = vi.fn();
		vi.stubGlobal('document', { getElementById: vi.fn(() => ({ focus })) });
		const select = vi.fn();

		tabKeydown(makeEvent('ArrowLeft'), ids, 'a', select, (id) => `tab-${id}`);
		expect(select).toHaveBeenCalledWith('c');

		tabKeydown(makeEvent('ArrowUp'), ids, 'b', select, (id) => `tab-${id}`);
		expect(select).toHaveBeenLastCalledWith('a');
	});

	it('jumps to first/last on Home and End', () => {
		const focus = vi.fn();
		vi.stubGlobal('document', { getElementById: vi.fn(() => ({ focus })) });
		const select = vi.fn();

		tabKeydown(makeEvent('End'), ids, 'a', select, (id) => `tab-${id}`);
		expect(select).toHaveBeenCalledWith('c');

		tabKeydown(makeEvent('Home'), ids, 'c', select, (id) => `tab-${id}`);
		expect(select).toHaveBeenLastCalledWith('a');
	});

	it('ignores unrelated keys', () => {
		const select = vi.fn();
		const e = makeEvent('Enter');
		tabKeydown(e, ids, 'a', select, (id) => `tab-${id}`);
		expect(e.preventDefault).not.toHaveBeenCalled();
		expect(select).not.toHaveBeenCalled();
	});
});
