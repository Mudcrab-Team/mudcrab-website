---
title: Mudcrab Weekly Changelog: Dec 14–20, 2026
date: 2026-12-23
project: mudcrab
description: Six pull requests landed on main: fog scaling to match retail horizons, XCLW water-height clamping, a reason on every engine exit path, UASTC KTX2 guards, a test-flake fix, and honest platform docs.
tags: [weekly-changelog, engine, converter]
cover: /blog/2026-12-14-20-mudcrab-weekly-changelog/fog-power-ramp-blended-scale.png
---

This week in Mudcrab, six pull requests landed on `main`—all merged on December 17, 2026 (UTC). Rather than introducing sweeping new subsystems, these changes tighten the foundations across rendering accuracy, asset conversion, engine diagnostics, test determinism, and documentation truthfulness.

For readers new to the project, [Mudcrab](https://github.com/Mudcrab-Team/mudcrab) is an open-source, clean-room reimplementation of the Skyrim Special Edition game engine written in Rust and Bevy (using your own retail game files). You can browse the full commit history or follow along with active milestones on the [Mudcrab GitHub repository](https://github.com/Mudcrab-Team/mudcrab).

## Table of Contents

- [Summary of Merged Pull Requests](#summary-of-merged-pull-requests)

- [Scaling `PowerRampBlended` Fog to Match Retail Opaque Horizons (#1277)](#scaling-powerrampblended-fog-to-match-retail-opaque-horizons-1277)

- [Clamping Below-World `XCLW` Water Heights Instead of Unsetting Them (#1255)](#clamping-below-world-xclw-water-heights-instead-of-unsetting-them-1255)

- [Logging a Reason on Every Engine Exit Path (#1128)](#logging-a-reason-on-every-engine-exit-path-1128)

- [Guarding UASTC KTX2 Transcoding Against Missing Formats and Truncated Slices (#1256)](#guarding-uastc-ktx2-transcoding-against-missing-formats-and-truncated-slices-1256)

- [Eliminating the 4 ms Flake in Terrain Batch Finalization Tests (#1252)](#eliminating-the-4-ms-flake-in-terrain-batch-finalization-tests-1252)

- [Marking Unbuilt Platform Targets as Planned (#1286)](#marking-unbuilt-platform-targets-as-planned-1286)

- [What's Next?](#whats-next)

## Summary of Merged Pull Requests

| PR                                                         | Area                 | Summary                                                                                     | Author            | Merged (UTC) | Diff                 |
| ---------------------------------------------------------- | -------------------- | ------------------------------------------------------------------------------------------- | ----------------- | ------------ | -------------------- |
| [#1277](https://github.com/Mudcrab-Team/mudcrab/pull/1277) | Engine / Shaders     | Scale `PowerRampBlended` fog target by `0.8333333` (`1 / FramebufferRange`)                 | `@Sresende-UX`    | 2026-12-17   | +138 / -4 (5 files)  |
| [#1252](https://github.com/Mudcrab-Team/mudcrab/pull/1252) | Engine / Tests       | Use unlimited test budget in `finalize_within_budget` without exceeding Bevy's 16-param cap | `@Sresende-UX`    | 2026-12-17   | +32 / -8 (3 files)   |
| [#1255](https://github.com/Mudcrab-Team/mudcrab/pull/1255) | Converter / ESM      | Clamp `XCLW` water heights `<= -2^31` instead of treating them as unset                     | `@Sresende-UX`    | 2026-12-17   | +101 / -15 (6 files) |
| [#1128](https://github.com/Mudcrab-Team/mudcrab/pull/1128) | Engine / Diagnostics | Record and log `engine exiting: <reason>` across every engine exit path                     | `@TaylorTurnerIT` | 2026-12-17   | +676 / -7 (7 files)  |
| [#1286](https://github.com/Mudcrab-Team/mudcrab/pull/1286) | Docs                 | Mark unbuilt platform targets and packages as planned                                       | `@altAaalt`       | 2026-12-17   | +16 / -11 (1 file)   |
| [#1256](https://github.com/Mudcrab-Team/mudcrab/pull/1256) | Engine / Textures    | Avoid panic/abort on UASTC KTX2 without compressed formats or with short slices             | `@Sresende-UX`    | 2026-12-17   | +114 / -14 (4 files) |

## Scaling `PowerRampBlended` Fog to Match Retail Opaque Horizons (#1277)

In Mudcrab's `skyrim` visual profile, opaque geometry receives fog in the retail opaque composite shader (`crates/engine/src/shaders/retail_fog.wgsl`), while water (`water.wgsl`) and blended effects (`effect_palette.wgsl`) rely on Bevy's vendored `power_ramp_fog` function inside `vendor/bevy_pbr/src/render/fog.wgsl`.

At first glance, having both paths sample the same `fog_far_rgb` color seems sufficient. But there's a subtle scale discrepancy: the retail opaque composite and clear sky at the horizon converge to `0.8333333 * fog_far_rgb` (that is, `1 / FramebufferRange`), whereas `power_ramp_fog` was leaving `fog_rgb` unscaled at `1.0 * fog_far_rgb`. That left distant water and blended particles slightly brighter than the opaque terrain behind them.

PR #1277 closes #1091 by scaling `fog_rgb` inside `power_ramp_fog` strictly when `fog_params.mode == FOG_MODE_POWER_RAMP_BLENDED` (`6u`), leaving Mudcrab's default `FogFalloff::PowerRamp` profile untouched:

```wgsl
// vendor/bevy_pbr/src/render/fog.wgsl
// ✅ Scale only the retail-matched blended mode (6u); leave PowerRamp unscaled
const POWER_RAMP_BLENDED_OUTPUT_SCALE: f32 = 0.8333333;
if (fog_params.mode == FOG_MODE_POWER_RAMP_BLENDED) { fog_rgb *= POWER_RAMP_BLENDED_OUTPUT_SCALE; }

```

![PowerRampBlended fog output scaling comparison](/blog/2026-12-14-20-mudcrab-weekly-changelog/fog-power-ramp-blended-scale.png)

_Figure 1: Horizon output scaling across fog modes after PR #1277._

In the chart above, notice how `PowerRampBlended` previously drifted away from the `0.8333333` horizon baseline as distance approached the far plane. With the fix in place, blended fog converges to the exact same target as the opaque composite.

To make sure a future Bevy re-vendor cannot silently drop the patch, the PR also updates `vendor/BEVY_PATCHES.md`, `vendor/bevy_pbr/README.mudcrab.md`, and `crates/engine/src/vendored_bevy_patches.rs`, and adds a compiled Naga IR test (`shader_validation::power_ramp_blended_scales_fog_rgb_in_compiled_naga_ir`) that composes `power_ramp_fog` through `naga_oil` and asserts the `FOG_MODE_POWER_RAMP_BLENDED` (`6u`) branch multiplies by `0.8333333`.

**Caveats and follow-up:** Note that this change applies only to `FOG_MODE_POWER_RAMP_BLENDED` (`skyrim` profile). A follow-up in-game visual verification under `--visual-profile skyrim` is queued post-merge.

_Implemented in [#1277](https://github.com/Mudcrab-Team/mudcrab/pull/1277) (closes #1091) by `@Sresende-UX`, merged by `@TaylorTurnerIT`._

## Clamping Below-World `XCLW` Water Heights Instead of Unsetting Them (#1255)

Every `CELL` record in Skyrim's ESM data can carry an `XCLW` subrecord specifying that cell's water height. Previously, Mudcrab's converter treated any value with `height.abs() >= 1.0e7` as a "no water" sentinel:

```rust
// ❌ Before: symmetric 1e7 bound treated large negative heights as unset
pub(crate) fn normalize_water_height(height: f32) -> Option<f32> {
    (height.is_finite() && height.abs() < 1.0e7).then_some(height)
}

```

You might ask why that asymmetry matters. Under retail behavior, values at or above `+2^31` (`2_147_483_648.0`, including `FLT_MAX`) mean "unset"—so the cell inherits its worldspace's default water height. By contrast, values at or below `-2^31` (`-2_147_483_648.0`, such as `-FLT_MAX`) represent an intentionally deep below-world water height rather than "inherit the worldspace default." Turning them into `None` caused those cells to unexpectedly inherit sea-level defaults from the parent worldspace.

PR #1255 fixes #1197 by introducing `WATER_HEIGHT_SENTINEL_BOUND` (`2_147_483_648.0`) and clamping the lower bound:

```rust
// ✅ After: unset >= +2^31, clamp <= -2^31 to -2^31
pub(crate) const WATER_HEIGHT_SENTINEL_BOUND: f32 = 2_147_483_648.0;

pub(crate) fn normalize_water_height(height: f32) -> Option<f32> {
    // retail-default: XCLW >= +2^31 (including FLT_MAX) is unset and inherits the worldspace
    // default; values <= -2^31 clamp to -2^31 as a real below-world water height (unverified).
    if !height.is_finite() || height >= WATER_HEIGHT_SENTINEL_BOUND {
        return None;
    }
    Some(height.max(-WATER_HEIGHT_SENTINEL_BOUND))
}

```

During review, `@TaylorTurnerIT` caught an important downstream coupling: `validate_real_column_ranges` in `crates/converter/src/esm/exporter.rs` rejected any `REAL` value of `1e9` or larger, which would abort conversion whenever a cell wrote `-2_147_483_648.0` into `cell_environment.water_height`. Rather than adding `water_height` to `REAL_MAGNITUDE_EXCEPTIONS` (which only checks finiteness and would let `FLT_MAX` slip through), the PR adds a column-specific SQL check enforcing `[-2^31, +2^31)`. Documentation in `docs/specs/converters/db-schema.md`, `tools/flag_inventory/dispositions.json`, and `CellWaterHeightMarker` omission counts were updated to match.

![XCLW water height ranges in converter and database validator](/blog/2026-12-14-20-mudcrab-weekly-changelog/xclw-water-height-ranges.png)

_Figure 2: `XCLW` water height bands in the converter and database validator after PR #1255._

**Caveats:** On the engine side, `FlatWater::from_terrain` intentionally still skips water heights of `1e7` or more. Mudcrab does not yet cull water planes hidden beneath terrain (#1037), so relaxing the engine check prematurely would render planes far underneath the world. Also note the `unverified` tag in the `// retail-default:` comment on the `-2^31` clamp behavior.

_Implemented in [#1255](https://github.com/Mudcrab-Team/mudcrab/pull/1255) (fixes #1197) by `@Sresende-UX`, merged by `@TaylorTurnerIT`._

## Logging a Reason on Every Engine Exit Path (#1128)

Tracking down an unexpected shutdown is frustrating when the log simply stops. That exact friction surfaced while investigating a 105-second exit after crossing door `000587B7` into interior cell `303990` (`0004A376`) on `main` `45c8d93`. Three hidden `--hidden-window --shots` runs from `WhiterunWorld` (`107119`) into cell `303990` (21,600 sequence frames each, over 5 minutes inside the cell) and an interactive run all completed cleanly—pointing to an external kill of the original `nohup ... &` process. Still, the audit exposed a real observability gap: several engine exit paths could terminate without printing a reason.

In Bevy, storing an exit reason solely inside the `App` world has a subtle catch: `App::run()` replaces the caller's `App` with `App::empty()`. If you read the resource after `app.run()` returns, it's gone.

PR #1128 solves this by adding `crates/engine/src/exit_reason.rs` (registered under `platform_infra` in `tools/boundary_ratchet/config.json` so there is no module back-edge into `app`). It wraps `Arc<Mutex<Option<String>>>` with first-write-wins semantics, and `run_app_with_exit_reason` clones the handle before calling `App::run()`.

![ExitReason first-write-wins lifecycle](/blog/2026-12-14-20-mudcrab-weekly-changelog/exit-reason-lifecycle.png)

_Figure 3: `ExitReason` first-write-wins flow across Bevy's `App::run()` boundary._

In the diagram above, notice how every termination source feeds into the shared handle before the process exits:

- `crates/engine/src/main.rs`: wraps the panic hook to log thread, location, and message with `engine exiting: panic ...`, and logs `engine exiting:` for invalid CLI or grass options.

- `crates/engine/src/app.rs`: preserves per-window close intent across Bevy's two-frame `close_when_requested` flow, tracks `RemovedComponents<Window>` alongside `WindowClosed` (preventing races with `bevy_winit`'s despawn system), records reasons in `handle_render_error` and `capture_acceptance_screenshot`, logs startup failures before `App::new()`, and falls back by exit code (`AppExit::Success`, `EXIT_DEVICE_LOST`, `EXIT_SIGINT`, `shots`, `benchmark`).

- `crates/engine/src/scene_placement_probe.rs`: records timeout or completion reasons before emitting `AppExit::Success`.

All 77 targeted engine tests (including multi-frame `App::run()` tests for two-frame `WindowCloseRequested`, direct window despawn, and secondary window close before benchmark exit) plus all 8 CLI tests passed.

_Implemented in [#1128](https://github.com/Mudcrab-Team/mudcrab/pull/1128) by `@TaylorTurnerIT`._

## Guarding UASTC KTX2 Transcoding Against Missing Formats and Truncated Slices (#1256)

When loading UASTC-encoded KTX2 textures in Bevy's vendored `bevy_image` crate (`vendor/bevy_image/src/ktx2.rs`), two bugs could crash the process instead of returning a `TextureError`:

1. If the device reported `CompressedImageFormats::NONE`, `get_transcoded_formats` fell back to `TranscoderBlockFormat::RGBA32`, which caused an out-of-range slice panic or an abort inside `basis-universal` 0.3.1.

2. Source slice lengths were computed using the **target** format's block size instead of UASTC's own 4×4 (16-byte) block size—and level slices were not bounds-checked before transcoding. For a single-channel 8×8 texture transcoding to `BC4` (8 bytes per block), the target buffer is 32 bytes while the UASTC source is still 64 bytes.

PR #1256 fixes #1198 by rejecting the unsupported `RGBA32` fallback with `TextureError::FormatRequiresTranscodingError`, computing source slice sizes from UASTC's 16-byte blocks, and checking `level_data.get(offset..end)` before transcoding so truncated payloads return `TextureError::SuperDecompressionError`.

![UASTC KTX2 block sizing and error guards](/blog/2026-12-14-20-mudcrab-weekly-changelog/uastc-ktx2-block-sizing.png)

_Figure 4: 8×8 UASTC source block sizing (64 B) versus BC4 target output (32 B) and the two error guards added in PR #1256._

In `crates/engine/tests/native_ktx2_loads_in_bevy.rs`, three new regression tests lock this behavior down:

- `uastc_without_compressed_formats_returns_error_instead_of_panicking`

- `uastc_truncated_level_returns_error_instead_of_panicking`

- `uastc_single_channel_bc4_checks_16_byte_source_blocks_and_outputs_8_byte_target_blocks` (verifying both the 64-byte source bound and the 32-byte `TextureFormat::Bc4RUnorm` output)

The carried patch is tracked in `vendor/BEVY_PATCHES.md` and `vendor/bevy_image/README.mudcrab.md` against upstream issues [bevy#26295](https://github.com/bevyengine/bevy/issues/26295) and [bevy#26777](https://github.com/bevyengine/bevy/issues/26777), so the vendored copy won't be dropped before upstream ships a fix.

_Implemented in [#1256](https://github.com/Mudcrab-Team/mudcrab/pull/1256) (fixes #1198) by `@Sresende-UX`, merged by `@TaylorTurnerIT`._

## Eliminating the 4 ms Flake in Terrain Batch Finalization Tests (#1252)

The test `finalize_within_budget_retires_multiple_uploaded_chunks_per_frame` was occasionally flaking on busy CI runners because it depended on the default 4 ms (`TERRAIN_BATCH_FRAME_BUDGET_MICROS = 4_000`) frame cap.

A naive fix—calling `finalize_within_budget` directly—would have stopped running `update_terrain_lod_visibility` through `app.update()`, losing the only test that exercised that full system with more than one ready chunk. Adding a brand-new `Res<TerrainBatchFinalizeBudget>` parameter directly to `update_terrain_lod_visibility` ran into a second snag: after #1235 merged, the system was already at **16 parameters**, Bevy's maximum system tuple size.

PR #1252 solves both constraints cleanly by tucking the optional `TerrainBatchFinalizeBudget` resource inside the existing `LodBatchVisibility` `SystemParam` struct and exposing `finalize_budget_micros()`:

```rust
// crates/engine/src/streaming/terrain_batching.rs
impl LodBatchVisibility<'_, '_> {
    pub(super) fn finalize_budget_micros(&self, default_micros: u64) -> u64 {
        self.finalize_budget
            .as_deref()
            .map_or(default_micros, |override_budget| override_budget.0)
    }
}

```

The test now inserts `TerrainBatchFinalizeBudget(u64::MAX)` and runs `app.update()`, asserting that `terrain_batch_activated_chunks` increments by `2` and that both chunks finalize in one update. As a nice bonus, caching `config.max_commit_micros_per_frame` once in `lod.rs` lowered `EngineConfig.max_commit_micros_per_frame`'s `boundary_ratchet` reach count from `10` to `9` (baseline revision `9`).

_Implemented in [#1252](https://github.com/Mudcrab-Team/mudcrab/pull/1252) (closes #1247) by `@Sresende-UX`, merged by `@TaylorTurnerIT`._

## Marking Unbuilt Platform Targets as Planned (#1286)

Previously, `docs/specs/meta/platforms.md` described Flatpak, AppImage, Linux ARM64, Android, and iOS/iPadOS alongside the desktop builds in a way that read as if all of them were already being produced. PR #1286 closes #680 by adding an explicit **Status** column matching the actual release workflow:

| Platform     | Architecture              | Build Target           | Status             |
| ------------ | ------------------------- | ---------------------- | ------------------ |
| Windows      | `x86_64`                  | Native `.exe`          | **Built**          |
| Linux        | `x86_64`                  | Native Binary          | **Built**          |
| macOS        | `x86_64` (Intel)          | `.tar.gz` archive      | **Built**          |
| macOS        | `aarch64` (Apple Silicon) | `.tar.gz` archive      | **Built**          |
| Linux        | `aarch64`                 | Native Binary          | Planned (no owner) |
| Linux        | —                         | Flatpak / AppImage     | Planned (no owner) |
| Android      | `aarch64` (ARM64)         | Native `.apk` / `.aab` | Planned (no owner) |
| iOS / iPadOS | `aarch64`                 | Native `.ipa` bundle   | Planned (no owner) |

The Linux, Android, and iOS prose sections were also reworded so unbuilt formats clearly read as planned rather than shipped.

_Implemented in [#1286](https://github.com/Mudcrab-Team/mudcrab/pull/1286) (closes #680) by `@altAaalt`, merged by `@TaylorTurnerIT`._

## What's Next?

A few open follow-ups from this week's pull requests are worth watching:

- **In-game fog check (#1277):** Visual verification under `--visual-profile skyrim` to confirm the `0.8333333` blended fog scaling matches retail opaque horizons in live scenes.

- **Below-terrain water culling (#1037):** Once the engine skips water planes buried beneath terrain, `FlatWater::from_terrain` can safely align with the converter's wider `[-2^31, +2^31)` `XCLW` range from #1255.

- **Upstream Bevy KTX2 fixes:** Tracking [bevy#26295](https://github.com/bevyengine/bevy/issues/26295) and [bevy#26777](https://github.com/bevyengine/bevy/issues/26777) before retiring the vendored `bevy_image` copy.

If you're interested in contributing to Mudcrab—or adopting one of the unowned planned platform targets—drop by the [Mudcrab GitHub repository](https://github.com/Mudcrab-Team/mudcrab) and open an issue or pull request.
