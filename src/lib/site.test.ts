import { describe, expect, it } from 'vitest';
import {
	ARCHITECTURE_URL,
	CONTRIBUTING_URL,
	CONVERTER_GUIDE_URL,
	DISCORD_URL,
	ENGINE_GUIDE_URL,
	GITHUB_URL,
	INSTAGRAM_URL,
	ISSUES_URL,
	LEGAL_URL,
	MODDING_SPECS_URL,
	REQUIREMENTS_URL,
	ROADMAP_DOCS_URL,
	ROADMAP_PHASE_URLS,
	YOUTUBE_URL
} from './site';

describe('site URLs', () => {
	it('defines exact canonical repository and social URLs', () => {
		expect(GITHUB_URL).toBe('https://github.com/Mudcrab-Team/mudcrab');
		expect(DISCORD_URL).toBe('https://discord.gg/29GRf8QShH');
		expect(YOUTUBE_URL).toBe('https://www.youtube.com/@mudcrab-project');
		expect(INSTAGRAM_URL).toBe('https://www.instagram.com/mudcrab.project/');
	});

	it('derives doc and issue URLs from GITHUB_URL', () => {
		for (const url of [
			CONTRIBUTING_URL,
			LEGAL_URL,
			ISSUES_URL,
			MODDING_SPECS_URL,
			CONVERTER_GUIDE_URL,
			ENGINE_GUIDE_URL,
			REQUIREMENTS_URL,
			ROADMAP_DOCS_URL,
			ARCHITECTURE_URL
		]) {
			expect(url.startsWith(`${GITHUB_URL}/`)).toBe(true);
		}
	});

	it('defines all 5 roadmap phase URLs in order', () => {
		expect(ROADMAP_PHASE_URLS).toHaveLength(5);
		expect(ROADMAP_PHASE_URLS[0]).toContain('01-asset-pipeline.md');
		expect(ROADMAP_PHASE_URLS[4]).toContain('05-multiplatform-and-networking.md');
	});
});
