---
title: 'skyrim_decomp Weekly Changelog (December 21–27, 2026)'
date: 2026-12-29
project: skyrim-decomp
description: '1,359 PRs merged in one week: the full executable in scope, 9,020 target hashes published, 165 string literals fixed, and CI scaled past 300 merges a day.'
tags: [skyrim-decomp, weekly-changelog, reverse-engineering]
cover: /blog/2026-12-21-27-skyrim-decomp-weekly-changelog/skyrim-decomp-weekly-velocity-2026-12-21-27.png
---

This week in `Mudcrab-Team/skyrim_decomp`, contributors merged **1,359 pull requests** between Monday, December 21 and Sunday, December 27, 2026 (BRT / `UTC-3`)—more than **4.6×** the previous week's 293 PRs. Across **801 batch reconstruction PRs** (excluding near-miss notes), PR titles explicitly named **42,338 functions**, peaking at **380 merged PRs** on Saturday, December 26.

Alongside that surge in matching throughput, the repository made four foundational scope and provenance decisions (putting the entire executable in scope and unblocking permissive open-source libraries), published target hashes for **9,020 previously unreferenced functions**, replaced **165 wrong or placeholder string literals**, and overhauled CI and PR-bot orchestration to handle hundreds of merges per day.

`skyrim_decomp` is the clean-room, byte-matching decompilation companion to the [Mudcrab](https://github.com/Mudcrab-Team/mudcrab) Rust/Bevy engine reimplementation, targeting Skyrim Special Edition using user-owned game files. Browse this week's pull requests on [`Mudcrab-Team/skyrim_decomp`](https://github.com/Mudcrab-Team/skyrim_decomp/pulls?q=is%3Apr+is%3Amerged+merged%3A2026-12-21..2026-12-27).

## Table of Contents

- [Week at a Glance](#week-at-a-glance)
- [Governance & Scope: Everything in the Executable Is In Scope](#governance--scope-everything-in-the-executable-is-in-scope)
- [Publishing 9,020 Missing Target Hashes & Fixing 165 String Literals](#publishing-9020-missing-target-hashes--fixing-165-string-literals)
- [Scaling CI Past 300+ Daily Merges](#scaling-ci-past-300-daily-merges)
- [Multi-Bot Orchestration, Automated Vtable Checks & Legacy Compilers](#multi-bot-orchestration-automated-vtable-checks--legacy-compilers)
- [README Redesign & Contributor Tooling](#readme-redesign--contributor-tooling)
- [What's Next?](#whats-next)

## Week at a Glance

Daily merge velocity climbed every day from Monday through Saturday—rising from **80 PRs** on December 21 to **380 PRs** on December 26—before settling at **180 PRs** on Sunday, December 27.

![skyrim_decomp weekly PR velocity and top 10 contributors for December 21–27, 2026 (BRT)](/blog/2026-12-21-27-skyrim-decomp-weekly-changelog/skyrim-decomp-weekly-velocity-2026-12-21-27.png)

| PR                                                               | Author               | Area             | Summary                                                                 |
| ---------------------------------------------------------------- | -------------------- | ---------------- | ----------------------------------------------------------------------- |
| [#4093](https://github.com/Mudcrab-Team/skyrim_decomp/pull/4093) | `@Staff-Member`      | Scope / Docs     | Declare every function in the executable in scope                       |
| [#4246](https://github.com/Mudcrab-Team/skyrim_decomp/pull/4246) | `@Staff-Member`      | Provenance       | Allow permissive open-source libraries without per-library approval     |
| [#5011](https://github.com/Mudcrab-Team/skyrim_decomp/pull/5011) | `@Staff-Member`      | Policy / Tooling | Allow short functional string literals in units, tool-checked           |
| [#5504](https://github.com/Mudcrab-Team/skyrim_decomp/pull/5504) | `@Staff-Member`      | Docs / Legal     | Record the `c2scope` and MSVC decompilation decision (`#5490`)          |
| [#3668](https://github.com/Mudcrab-Team/skyrim_decomp/pull/3668) | `@Staff-Member`      | Data / Pipeline  | Publish target hashes for 9,020 previously unreferenced functions       |
| [#3217](https://github.com/Mudcrab-Team/skyrim_decomp/pull/3217) | `@Staff-Member`      | Accuracy         | Replace 165 wrong/placeholder string literals with target strings       |
| [#4156](https://github.com/Mudcrab-Team/skyrim_decomp/pull/4156) | `@Staff-Member`      | CI Performance   | Stop rereading every record pack (`19,827` switches across `365` packs) |
| [#3549](https://github.com/Mudcrab-Team/skyrim_decomp/pull/3549) | `@Staff-Member`      | PR Bot           | Add live status board, `/update` command, and hourly check on `#3534`   |
| [#4440](https://github.com/Mudcrab-Team/skyrim_decomp/pull/4440) | `@Staff-Member`      | PR Bot           | Refuse hand-written vtables via `vtable_check.py`; 120 functions/call   |
| [#4567](https://github.com/Mudcrab-Team/skyrim_decomp/pull/4567) | `@Staff-Member`      | Compilers / CI   | Install VS 2015 Update 1 (`19.00.23506`) when a recipe names it         |
| [#4045](https://github.com/Mudcrab-Team/skyrim_decomp/pull/4045) | `@Staff-Member`      | README / UX      | Skyrim-style summary SVG and sortable contributor leaderboard           |
| [#5521](https://github.com/Mudcrab-Team/skyrim_decomp/pull/5521) | `@ComputerGiraffics` | Reconstruction   | Finish 134 functions left out of earlier merged PRs                     |

## Governance & Scope: Everything in the Executable Is In Scope

When a decompilation repository grows to hundreds of merges a day, unclear policy rules create far more friction than compiler flags. Four merged PRs this week removed the biggest recurring blockers:

![Diagram of four governance and scope unlocks shipped December 21–27, 2026](/blog/2026-12-21-27-skyrim-decomp-weekly-changelog/skyrim-decomp-policy-and-scope-2026-12-21-27.png)

1. **Nothing in the executable is out of scope (`#4093`).** The label "out of scope" was originally meant to distinguish third-party code (Havok, Scaleform, Bethesda.net, C runtime) from game code, but several docs had hardened it into "do not draft." `AGENTS.md` and `docs/resource-guidelines.md` now state explicitly that every function in the executable is in scope for byte matching.
2. **Permissive open-source libraries need no per-library vote (`#4246`).** Previously, contributors had to open a decision issue for each embedded open-source library (`#3876`, `#4243`). `PROVENANCE.md` and `docs/authorizations.md` now allow source reuse for any library under a permissive licence (`MIT`, `BSD`, `ISC`, `zlib`, `libpng`, `Boost`, `WTFPL`, and public-domain dedications). Follow-up PRs recorded lookup tables for `stb`, `zlib`, `LZ4`, and `libpng` (`#4229`, `#4269`, `#4335`).
3. **Short functional string literals (`#5011`).** `extern const char` remains the default, but a narrow tool-checked exception (answering `#4950`) now permits the empty string, recorded open-source libraries' own text, and short functional strings whose characters or length the compiled code directly uses. Prose and scripts stay excluded.
4. **`c2scope` and MSVC decompilation decision (`#5504`).** Records the maintainer decision of December 26, 2026 for `#5490` across `docs/authorizations.md`, `LEGAL.md`, and `docs/contributing-agent.md`.

All four updates were implemented by `@Staff-Member`.

## Publishing 9,020 Missing Target Hashes & Fixing 165 String Literals

Two major data-integrity PRs cleared long-standing gaps in the published verification dataset:

- **9,020 newly hashed functions (`#3668`).** Roughly 9,100 functions had no published target hash because nothing in the image referenced them directly, causing address-based refills to skip them. Claim `#3659` alone held 2,952 of them. Publishing those target hashes unlocks those functions for batch PRs (and `#4104` followed up by publishing every missing target hash of a PR in a single run, while `#3722` published hashes for 49 functions with corrected boundaries).
- **165 string literals corrected (`#3217`).** Paired with last week's `#3216` (29 pool-constant fixes), this completes `#1663`. Running `tools/literal_check.py` caught **165 `matched` functions** across **330 changed files** whose literal diverged from the bound `.rdata` address: **163 `unmapped/leaves/ClassTypeLeaf*` units**, `0x8757a0` (`skyrim/ai/combat/CombatBehaviorTreeRootNode.cpp`), and `0xd6eb10`.

Also worth noting on reconstruction follow-through: `@ComputerGiraffics` landed `#5521`, finishing **134 functions** left out of earlier merged PRs with their units fixed, and `@Staff-Member` added `#5466` to label merged PRs that still have functions left to fix.

## Scaling CI Past 300+ Daily Merges

As daily merges jumped past 300, quadratic work inside CI became immediately visible.

![Diagram of CI record pack scaling, multi-bot status board, and automated checks shipped December 21–27, 2026](/blog/2026-12-21-27-skyrim-decomp-weekly-changelog/skyrim-decomp-ci-and-bot-architecture-2026-12-21-27.png)

In **`#4156`**, the `hash` job was spending **3 to 6 minutes** _before_ compiling—even though compilation itself usually took under 40 seconds. The culprit was `bindings`, which looked up every accepted function's match record one at a time in inventory order. That order jumped between record packs **19,827 times across 365 packs**, forcing the same packs to be decompressed repeatedly.

Grouping reads by pack inside `record_store`, paired with follow-up caching PRs by `@awarebayes` (`#4979` checked record cache, `#4990` daily CI history cache renewal, `#5008` single-`git`-process PR file reads), eliminated that redundant work.

## Multi-Bot Orchestration, Automated Vtable Checks & Legacy Compilers

With multiple maintainers and contributors running PR bots (sometimes sharing a single login), coordination and deterministic prechecks took center stage:

- **Status board & `/update` command (`#3549`).** On pinned issue `#3534`, each running bot maintains one live comment reporting its name, running revision, last approved revision, update state, and censored error output—plus an `/update` command and hourly liveness checks. `#3664` cleans up day-old `/update` comments automatically.
- **Automated hand-written vtable refusal (`#4440`).** `tools/vtable_check.py` inspects verified compare addresses and rejects any symbol bound to a class's virtual table that the compiler did not emit itself—stopping hand-written vtables before any AI review runs. The same PR expanded Claude review batches to **120 functions per call** (before `#4501` stopped reviews through the Claude CLI in favor of other backends and desktop-session reviews in `#4492` / `#4516`).
- **VS 2015 Update 1 in CI (`#4567`).** Both the PR check and CI confirm workflow now install `19.00.23506` when a unit's `Recipe:` line specifies it, matching Update 2's setup steps. `@Schmuck176` also contributed C-compilation recipes (`#4357`, `#4496`) and a stack-cookie recipe without exception states (`#5551`), while `#5552` admitted a `/O2` VS 2005 recipe for the `XAPOBase` range.
- **Safer branch updates & Windows reliability:** `#3684` preserves 24-hour fix deadlines across bot restarts, `#4327` and `#4617` bring Windows CI coverage and clean test runs, `#4869` fixes a `./sr` `SyntaxError` on Python 3.11, and `#5284` keeps macOS hosts awake across bot restarts.

## README Redesign & Contributor Tooling

- **Skyrim-style README & sortable leaderboard (`#4045`).** Replaced the cluttered header with a unified `docs/summary.svg` (functions matched, bytes matched, remaining, and UTC-day progress from one consistent count—later unified in `#5068`) plus a full sortable leaderboard inspired by `f4decomp.com`.
- **Contributor ergonomics:** `#3497` runs `check.py`'s side checks in parallel on Windows, `#4147` documents matching without Ghidra, and `@bencorbin91` fixed eight tool issues across `submit`, `compare`, and `self-review` in `#5108`.

## What's Next?

With the full executable in scope, permissive OSS libraries pre-approved, **9,020** unreferenced functions hashed, and pack-ordered record reads eliminating multi-minute CI stalls, `skyrim_decomp` is positioned to sustain high-volume batch matching cleanly—while keeping verification strict with `literal_check.py`, `vtable_check.py`, and multi-compiler recipes (`VS 2005`, `VS 2015 U1/U2`).

To pick up a function family or follow the live leaderboard, visit [`Mudcrab-Team/skyrim_decomp`](https://github.com/Mudcrab-Team/skyrim_decomp).
