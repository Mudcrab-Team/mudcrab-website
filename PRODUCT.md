# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Primary:** _The Elder Scrolls V: Skyrim Special Edition_ players and modders evaluating Mudcrab, converting their local game install, testing Mod Organizer 2 load orders, and reporting mod or asset compatibility issues.
- **Secondary:** Rust/Bevy contributors and technical observers tracking engine milestones, pull-request progress, and releases.

## Product Purpose

Provide the official web presence, onboarding documentation, release tracker, and compatibility feedback channel for **Mudcrab**, an open-source engine reimplementation for Skyrim Special Edition written in Rust on Bevy. Success means a player or modder can understand what works today, convert their own legally owned install safely without touching original files, test their mod profile, and report issues or follow development without friction.

## Positioning

Unlike modpacks, graphical overhauls, or closed-source wrappers, Mudcrab is a clean-room open-source engine written in Rust on Bevy that converts a user's existing Skyrim Special Edition installation once into modern open formats (glTF, KTX2, Luau, SQLite) while prioritizing 1:1 original gameplay parity first and keeping modern rendering enhancements optional.

## Operating Context

- **Evaluation & setup:** Visitors inspect real engine progress before downloading or building, then follow step-by-step conversion and launch instructions on `/play` or mod-profile instructions on `/modding`.
- **Modding workflow:** Users overlay existing Mod Organizer 2 (MO2) profiles in place against their `Data` folder and repair failed assets without rebuilding the world; non-SKSE mods are supported while SKSE plugin support is deferred post-release.
- **Feedback loop:** Users submit bug reports, general feedback, and mod compatibility reports (with optional `mod_name` and `mod_version`) via `/feedback`, backed by Cloudflare D1 and Turnstile with privacy-preserving rate limiting (no cookies, no raw IP storage).
- **Offline & search:** Visitors can install the site as a PWA, read cached pages offline (`/offline`), and search site content locally via the search dialog.

## Capabilities and Constraints

- **Routes & functions:** `/` (showcase, principles, current capabilities, phase overview), `/play` (install conversion & getting started), `/modding` (MO2 overlay & format support), `/roadmap` (5-phase roadmap & live GitHub progress), `/releases` (GitHub releases & `/releases/feed.xml` RSS), `/feedback` (D1 + Turnstile submission form), `/offline` (PWA fallback), and `/components` (internal component reference).
- **Legal & asset boundary:** Users must supply their own legally owned copy of Skyrim Special Edition; Mudcrab and this website never ship or distribute proprietary game assets.
- **Hosting & cost constraint:** Deployed on Cloudflare Workers free tier (Workers, static assets, Cache API, D1, Turnstile, optional cookieless Cloudflare Web Analytics) with strict bundle-size budgets (`budgets.json`).
- **Evidence constraint:** All showcase media and progress claims must come from real pull-request captures and live or snapshotted GitHub repository data—never fabricated testimonials, benchmarks, or hype.
- **Technical stack (incumbent):** SvelteKit 2 / Svelte 5 (`@sveltejs/adapter-cloudflare`), Tailwind CSS v4, DaisyUI v5, TypeScript, Vite, and a full test pyramid (OXC lint/format, `svelte-check`, Vitest coverage, Playwright E2E, axe-core a11y, visual regression).

## Brand Commitments

- **Name:** Mudcrab (`Mudcrab-Team/mudcrab`).
- **Voice:** Direct, grounded, honest about current phase status and limitations (e.g., Phases 1–2 in acceptance, Phases 3–5 planned; SKSE plugins not yet supported).
- **Official channels:** GitHub (`github.com/Mudcrab-Team/mudcrab`), Discord, YouTube (`@mudcrab-project`), and Instagram (`mudcrab.project`).

## Evidence on Hand

- Real engine screenshots from merged PRs in `static/images/` (e.g., `showcase-02.webp` from PR 1011, `showcase-04.webp` from PR 1110, `showcase-06.webp` from PR 1221).
- Live GitHub API integration and fallback snapshot (`src/lib/server/changes-snapshot.json`) for `/roadmap` and `/releases`.
- Upstream specification and guide links in `src/lib/site.ts` (converter guide, engine guide, modding specs, architecture, 5 roadmap phase docs, `LEGAL.md`, `CONTRIBUTING.md`).
- **Absences not to fabricate:** No user testimonials, third-party press quotes, performance benchmark tables, or SKSE compatibility guarantees exist in the repo.

## Product Principles

1. **1:1 parity before enhancement:** Fidelity to the original Skyrim Special Edition experience comes first; modern Bevy rendering features remain optional mods.
2. **Non-destructive user ownership:** Converting an install leaves the user's original game files untouched, and no proprietary assets are ever hosted or shipped.
3. **Honest current-state clarity:** Clearly separate what works today from what is in acceptance or planned across the five roadmap phases.
4. **Zero-cost, privacy-respecting infrastructure:** Operate within Cloudflare's free tier without tracking cookies, raw IP retention, or bloated client bundles.
5. **Accessible to every visitor:** Maintain full keyboard operability, screen-reader semantics, reflow, and contrast across both themes.

## Accessibility & Inclusion

- **Standard:** WCAG 2.2 AA enforced via `tests/e2e/a11y-deep.spec.ts` (axe-core `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`, `wcag22aa`, `best-practice`).
- **Verified behaviors:** Skip link to `#main`, full Tab navigation with no traps, >= 2px focus indicators, 200%/400% zoom reflow, text-spacing overrides, >= 24×24px target sizes, `prefers-reduced-motion: reduce`, `@media (forced-colors: active)`, `@media (prefers-contrast: more)` (>= 7:1 contrast), and color contrast across both dark (`mudcrab`) and parchment (`mudcrab-light`) themes.
