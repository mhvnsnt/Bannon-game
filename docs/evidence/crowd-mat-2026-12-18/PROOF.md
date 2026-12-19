# Crowd + mat proof — 2026-12-18 (lane/handcuff-crowdmat-dec18, base 3c2d523)

Run: `OUT_DIR=docs/evidence/crowd-mat-2026-12-18 node tools/harness/crowd_mat_proof.cjs`
(NWC_2K pinned, phone arena LOD, perf tier 4, real match started, entrances skipped via chip.)

## Verified live (run 1)
- NO-PROCEDURAL GATE: PASS at 200.9s (real 2K ring kit + arena attached, procedural hidden).
- Crowd: mode 2k-real, 14/14 real bodies, 32 variants, 550 fans, LOD tiers {2:35, 3:220, 4:295} (LOD/bob untouched).
- Dressing: 72 body InstancedMeshes carry the UV-masked dress shader, 550/550 instances have
  saturated dress instance colours (samples e.g. [0.351,0.135,0.604] purple, [0,0.538,0.573] teal,
  [0.291,0.612,0.743] blue) — shirt UV region takes the colour, pants dark navy derivative, skin untouched.
- Ring mat: color #d4c0f0 (was 75% show-colour crush), normalScale [0.15,0.15] capped,
  envMapIntensity 0.45, real canvas map + normal map present.

## Screenshots: NOT captured (named failure)
Run 1 OOM-killed at first page.screenshot (target crashed) after gate PASS + LIVE dump.
Runs 2-3 (leaner viewport/heap) starved on a loaded VM — gate evaluates timed out, killed.
Re-run the harness on a quiet machine for broadcast/crowd-close/mat-angle tiles + eye-check.

## Before -> after values
- Mat tint blend 0.75 -> 0.32 (MAT_TINT + arena-builder override); mat normalScale full -> 0.15; env cap 0.45.
- Procedural mat canvas base #1e2830/#0c0a18/#2c2420 -> #36434f/#272040/#4d4238; border alpha 0.95 -> 0.55;
  logo alpha 0.95 -> 0.62; vignette 0.22 -> 0.10 (procedural stays non-default; gate unchanged).
- Real crowd: grey shirt/pants texture uncoloured (pale bowl) -> per-instance saturated dress colours
  (white/grey entries removed from palette), envMapIntensity capped 0.35, head colour 0xffffff -> 0xece6df.
- Fallback crowds: torso lum 0.85+R*0.3 -> 0.60+R*0.22, head 0.9 -> 0.68, hair 1.0 -> 0.78, phone 2.5/3.0 -> 1.4/1.5.
- Cheap-material tier now carries the dress shader onto the Lambert clone (was dropping it).

Build: node scripts/build_web.cjs --check = BUILD UP TO DATE (145,407 lines).
Parity: node scripts/verify_parity.cjs = PARITY OK (BANNON_v150.html = index.html = public/index.html).
