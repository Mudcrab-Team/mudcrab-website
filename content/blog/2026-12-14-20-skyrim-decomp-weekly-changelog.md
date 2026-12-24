---
title: skyrim_decomp Weekly Changelog (December 14–20, 2026)
date: 2026-12-23
project: skyrim-decomp
description: 293 pull requests merged, unexplained .text bytes driven to zero, 165 batch reconstruction PRs naming 16,440 functions, and a 6.75x faster Windows validation.
tags: [weekly-changelog, decompilation, tooling]
cover: /blog/2026-12-14-20-skyrim-decomp-weekly-changelog/skyrim-decomp-weekly-velocity-2026-12-14-20-brt.png
---

This week in `Mudcrab-Team/skyrim_decomp`, contributors merged **293 pull requests** between Monday, December 14 and Sunday, December 20, 2026 (BRT / `UTC-3`)—including **165 batch reconstruction PRs** naming **16,440 functions** in their titles, major Ghidra pipeline fixes that drove unexplained `.text` bytes down to **zero**, a **6.75× speedup** on Windows full-inventory validation, and a series of PR-bot reliability upgrades.

`skyrim_decomp` is the clean-room, byte-matching decompilation companion to the [Mudcrab](https://github.com/Mudcrab-Team/mudcrab) Rust/Bevy engine reimplementation, targeting Skyrim Special Edition using user-owned game files. To browse this week's merged pull requests directly, visit [`Mudcrab-Team/skyrim_decomp`](https://github.com/Mudcrab-Team/skyrim_decomp/pulls?q=is%3Apr+is%3Amerged+merged%3A2026-12-14..2026-12-20).

## Table of Contents

- [Week at a Glance](#week-at-a-glance)
- [Closing the `.text` Gap: Zero Unexplained Bytes](#closing-the-text-gap-zero-unexplained-bytes)
- [Batch-First Reconstruction at Scale](#batch-first-reconstruction-at-scale)
- [Fixing 29 Wrong Pool Constants in Matched Units](#fixing-29-wrong-pool-constants-in-matched-units)
- [6.75× Faster Windows Validation & Offline Tests](#675x-faster-windows-validation--offline-tests)
- [PR Bot Reliability, FIFO Scheduling & Reviewer Backends](#pr-bot-reliability-fifo-scheduling--reviewer-backends)
- [Notable Tooling & CI Updates](#notable-tooling--ci-updates)
- [What's Next?](#whats-next)

## Week at a Glance

Daily merge velocity peaked on Sunday, December 20 with **78 merged PRs (BRT)**, following a steady week across **15+ contributors**.

![skyrim_decomp weekly PR velocity and top contributors for December 14–20, 2026](/blog/2026-12-14-20-skyrim-decomp-weekly-changelog/skyrim-decomp-weekly-velocity-2026-12-14-20-brt.png)

| PR                                                               | Author            | Area              | Summary                                                              |
| ---------------------------------------------------------------- | ----------------- | ----------------- | -------------------------------------------------------------------- |
| [#2165](https://github.com/Mudcrab-Team/skyrim_decomp/pull/2165) | `@TaylorTurnerIT` | Ghidra / Pipeline | Add `CreateFunctions.java` and enforce `.text` byte reconciliation   |
| [#3240](https://github.com/Mudcrab-Team/skyrim_decomp/pull/3240) | `@Staff-Member`   | Ghidra / Pipeline | Close remaining 0.052% unexplained `.text` bytes down to **0**       |
| [#3241](https://github.com/Mudcrab-Team/skyrim_decomp/pull/3241) | `@Staff-Member`   | ExportPack        | Create missing requested functions on the fly under `-readOnly`      |
| [#3245](https://github.com/Mudcrab-Team/skyrim_decomp/pull/3245) | `@Staff-Member`   | ExportPack        | Clear a stray run before creating a missing function                 |
| [#3201](https://github.com/Mudcrab-Team/skyrim_decomp/pull/3201) | `@Whocares66-Dev` | Reconstruction    | Reconstruct 310 functions (support handlers, Batch 2 of 2)           |
| [#2945](https://github.com/Mudcrab-Team/skyrim_decomp/pull/2945) | `@NathanHikarov`  | Reconstruction    | Reconstruct 199 small functions matching known code shapes           |
| [#3136](https://github.com/Mudcrab-Team/skyrim_decomp/pull/3136) | `@NathanHikarov`  | Reconstruction    | Match 144 complete destructors tied to image RTTI                    |
| [#3216](https://github.com/Mudcrab-Team/skyrim_decomp/pull/3216) | `@Staff-Member`   | Accuracy          | Fix 29 wrong IEEE-754 pool constants across 28 `.cpp` units          |
| [#3153](https://github.com/Mudcrab-Team/skyrim_decomp/pull/3153) | `@Staff-Member`   | Performance       | Speed up `tools/check.py` Windows validation (`648 s` → `96 s`)      |
| [#3309](https://github.com/Mudcrab-Team/skyrim_decomp/pull/3309) | `@Staff-Member`   | Tooling           | Fail-fast local validation + `git cat-file --batch` in `self-review` |
| [#3065](https://github.com/Mudcrab-Team/skyrim_decomp/pull/3065) | `@Staff-Member`   | Workflow          | Make the contributor route (`./sr go` and `docs/go.md`) batch-first  |
| [#3275](https://github.com/Mudcrab-Team/skyrim_decomp/pull/3275) | `@Staff-Member`   | PR Bot            | Add 24-hour fix deadline to close unfixed PRs blocking claims        |
| [#3224](https://github.com/Mudcrab-Team/skyrim_decomp/pull/3224) | `@Staff-Member`   | PR Bot            | Simplify PR bot scheduling to pure FIFO oldest-first                 |
| [#3236](https://github.com/Mudcrab-Team/skyrim_decomp/pull/3236) | `@Staff-Member`   | PR Bot            | Fix silent deploy freeze and drain properly on `--restart-after`     |
| [#2450](https://github.com/Mudcrab-Team/skyrim_decomp/pull/2450) | `@aivv73`         | PR Bot            | Add Antigravity (`agy`) reviewer backend and admit Gemini 4 models   |
| [#2798](https://github.com/Mudcrab-Team/skyrim_decomp/pull/2798) | `@aivv73`         | CI                | Evict `GitBlobs` cache across revisions in `build_model_trend.py`    |

## Closing the `.text` Gap: Zero Unexplained Bytes

A foundational requirement of full-binary decompilation is knowing what _every_ byte in the `.text` section represents. Until recently, Ghidra's default auto-analysis missed many leaf functions without `.pdata` entries, leaving gaps in the published function table—and causing fresh contributor setups to trip over functions that existed in the table but not in their local Ghidra project.

![Pipeline diagram showing how PRs #2165, #3240, #3241, and #3245 reconciled every byte in the .text section](/blog/2026-12-14-20-skyrim-decomp-weekly-changelog/skyrim-decomp-text-reconciliation-pipeline.png)

### How the pipeline evolved

1. **Enforcing byte reconciliation (`#2165`).** `tools/ghidra/CreateFunctions.java` now creates missed functions on a _private copy_ of the Ghidra project, letting Ghidra's body rules decide each extent. Alongside it, `tools/ghidra/build_function_table.py` partitions `.text` into row bytes, padding, and unexplained bytes—writing counts to `table-meta.json` and exiting `1` whenever unexplained bytes exceed `--max-unexplained` (default `0.1%`).
2. **Closing the last 0.052% (`#3240`).** Even after `#2797`, `0.052%` of `.text` remained unexplained—almost all real code Ghidra had not promoted to functions. Adding two targeted candidate detectors in `build_function_table.py` brought unexplained bytes to **0**:
   - `import_thunk_starts()` identifies runs of 6-byte `FF 25 [rip+disp32]` jumps targeting an IAT or delay-load IAT slot (from `iat_ranges()`), ending each thunk so following code is cleanly discovered.
   - `code_starts()` scans only ranges that still hold unexplained bytes, avoiding any speculative relabeling.
3. **Unblocking fresh contributor setups (`#3241`, `#3245`).** A fresh `./sr setup` Ghidra project holds only Ghidra's default ~176k functions, while the published function table includes ~27k additional functions created by the `#2165` rebuild loop. Previously, running `./sr start` on one of those functions failed inside `ExportPack.java` with `found=0` and `local decompilation failed`. `#3241` creates missing requested functions on the fly under `-readOnly`, and `#3245` clears any stray run beforehand so partial definitions don't collide.

Note that `#3240` does _not_ include any game bytes, disassembly, or private files—every byte is classified strictly as a Ghidra function row, padding, or a switch table via verifiable byte patterns.

This milestone was implemented thanks to `@TaylorTurnerIT` (`#2165`) and `@Staff-Member` (`#3240`, `#3241`, `#3245`).

## Batch-First Reconstruction at Scale

At first glance, claiming one small function per PR feels tidy. In practice, it created heavy overhead: in the week leading up to December 17, just two contributors filed **242 single-function claim issues**, while contributors working in code families filed a handful of issues covering **40 to 800 functions** each.

`#3065` makes the contributor route batch-first by default: `./sr go` still walks new contributors through one single-function PR to learn the loop, then switches to batch mode—claiming a family in one issue, matching one canonical function per shape, and stamping the rest from the claim issue's list.

Highlights from this week's reconstruction batches:

- **`#3201` (`@Whocares66-Dev`) — 310 support handlers** (Batch 2 of 2; split from `#3200` strictly because the combined 765-function diff of ~1.58 MiB exceeded the 1 MiB PR diff screen cap).
- **`#2945` (`@NathanHikarov`) — 199 shape-matched functions**, including destructors, smart-pointer and ref-count helpers, pool frees, forwarders, and seven Scaleform array reserves citing CommonLibSSE-NG (MIT). Every unit header explicitly cites the matched template function it follows and marks placeholder names with `GUESS`.
- **`#3136` (`@NathanHikarov`) — 144 complete destructors** tied to class names extracted from the image's own RTTI type descriptors, paired with their deleting-destructor counterparts across forms, extra data, AI procedures, pathfinding, menus, the script VM, and Havok wrappers.

These batches were implemented thanks to `@Whocares66-Dev`, `@NathanHikarov`, `@Staff-Member`, `@Piktrip`, `@vibudh007`, `@pondturtle`, `@aivv73`, and `@DurakStoneEater`.

## Fixing 29 Wrong Pool Constants in Matched Units

Before `#1711` added data-content checking, a unit could pass structural byte matching even if a floating-point literal in `.rdata` held the wrong value. Running `tools/literal_check.py` locally against the pinned image caught **29 matched functions** with **31 wrong numeric pool constants**.

`#3216` corrects all 28 `.cpp` files so each literal matches the exact IEEE-754 value at its bound RVA:

- **14 `Owner*` twin units:** replaced copied `return 3.0f;` stubs with each function's real constant.
- **4 `CombatMagicCaster*` units:** replaced placeholder `0.5f` values with `30.0f` / `10.0f`.
- **10 additional units:** corrected precision mismatches such as `1.71f` in `TESFile_1cb8e0.cpp`.

Fixed by `@Staff-Member` as part of `#1663`.

## 6.75× Faster Windows Validation & Offline Tests

Contributor tooling saw major wall-clock wins this week—especially on Windows.

![Comparison chart of tools/check.py Windows full-inventory validation dropping from 648 seconds to 96 seconds](/blog/2026-12-14-20-skyrim-decomp-weekly-changelog/skyrim-decomp-tooling-speedups.png)

- **Shard-grouped Windows validation (`#3153`).** `_check_functions` in `tools/check.py` only spawned a worker pool when `fork` was available. Because Windows only supports `spawn`, all **65,221 inventory entries** ran sequentially in inventory order—evicting the 64-shard LRU cache and repeatedly unpacking `xz` record shards. Grouping every non-pool path via `_shard_groups` + `_in_inventory_order` cut full-inventory validation on Windows from **648 s to 96 s** while preserving exact inventory-order exception reporting.
- **Fail-fast `self-review` with `git cat-file --batch` (`#3309`).** `tools/contrib.py self-review --post` previously hit GitHub's API (~11 sequential GraphQL blob queries) before validating the comment locally. Running format/model/syntax and leakgrep checks up front makes invalid reports fail in **0.204 s** with zero network calls, and `_local_unit_texts()` reads local blobs in a single `git cat-file --batch` pass when commits are present locally.
- **Offline, faster test suites (`#3308`, `#3316`).** `contrib` unit tests are now strictly offline (unmocked HTTP in `test_suite` is forbidden), and cached template repos + `local_paths` fast paths trim test runtime.

Implemented by `@Staff-Member`.

## PR Bot Reliability, FIFO Scheduling & Reviewer Backends

As daily merge volume climbed past 50–76 PRs/day, several PR-bot edge cases surfaced and were fixed:

- **24-hour fix deadline (`#3275`).** Previously, an open PR waiting on an author fix kept its functions locked indefinitely even after the claim lapsed. Bot statuses that positively wait on the author now include a **Fix deadline** line giving 24 hours to push a fix or post the requested self-review/claim link (each push resets the clock); bot-fault statuses never trigger closure.
- **Pure FIFO scheduling (`#3224`) & breaker cleanup (`#3271`).** Scheduling is simplified to oldest-first FIFO until the claim limit, and PR claims are released immediately if the host circuit breaker trips.
- **Eliminating silent deploy freezes (`#3236`).** Fixed a stale-`main` race in `MainWatcher` → `deploy()`, removed permanent silent refusal on transient replay failures, and ensured `--restart-after` drains cleanly instead of accepting new work forever.
- **Antigravity (`agy`) reviewer backend (`#2450`).** Added `SR_REVIEW_BACKEND` (`codex`, `claude`, or `agy`) and `SR_REVIEW_MODEL` (defaulting to `gemini-4-neon-high` for `agy`), streaming prompts over `stdin` via `--input-format stream-json --output-format stream-json` to avoid `ARG_MAX` limits, and recording admitted Gemini 4 reviewer models.
- **Fixing OOM in model trend CI (`#2798`).** Evicts the `GitBlobs` cache across revisions in `tools/build_model_trend.py`.

## Notable Tooling & CI Updates

- **Rule checker hardening (`#3219`):** `check_code_rules` adds include closure, duplicate R1 detection, case-insensitive R40 checks, CR stripping, and `--level match`.
- **CI hash check improvements (`#3148`, `#2967`, `#2999`):** Compares self tail jumps, image-relative table reads, and admitted static initialisers/teardowns on both CI and contributor paths.
- **Windows SDK/Ghidra setup fixes (`#3129`):** Resolves Windows path failures during SDK unpack and Ghidra setup.
- **Shard weights & non-git safety (`#3320`):** Skips `git rev-parse` in non-git directories and linked worktrees, and rebalances shard weights.

## What's Next?

With `.text` reconciliation at zero unexplained bytes, batch-first onboarding in place, and Windows validation nearly 7× faster, the main bottleneck shifts squarely to reviewing and verifying high-volume shape-matched families and continuing to audit legacy matched units with `literal_check.py`.

To follow progress or claim a function family, start with `docs/go.md` inside [`Mudcrab-Team/skyrim_decomp`](https://github.com/Mudcrab-Team/skyrim_decomp).
