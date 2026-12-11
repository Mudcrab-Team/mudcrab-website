# sv

Everything you need to build a Svelte project, powered by [`sv`](https://github.com/sveltejs/cli).

## Creating a project

If you're seeing this, you've probably already done this step. Congrats!

```sh
# create a new project
npx sv create my-app
```

To recreate this project with the same configuration:

```sh
# recreate this project
npx sv@0.17.1 create --template minimal --types ts --add prettier tailwindcss="plugins:typography,forms" sveltekit-adapter="adapter:netlify" --no-install .
```

## Developing

Once you've created a project and installed dependencies with `npm install` (or `pnpm install` or `yarn`), start a development server:

```sh
npm run dev

# or start the server and open the app in a new browser tab
npm run dev -- --open
```

## Building

To create a production version of your app:

```sh
npm run build
```

You can preview the production build with `npm run preview`.

## Deploy to Cloudflare (free plan)

1. Authenticate with Cloudflare:
   ```sh
   bunx wrangler login
   ```
2. Build and deploy the Worker + static assets:
   ```sh
   bun run deploy
   ```
3. (Optional) Set a GitHub personal access token as a Wrangler secret so `/releases` and `/roadmap` avoid shared-IP unauthenticated rate limits:
   ```sh
   bunx wrangler secret put GITHUB_TOKEN
   ```
4. (Optional) Override the canonical origin (`PUBLIC_SITE_URL`) if serving behind a custom domain with a different upstream origin.
5. (Optional) Enable cookieless, free Cloudflare Web Analytics: in the Cloudflare dashboard go to **Web Analytics**, add your site, copy the site token, and set `PUBLIC_CF_ANALYTICS_TOKEN`. When unset, no beacon script or external analytics request is emitted.

Free-tier limits (as of Dec 2026, verify at developers.cloudflare.com):

- Workers: 100,000 requests/day (as of Dec 2026, verify at developers.cloudflare.com)
- Workers CPU: 10 ms CPU time per request (as of Dec 2026, verify at developers.cloudflare.com)
- Static assets: free (as of Dec 2026, verify at developers.cloudflare.com)
- Cache API (`caches.default`): free (as of Dec 2026, verify at developers.cloudflare.com)

## Feedback form (optional): D1 + Turnstile on the free plan

The `/feedback` page works locally with no Cloudflare account (in dev mode, submissions use an in-memory store and Turnstile verification is skipped when `TURNSTILE_SECRET` is unset). In production, it uses Cloudflare D1 and Turnstile:

1. Create the D1 database and copy the returned `database_id` into `wrangler.jsonc` under `d1_databases`:
   ```sh
   bunx wrangler d1 create mudcrab-feedback
   ```
2. Apply the schema migration (local first to test, then `--remote` for production):
   ```sh
   bunx wrangler d1 migrations apply mudcrab-feedback --local
   bunx wrangler d1 migrations apply mudcrab-feedback --remote
   ```
3. Create a Turnstile widget in the Cloudflare dashboard (Widget Mode: Managed or Non-interactive) and set the secrets/vars:
   ```sh
   bunx wrangler secret put TURNSTILE_SECRET
   bunx wrangler secret put FEEDBACK_SALT
   ```
   Set `PUBLIC_TURNSTILE_SITEKEY` in your Cloudflare Workers environment variables (or `.env` locally). For local testing with Turnstile enabled, use Cloudflare's documented dummy test keys (verify at developers.cloudflare.com/turnstile/troubleshooting/testing): sitekey `1x00000000000000000000AA` (always passes) and secret `1x0000000000000000000000000000000AA`.
4. Read stored submissions:
   ```sh
   bunx wrangler d1 execute mudcrab-feedback --remote --command "SELECT id, created_at, kind, message, contact, mod_name, mod_version FROM feedback ORDER BY id DESC LIMIT 20;"
   ```

Privacy: the form stores only the fields the user submits (`kind`, `message`, optional `contact`, and optional `mod_name`/`mod_version` for compatibility reports). Raw IP addresses and user agents are never stored; a daily-salted SHA-256 hash of the IP is stored solely for hourly rate limiting and cleared after 24 hours. No cookies are set.

Free-tier limits (verify at developers.cloudflare.com):

- D1: 5 million rows read/day, 100,000 rows written/day, 5 GB storage (verify at developers.cloudflare.com)
- Turnstile: unlimited verifications on the free plan (verify at developers.cloudflare.com)

## Data freshness

`/releases/data.json` and `/roadmap/data.json` are prerendered: GitHub is contacted once per build, never per visit. The `/releases` and `/roadmap` pages and `releases/feed.xml` render per request (so canonical URLs use the real origin) and read those files from the static assets binding in a few milliseconds. A build whose GitHub fetch fails errors out, so the previous deploy stays live. Data is as fresh as the last deploy; re-run `bun run deploy` (or schedule it) to refresh. Builds need `GITHUB_TOKEN` in the environment (CI passes `github.token`); without one, GitHub's unauthenticated rate limit can make the build fail, which keeps the previous deploy. In dev there is no assets binding, so pages fetch GitHub directly.

## Web app manifest

The site ships a web app manifest (`static/manifest.webmanifest`, icons in `static/icons/`). There is no service worker and no application-level cache: pages are fast because they render server-side from a small payload, and live GitHub data is fetched directly with a short timeout.

## Test pyramid

Run the full quality gate sequentially with `bun run test:all` (runs `lint`, `format:check`, `check`, `test:coverage`, `build`, `size`, and `test:e2e`, failing fast on any error):

| Layer                              | Command                                | What it protects                                                                                                                | Measured time |
| ---------------------------------- | -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- | ------------- |
| Static lint & format               | `bun run lint && bun run format:check` | TypeScript/import correctness, test hygiene (`no-focused-tests`, `no-disabled-tests`, `no-console` in tests), OXC formatting    | ~0.5s         |
| Type & schema check                | `bun run check`                        | Wrangler env bindings, SvelteKit routes, Svelte 5 types                                                                         | ~5s           |
| Unit & integration + coverage      | `bun run test:coverage`                | Pure logic (`src/lib/*`), server endpoints/loaders, CSP/headers, D1/Turnstile/SW mocks, V8 coverage thresholds                  | ~0.7s         |
| Build & bundle budget              | `bun run build && bun run size`        | Production SSR bundle, gzipped JS/CSS/image size budgets                                                                        | ~6s           |
| End-to-end & accessibility         | `bun run test:e2e`                     | 5 main routes + `/feedback` on desktop (`1440×900`) and mobile (`375×812`), axe-core a11y, keyboard/PWA/search flows            | ~72s          |
| Visual regression (advisory in CI) | `bun run test:visual`                  | 14 full-page capped PNGs (`tests/visual/__screenshots__/visual/`), `toHaveScreenshot` with mocked GitHub API and reduced motion | ~23s          |
| Mutation testing (on demand)       | `bun run test:mutation`                | Stryker mutant killing on `search.ts`, `strategy.ts`, `feedback.ts`, `seo.ts` (`concurrency: 2`)                                | ~43s          |

## Accessibility

Deep WCAG 2.2 AA verification lives in `tests/e2e/a11y-deep.spec.ts` and runs across desktop (`1440×900`) and mobile (`375×812`) on all 5 main routes, `/feedback`, the open search dialog, and the 404 page:

- **Keyboard & focus**: skip link focuses `#main`, full Tab traversal with no keyboard traps, DOM/visual focus order, >= 2px focus indicator with >= 3:1 contrast, dialog focus trapping, and roving `tabindex` on radio groups and tabs.
- **Semantics**: single `<main>`/banner/contentinfo landmarks, unique `<nav>` labels, `lang`, unique page titles, sequential headings with one `<h1>`, purposeful link text, external link new-tab announcements, image `alt` text, form labels/`aria-describedby`, dialog `aria-modal`, live regions, and unique IDs.
- **Reflow (1.4.10)**: 400% zoom (`320×256`) and 200% zoom (`720×450`) without horizontal overflow or clipped text.
- **Text spacing (1.4.12)**: injected line-height, paragraph, letter, and word spacing overrides with no clipping or block overlap.
- **Color contrast per theme**: `axe-core` `color-contrast` across both `mudcrab` (dark) and `mudcrab-light` (parchment) themes.
- **Forced colors & high contrast**: `@media (forced-colors: active)` and `@media (prefers-contrast: more)` (>= 7:1 body text contrast and 2px solid borders).
- **Target size (2.5.8)**: >= 24×24px hard check on all controls (48px soft check attached as a warning).
- **Motion**: `prefers-reduced-motion: reduce` stops animations/transitions > 1ms, no autoplaying video, decorative ambients marked `aria-hidden="true"`.
- **Full axe-core**: `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`, `wcag22aa`, and `best-practice` rulesets.

Run the deep suite alone with:

```sh
bun run test:e2e -g a11y-deep
```

Known `test.fixme` exceptions: none.
