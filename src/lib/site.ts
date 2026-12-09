/**
 * Resolve the canonical site origin for a request, preferring an explicit
 * `PUBLIC_SITE_URL` override when configured and falling back to the request origin.
 */
export function resolveSiteOrigin(urlOrigin: string, configuredSiteUrl?: string): string {
	const candidate = configuredSiteUrl?.trim();
	const raw = candidate ? candidate : urlOrigin;
	return raw.replace(/\/+$/, '');
}

export const GITHUB_URL = 'https://github.com/Mudcrab-Team/mudcrab';
export const DISCORD_URL = 'https://discord.gg/29GRf8QShH';
export const YOUTUBE_URL = 'https://www.youtube.com/@mudcrab-project';
export const INSTAGRAM_URL = 'https://www.instagram.com/mudcrab.project/';
export const CONTRIBUTING_URL = `${GITHUB_URL}/blob/main/CONTRIBUTING.md`;
export const LEGAL_URL = `${GITHUB_URL}/blob/main/LEGAL.md`;
export const ISSUES_URL = `${GITHUB_URL}/issues`;
export const MODDING_SPECS_URL = `${GITHUB_URL}/tree/main/docs/specs/modding`;
export const CONVERTER_GUIDE_URL = `${GITHUB_URL}/blob/main/docs/guides/converter.md`;
export const ENGINE_GUIDE_URL = `${GITHUB_URL}/blob/main/docs/guides/engine.md`;
export const REQUIREMENTS_URL = `${GITHUB_URL}/blob/main/docs/specs/meta/requirements.md`;
export const ROADMAP_DOCS_URL = `${GITHUB_URL}/blob/main/docs/roadmap/README.md`;
export const ARCHITECTURE_URL = `${GITHUB_URL}/blob/main/docs/specs/engine/architecture.md`;
export const ROADMAP_PHASE_URLS = [
	`${GITHUB_URL}/blob/main/docs/roadmap/01-asset-pipeline.md`,
	`${GITHUB_URL}/blob/main/docs/roadmap/02-core-engine.md`,
	`${GITHUB_URL}/blob/main/docs/roadmap/03-luau-and-ui.md`,
	`${GITHUB_URL}/blob/main/docs/roadmap/04-gameplay-and-physics.md`,
	`${GITHUB_URL}/blob/main/docs/roadmap/05-multiplatform-and-networking.md`
] as const;
