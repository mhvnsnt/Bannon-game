# Perf ranked 1–4 + anim self-audit (2026-12-17)

Base: `mhvnsnt/Bannon-game` main `3e404042`, merged with self-audit gate
`aa960e50` (PR #5) before landing. Owner rejected laggy/unwatchable video
and models glitching/resetting every frame.

## Ranked 1–4 implemented

1. **Single quality tier owner** — `BANNON_PERF` is the only tier system.
   Its tier table now carries every lever: lights, shadow lights/casters,
   pixel ratio, cheap materials, bloom, composer, shadow-map size, crowd
   quality cap + LOD bias + update rate + sectors, arena LOD stem,
   anisotropy. It publishes `window.BANNON_QUALITY` +
   `window.__composerBypass` at eval and on every apply.
   - `BANNON_GFX` (separate LOW/MED/HIGH in localStorage, own light/pr/
     shadow/ambient writes, 4 s watch + buildArena re-apply) is replaced
     by a delegating shim: `set(LOW/MED/HIGH)` maps to owner tiers,
     stats report owner state. No competing writes remain.
   - `src/modules/perf_match.js` no longer steps tier or raises the fps
     target at fight start; it only executes the owner's anisotropy cap.
   - Crowd initial/effective quality = min(content request, owner cap);
     show-def `setQuality()` cannot outvote the owner.
   - Arena stem reads `BANNON_QUALITY.arenaLod` (MEDIUM+ raw
     `arena2k26`, LOW/POTATO phone `arena2k26_lod`); device test is only
     a fallback if the owner never loaded.
   - Tier re-apply triggers on lit-lights-over-budget or mesh growth
     (≥5 s apart, no max-3 cap); arena attach + crowd bake notify
     `BANNON_PERF.reapply()` (execution trigger only).
   - **Normal tier not downgraded:** MEDIUM keeps PBR materials, composer
     ON (grade+gamma), shadow map 1024, crowd medium/1500, raw arena
     stem, pr 1.5. Bloom only FULL/HIGH (as before).
2. **Composer bypass on low tier** — LOW/POTATO render direct
   (`renderer.render`), no RenderPass target, no grade/gamma full-screen
   passes. MEDIUM+ keeps the composer. Note: reality-check distortion
   pass also does not show on LOW/POTATO (it lives in the composer).
3. **Crowd LOD by tier** — new `potato` crowd quality (real cap 550;
   low 800 / medium 1500 / high 3000 unchanged), LOD bias +1 at
   LOW/POTATO, crowd update every 2nd frame (LOW) / 3rd (POTATO),
   sector folding POTATO 1 / LOW 2 / MEDIUM+ 4 (measured 252 crowd draw
   calls for 550 fans at 4 sectors). Trade-off, disclosed: fewer sectors
   = less frustum culling, whole-crowd tris drawn from some angles.
4. **Arena merge/materials** — shared-material cache (category+accent,
   screen by accent, texmap by map|normal|emissive combo) replaces a new
   MeshStandardMaterial per mesh. `mergeStaticArena()` merges visible
   static single-material non-transparent meshes sharing
   material+attribute signature+receiveShadow+renderOrder (buckets ≥4),
   baking transforms; originals hidden, never deleted. Screen/tron/led/
   movie/letter names and ent_letters/logo/wm31 textures excluded
   (reskin safety). Kill switch `window.BANNON_ARENA_MERGE_OFF=true`
   before attach. Merged geometry is a copy (memory +).

## Measured (same harness conditions, POTATO pin, 448×252, SwiftShader)

Conditions are NOT a phone/GPU verdict: SwiftShader software rasterizer
on a GPU-less VM with parallel lanes running (load avg 6–44 during runs,
repeated OOM page-crashes). FPS numbers are contention-skewed and are
reported as measured, not as a clean A/B.

Before (main `3e404042`): tier POTATO but GFX tier MED, pr 1.0,
shadowMap enabled PCFSoft, 8 lit lights, 178 casters; composer ON
(Render/Grade/Gamma on); scene 1197 meshes / 707 visible, 552 unique
materials, arena 110 meshes / 110 unique materials, 664,760 tris;
crowd quality **medium** ignoring the POTATO pin, 1500 fans, 270 draw
calls, 235,556 tris. Realtime 0.24 render FPS under load ~18
(corefix2's earlier same-tier run: 2.73 FPS).

After (this change): pr 0.75, composerBypass true, shadow off,
0 casters, 4 visible lights (ambient/hemi + 2), canvas 336×189;
323 draw calls, ~340k tris, 68 programs; scene 1254 meshes / 597
visible, 448 unique materials, **arena 113 meshes / 12 visible /
5 unique materials, 101 merged into 3 draws**; crowd potato,
550 fans, 84,353 tris staged / 59,796 realtime, LOD bias 1,
update every 3rd frame. Realtime 1.24 render FPS, game-speed ratio
0.152 (15 s window, parallel-lane contention). Tier sweep: MEDIUM
composer ON + PBR restored (Standard 392 / Lambert 3), LOW bypass +
Lambert, POTATO bypass + pr 0.75 + shadow off.

Sector folding landed after that after-run; its draw-call reduction
(~252 → ~64 expected at POTATO) is **not yet measured** — rerun
`tools/harness/perf_ranked.cjs` when the VM has headroom.

## Anim self-audit (owner 21:34: resetting every frame)

Gate landed by PR #5 (`tools/harness/self_audit_gate.cjs`, adversarial
self-test 13/13, re-verified this lane) + game fixes (e.repeat guard,
ANIMFIX 1.7.2 resume-not-restart + loco hysteresis) + harness resets
removed. This lane's independent per-sim-step audit
(`tools/harness/anim_audit.cjs`, before the merge) measured the defect
on `3e404042`: **GATE FAIL** — BANNON 464 velocity reversals, 101 root
jumps, 7 facing snaps, idle shoulder joint stepping 0.22 m in one
1/60 step alternating two poses every 4 steps; VIPER 282 reversals.
Neither fighter is rig2k (BANNON_rigged/VIPER are Mixamo-class), the
ANIMFIX mixReact 2K proxy never became ready in that run (frames 0), so
idle/walk were STATECLIP BOX_IDLE + procedural puppet + SOURCE_IK +
DE-POP (3,978 clamps). Clip phase itself was smooth (trace: BOX_IDLE
phase advancing evenly, weight 1) — the reset is downstream pose-writer
alternation, not clip restart. Writer isolation (toggle segments) and
the full gate PASS + proof video are **not yet claimed**: every live
capture attempt this session OOM-killed or eval-timed-out under
parallel-lane memory pressure (Godot/blender/other Chromes; available
RAM repeatedly <1 GB), including NO_RENDER telemetry runs. Harness
hardening landed here: NO_RENDER warmup no longer renders, HEAP_MB env,
BLOCK_HEAVY telemetry route (disclosed), ARENA_PRESET pinned against
show-rotation arena rebuilds (disclosed) in both proof harnesses.

**No video with resetting is presented.** Rerun when headroom exists:
`REALTIME_BOOT=1 node tools/harness/selfaudit_proof.cjs` (exit code =
gate verdict; video + gate.json/telemetry.json in OUT_DIR), then
`LABEL=after-ranked CAPTURE_FRAMES=270 TIER_SWEEP=1 node
tools/harness/perf_ranked.cjs` for the FPS/video pair.

## Still broken / limits (named)

- No complete gate PASS or smooth proof video yet (OOM above).
- Idle A/B pose alternation root writer not yet isolated (toggle run
  blocked by OOM); do not call movement fixed.
- Arena stem is boot-locked: mid-match tier drop does not reload the
  arena GLB.
- Crowd sparser on POTATO by design (550 vs 1500).
- Direct-render colour on LOW/POTATO bypasses grade+gamma; tier
  screenshots captured, eye-check vs MEDIUM still owed on a clean run.
- Realtime FPS on real device (`?tier=potato` / `?perf`) is the verdict
  route; SwiftShader numbers above are not it.

## Ranked next

1. Gate PASS + proof video on a quiet VM (commands above); isolate the
   idle pose writer with `TOGGLES=1 node tools/harness/anim_audit.cjs`.
2. KTX2 / audience texture downscale; IBL off low tiers.
3. Crowd bucket/body merging to cut remaining crowd draw calls.
4. Arena merged-geometry memory: dispose hidden originals' geometry
   after merge verification.

## Gate run 2026-12-17 late (merged code, NO_RENDER telemetry, 441 frames)

First complete gate run: **FAIL, 16 fail events / 4 warns** — root-jump
@310 both fighters (0.55/0.66 m in one frame), model-jump @311
(1.11/0.94 m), model-jumps during lift/throw (@361–413, 0.40–0.51 m),
state-restart VIPER stumble @252. Root cause of @310 found in code:
grapple-escape success teleported both roots (`this.x -= pushDir*0.65;
by.x += pushDir*0.55`). Fixed: knockback velocity separation
(`ESCAPE_PUSH_V`), no placement teleport. Also found the gate was
blind to joints on BANNON/VIPER (telemetry only sampled `J_*` 2K bone
names; both proof bodies are Mixamo) — telemetry now maps mixamorig
bones onto the gate's `J_` vocabulary. Lift/throw model-jumps (paired
clip pelvis travelling metres from the fighter root, then snapping)
remain open. Rerun after the escape fix was killed by VM memory
pressure mid-capture; gate PASS still not claimed.
