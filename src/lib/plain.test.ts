import { describe, expect, it } from 'vitest';
import { areaOrder, describeTitle, kindLabel } from './plain';

describe('describeTitle', () => {
	it('parses conventional feat with known scope', () => {
		expect(describeTitle('feat(engine): draw distant trees')).toEqual({
			kind: 'new',
			isUpkeep: false,
			title: 'Draw distant trees',
			area: 'Engine'
		});
	});

	it('parses fix, perf, and proposal prefixes', () => {
		expect(describeTitle('fix(converter): keep empty slots').kind).toBe('fix');
		expect(describeTitle('perf(mo2): stream archives faster')).toEqual({
			kind: 'faster',
			isUpkeep: false,
			title: 'Stream archives faster',
			area: 'Mod Organizer 2'
		});
		expect(describeTitle('proposal(shared): new mesh header')).toEqual({
			kind: 'idea',
			isUpkeep: false,
			title: 'New mesh header',
			area: 'Shared file formats'
		});
	});

	it('marks upkeep prefixes and governance files', () => {
		for (const prefix of ['chore', 'ci', 'test', 'docs', 'refactor', 'build']) {
			const res = describeTitle(`${prefix}(launcher): update workflow`);
			expect(res.isUpkeep).toBe(true);
			expect(res.kind).toBe('upkeep');
			expect(res.area).toBe('Launcher');
		}
		expect(describeTitle('GOVERNANCE: update maintainers').isUpkeep).toBe(true);
		expect(describeTitle('CONTRIBUTING guide tweaks').isUpkeep).toBe(true);
	});

	it('handles breaking change bang, unknown scope, and plain titles', () => {
		expect(describeTitle('feat(unknown)!: breaking change')).toEqual({
			kind: 'new',
			isUpkeep: false,
			title: 'Breaking change',
			area: 'Other'
		});
		expect(describeTitle('lowercase plain title')).toEqual({
			kind: '',
			isUpkeep: false,
			title: 'Lowercase plain title',
			area: 'Other'
		});
	});

	it('handles empty input without throwing', () => {
		expect(describeTitle('')).toEqual({
			kind: '',
			isUpkeep: false,
			title: '',
			area: 'Other'
		});
	});

	it('exposes labels and area ordering', () => {
		expect(kindLabel.new).toBe('New');
		expect(kindLabel['']).toBe('Change');
		expect(areaOrder).toEqual([
			'Engine',
			'Converter',
			'Launcher',
			'Mod Organizer 2',
			'Shared file formats',
			'Other'
		]);
	});

	it('maps all known areas and handles multi-word scopes', () => {
		expect(describeTitle('feat(engine/renderer): shadows').area).toBe('Engine');
		expect(describeTitle('fix(launcher): open folder').area).toBe('Launcher');
		expect(describeTitle('perf(converter): pack meshes').area).toBe('Converter');
	});

	it('preserves colons inside the title body', () => {
		expect(describeTitle('feat(engine): sky: add clouds').title).toBe('Sky: add clouds');
	});

	it('does not treat upkeep words without colon prefix as upkeep', () => {
		const res = describeTitle('testing the water shader');
		expect(res.isUpkeep).toBe(false);
		expect(res.kind).toBe('');
		expect(res.title).toBe('Testing the water shader');
	});
});
