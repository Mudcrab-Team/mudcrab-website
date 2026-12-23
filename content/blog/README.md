# Blog posts

One markdown file per post in this folder, named `<slug>.md`. The slug becomes the URL:
`content/blog/2026-12-14-20-mudcrab-weekly-changelog.md` is served at
`/blog/2026-12-14-20-mudcrab-weekly-changelog`. Posts are bundled at build time and rendered on the server; the
index (`/blog`), the Atom feed (`/blog/feed.xml`) and the sitemap pick new files up
automatically. This README is ignored by the loader.

## Frontmatter

```yaml
---
title: Mudcrab Weekly Changelog: Dec 14–20, 2026
date: 2026-12-23
project: mudcrab # mudcrab | skyrim-decomp | skyrim-devtools
description: One or two sentences for the index, the feed and social cards.
tags: [weekly-changelog, engine] # optional
cover: /blog/<slug>/cover.png # optional, used as the social card image
---
```

`title`, `date` (`YYYY-MM-DD`, a real calendar date, the publication date), `project` and
`description` are required. `#` comments are allowed, whole-line or inline after a value
(`project: mudcrab # note`); a `#` without a space before it (e.g. `Fog (#1277)`) is part
of the value. The build validates every post — frontmatter, slug uniqueness, and that the
cover and every referenced image exist under `static/` — and fails instead of publishing
broken metadata. Do not repeat the title as an `# H1` in the body — the page renders it
from the frontmatter.

## Body conventions

- Standard GitHub-flavoured markdown: tables, fenced code (syntax-highlighted), links.
- Headings get GitHub-style anchor ids, so a hand-written `## Table of Contents` with
  `(#anchor)` links works as-is.
- Images live in `static/blog/<slug>/` and are referenced by absolute path:
  `![Alt text](/blog/<slug>/figure.png)`. An image on its own line becomes a figure; an
  italic line right after it (`*Figure 1: …*`) becomes its caption.
- Raw HTML in the body is escaped, not rendered.

## Weekly import procedure

The weekly articles are drafted in Google Drive
(`Mudcrab-Articles/<project>/AAAA-MM-DD_DD/{article,assets,instagram}`) and published to
Ko-fi in shortened form; the site carries the full text. After the article is approved:

1. Copy the article `.md` from the week's `article/` folder to
   `content/blog/<slug>.md`, using the week's dates in the slug
   (e.g. `2026-12-21-27-mudcrab-weekly-changelog.md`). If several versions exist
   (`-v2`, `-brt`, …), import the newest one.
2. Remove the `# H1` title line and add the frontmatter above (`date` is the publication
   date, not the week covered).
3. Copy every image the article references from the week's `assets/` folder to
   `static/blog/<slug>/`, and rewrite each `../assets/<file>` reference to
   `/blog/<slug>/<file>`.
4. Run `bun run test` and `bun run build`, then commit and push. The hourly refresh
   workflow redeploys the site; the new post appears in the index, feed and sitemap
   without further changes.
