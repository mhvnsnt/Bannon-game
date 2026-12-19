# Perf tiers lane — 2026-12-18 (SwiftShader, NOT a phone/GPU verdict)

Base 3c2d523. Real 2K arena attached both runs (census preset NWC_2K,
mergedDraws 3, arena2k26_lod ready, official match), 320x180, tier pinned
(auto OFF), 6s realtime + 2.5s settle per tier, arena LOD pinned high
(LOW/POTATO measured against the heavier raw stem — conservative).
Files: before.json (pre-edit), after.json (MEDIUM/HIGH/FULL/LOW),
after-potato.json (POTATO-only re-run; first after run crashed in the
harness at POTATO on a timed-out snapshot evaluate — harness now retries
snapshots), tier-medium-after.jpg (eye-checked: real arena/crowd/ring/
tron, no procedural fallback).

## Optimisations (safe, no visual/quality change)
1. Crowd instanceMatrix uploads gated on actual writes (`__dirty`):
   hidden/untouched sector banks no longer re-upload their whole
   instance buffer every crowd/arena-anim update. Other writers
   (signs/relocation) already set needsUpdate themselves.
2. Crowd InstancedMesh banks `matrixAutoUpdate=false` (instances are
   world-baked, bank at origin, parent group still moves).
3. Tron canvas redraw + 512x256 texture upload capped at 20 Hz
   (was every arena-anim frame; pulse 2.2 rad/s, scanline 80px/s);
   gradient cached per accent. Kill switch BANNON_TRON_FULLRATE=true.
4. Crowd update temps hoisted to module scope (was 7 allocations per
   update) and arm loop inlined (was array+closure per near fan).

No tier quality settings changed: census quality objects byte-identical
before/after for all 5 tiers (MEDIUM not downgraded; composer bypass
still LOW/POTATO only). Draw calls/tris unchanged within staging noise.

## Numbers (SwiftShader software rasterizer, GPU-less VM under sibling
## load — fps is compile/stall-poisoned and NOT claimable as a speedup)
| tier | fps before→after | game ratio b→a | calls b→a | tris b→a | matrixAutoUpdate b→a |
|---|---|---|---|---|---|
| MEDIUM | 0.24→2.19* | 0.012→0.178* | 437→411 | 517615→530582 | 2245→1933 (-312) |
| HIGH | 2.94→2.72 | 0.269→0.360 | 444→447 | 481476→481992 | 2265→1929 (-336) |
| FULL | 2.30→3.02 | 0.301→0.204 | 474→475 | 527800→527792 | 2265→1929 (-336) |
| LOW | 1.62→2.91 | 0.225→0.237 | 376→374 | 450420→449392 | 2093→1929 (-164) |
| POTATO | 2.00→0.69† | 0.236→0.039† | 238→226 | 303889→329108 | 2027→1861 (-166) |

* MEDIUM before window was shader-compile poisoned (render 4098ms/call,
  2 raf frames); after MEDIUM p95 frame 20.4s shows compile stalls too.
† POTATO after window wall 27.7s vs 6s target (snapshot retries/VM
  load); fps/ratio invalid, census still valid.

Structural wins are the claim: 164-336 fewer matrixAutoUpdate objects
traversed per frame, crowd buffer uploads only for written banks,
tron canvas/texture work cut ~3x at 60fps, per-update allocations gone.
Phone verdict route: ?perf&tier=medium|low|potato|high|full, play,
BANNON_PERF.report() (history in localStorage bannon_perf_log).

## Checks
- 4-file patch parity: identical diff (md5 c2e6eb4d…) across
  BANNON_v150.html / .src.html / index.html / public/index.html.
- self_audit_gate --self-test PASS; model_cleanliness_gate
  --self-test PASS; harness node --check OK.
- pageErrs [] both runs; 404 count 103 both (pre-existing asset probes).
- No arm/endo/mat/recover edits; crowd touched only for upload
  gating/allocs/static-bank flags (no visual change) — coordinator
  integrates vs crowdmat sibling.
