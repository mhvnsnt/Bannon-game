# Arena tint step + run distance matching — 2026-12-18 (lane B)

Harness: `tools/harness/tint_run_proof.cjs` (real game boot, NWC_2K phone-LOD
arena, POTATO pin, fixed 1/30 capture steps; boot/staging reused from
grapple_depth_proof, disclosed there). Raw: `before-tint.log`, `before.json`,
`after-tint.log`, `after-run.json` in this folder.

## 1. Arena tint step

Cause: three writers fought over the ambient. Arena mood / book-show tint /
arena-sys retune wrote `__arenaAmbient` directly; BANNON_PERF folded dropped
lights into the ambient from a stale captured base and re-applied it on tier
change / arena-attach re-apply — one-frame tint step, declared mood stomped.

Fix (single tier/lighting owner): `BANNON_PERF.declareAmbient(hex, intensity)`
is now how mood/book/retune declare the ambient base; only BANNON_PERF writes
final light values, and every change after boot (tier change, re-apply,
declared mood) eases lights + ambient colour/intensity over 900 ms
(smoothstep, interval-driven so capture virtual clock advances it per step).
Lights first seen with a newly attached arena snap to tier target (no prior
tint to step from); known lights ease. Boot apply stays instant.

Measured max per-step delta (1/30 game-second steps):

| change | before amb Δi / Δcolour / light Δi | after |
|---|---|---|
| tier re-apply at POTATO | 0 / **0.7384** / 0 | 0.0003 / 0.0002 / 0.0057 |
| POTATO → MEDIUM | 0 / 0.0439 / **0.800** | 0.0001 / 0.0002 / 0.0066 |
| declare cathedral 0x552222/0.32 | **0.230 / 0.6751** / 0.230 | 0 / 0.0060 / 0 |
| tier re-apply after declare | **0.230 / 0.6751** (mood stomped back to 0.55) | 0 / 0 / 0 (no stomp) |
| declare back white/0.55 | 0 / **0.2765** / 0 | 0 / 0.0236 / 0 |

No step: worst after-delta is 0.024 colour / 0.007 light per step, spread
over the 900 ms ease. Values-over-time series are in the logs (`ambSeries`).

## 2. Run speed distance matching

Cause: ANIMFIX loco bands were jog ≥1.95, run ≥3.4 m/s, but `move2D` tops out
at 1.35 walk / 2.43 run (1.35×1.8) — the real 2K26 run clip (5650EBD5, native
4.37 m/s) never played in the ring; running showed the jog clip.

Fix (ANIMFIX v1.7.3, brick + inline copy): bands matched to attainable
speeds — jogMin 1.70, runMin 2.15 (walk measured 1.53, run 2.76 on the sim
clock; hysteresis unchanged). Playback rate stays `groundSpeed/nativeSpeed`,
so stride length × cadence = ground speed by construction. Gameplay speed
unchanged; no grapple/idle changes.

Measured (STING rig2k body, hold d+r, steady third of the run):

- dominant clip: **run 5650EBD59002ACA0** (32/32 steady frames)
- ground speed: **2.393 m/s** real time (2.43 nominal), 2.722 m/s sim clock
- clip rate 0.623 × native 4.37 = **2.722 m/s** stride speed = measured
  ground speed (0.0% mismatch)
- stride: 2.53 m per clip cycle (two steps, ~1.27 m/step), foot-plant gap
  measured 2.532 m same-foot

## Gates

- `node scripts/build_web.cjs --check` GREEN; `verify_parity.cjs` OK.
- `self_audit_gate.cjs --self-test` PASS (13/13).
- Live self-audit proof (`selfaudit_proof.cjs`): NOT PASS claimed. NO_RENDER
  route fails from idle frame 1 (joint discontinuity + staging root-jump,
  pre-existing route/staging issue; this lane touches no idle/grapple code);
  full-render route OOM-killed at capture frame 525/543 under lane
  contention before the gate verdict. Gate self-test passes; tint+run
  harness verdict PASS (exit 0).

Deletions: none. Files changed are listed in the commit.
