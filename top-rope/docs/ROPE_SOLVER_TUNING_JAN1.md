# Rope / mat / apron solver tuning — Jan 1 2027 (Lane 4/5)

Muse Fringe. Owner verdict on v1054 (Jan 1 2027): ropes spread into a big
unnatural oval on ring entry, no real physics; order: get it all done
working 100%. This lane delivers the solver method, tuned values, and a
measurement harness that proves no oval. Wiring these values into the
playable build is the integration lane's step; the module is plain JS with
no dependencies (`top-rope/physics/rope_solver.js`).

## Source truth — read this first

- **Held from 2K data** (`docs/decoded/2k-physics/rope_physics_summary.json`):
  rope capsules r 0.099 m, length 5.8 m, restitution 0.3984, friction 0;
  posts r 0.0834 m; mat 50 kg prismatic, travel ±0.08 m, friction 0.5,
  restitution 0.3984; rope rig 25 bones, 0.208 m spacing, heights
  0.4531 / 0.9031 / 1.3531 m, diameter 0.0322 m.
- **Measured from the 2K26 kit** (`docs/GAP_LIST_ROPES_VIOLENCE.md` item 1):
  sag ≈ 0.056 m, thrown-body bow ≈ 0.2 m, snap-back ≈ 1 s.
- **Stiffness source: zero.** No rope stiffness, damping, tension, rest
  length or spring constant exists in any 2K22/2K26 data file reachable
  here; it is compiled engine code with no pre-done public equivalent.
  Every stiffness/damping/tension number below is **tuned by this lane**
  against the held + measured envelope and real-ring references. None of
  it is claimed as 2K source.

## Method (pre-done, public)

- Havok's solver is a velocity-based Projected Gauss-Seidel (PGS) solver
  with Baumgarte stabilization: positional error correction via `tau`
  (∝ dt²) and `damping` (∝ dt), so stiffness changes with timestep unless
  `m_adjustSolverSettingsBasedOnTimestep` is on with
  `m_expectedDeltaTime` set (Havok, "How Havok's Constraint Solver Works:
  PGS, Baumgarte Stabilization, and Production-Scale Solving",
  havok.com/blog/how-havoks-constraint-solver-works-pgs-baumgarte).
- For the rope chain itself, XPBD compliance (Macklin, Müller, Chentanez
  2016) gives stiffness in physical units independent of step/iteration
  count, and many small substeps with few iterations each beat one big
  step with many iterations (Macklin et al. 2019, "Small Steps in Physics
  Simulation"). The shipped chain uses 40 substeps × 2 iterations at
  60 Hz; sweeps showed 20×1 is visibly too soft (press 0.16 m) and 80×1
  matches 40×2 at double cost.
- Real-ring references for targets: midspan moves about 1–2 in under firm
  hand pressure; top rope dips 2–3 in when stepped on; working tension
  cited 175–225 lbf per rope (boxingweightclasses.org ring-rope guides;
  harold-williams.com ring maintenance). These are secondary sources,
  used only as tuning targets, never as 2K values.

## The anti-oval fix

The oval failure is a whole-side displacement shape: every node on the
side moves, most at midspan, like a sine/ellipse. Measured shape metrics
at equal amplitude: displacement 1 m from the body is 0.79× the max, and
the bulge width (FWHM) is 3.12 m of the 4.992 m side.

Shipped entry spread is a **localized, capped, critically damped**
separation field: Gaussian σ = 0.22 m centred on the entering body,
per-rope displacement hard-capped at 0.09 m, spring 2600 N/m per node,
damping ratio 1.0 (no oscillation, no bloom). Adjacent ropes move in
opposite directions; ends stay anchored through turnbuckle compliance.
Measured: localization 0.07× at 1 m, FWHM 0.62 m, max per-rope
displacement 0.051 m, gap gain 0.104 m (clear gap 0.52 m between rope
surfaces — more than a torso needs), ropes back to rest within 1 s.

## Tuned values (all TUNED, none 2K source)

| Value | Setting | Why |
|---|---|---|
| Pretension | 1200 N (~270 lbf) | Press/lean targets; above cited real range because game sag is visual |
| Axial stiffness EA | 220,000 N | Segment compliance 9.45e-7 m/N |
| Linear mass | 1.1 kg/m | Sets sag + wave speed together |
| Bend compliance | 1.0e-5 m/N | Anti-kink; softer values visibly soften the whole rope |
| Turnbuckle compliance | 4.0e-6 m/N | ~4 mm anchor give at 1000 N |
| Velocity damping | 2.2 /s | Snap-back settles < 1 s |
| Substeps × iterations | 40 × 2 @60 Hz | Small-steps sweep winner |
| Entry σ / cap / k / ζ | 0.22 m / 0.09 m / 2600 N/m / 1.0 | Anti-oval, above |
| Whip impulse coupling | 0.06 of m(1+e)v over 0.25 s | Bow ≈ 0.26 m; rebound set by held restitution |
| Mat spring / ζ / stop | 90,000 N/m / 0.28 / 420,000 N/m past 0.055 m | Slam stays inside held ±0.08 m |
| Apron stiffness | 900,000 N/m | Rigid platform; **no held apron data exists** |

Tradeoff named plainly: matching the measured 0.056 m sag exactly makes
the press test too soft (0.074 m at 49 N). Shipped sag is 0.034 m, press
0.057 m, lean bow 0.194 m — press/lean/bow (what the owner sees in
motion) win over static sag.

Whip model named plainly: the held Havok capsule is a restitution
material, so rebound ratio is exactly the held 0.3984 and the coupled
impulse fraction bows the chain. A free 100 kg mass on a spring (the
naive model) measured 0.65 m bow and 0.85 rebound ratio in this harness
— that is the unnatural feel, and it is not the held model.

## PGS / Baumgarte equivalents (for a Havok-style velocity solver)

From the same tuned k/c at dt = 1/60 (CFM = 1/(dt·k + c),
ERP = dt·k/(dt·k + c), tau ≈ ERP/dt). Retune per timestep or enable
adaptive solver settings with expectedDeltaTime = 1/60.

| Constraint | k (N/m) | c (N·s/m) | CFM | ERP | tau (/s) |
|---|---|---|---|---|---|
| Rope segment | 1,057,692 | 49.2 | 5.66e-5 | 0.997 | 59.8 |
| Entry spread | 2,600 | 48.8 | 0.01086 | 0.470 | 28.2 |
| Body contact | 45,000 | 2,333 | 3.24e-4 | 0.243 | 14.6 |
| Mat | 90,000 | 2,058 | 2.81e-4 | 0.422 | 25.3 |

PGS iteration guidance: 10 solver iterations for the chain rows if run
as PGS; the shipped XPBD path uses 40 substeps × 2 instead.

## Measured proof (harness, 26/26 checks)

`node top-rope/physics/rope_solver_harness.js` — full numbers in
`top-rope/physics/rope_solver_results.json`.

- Sag 0.034 m; hand press 49 N → 0.057 m; lean 220 N → bow 0.194 m;
  snap-back residual at 1 s: 0.001 m.
- Whip 100 kg @ 4.5 m/s: max bow 0.256 m, rebound ratio 0.3984 (held),
  bow residual at 2 s: 0.001 m.
- Entry midspan and quarter-span: gap gain 0.104 m, max per-rope
  displacement 0.051 m, localization @1 m 0.07 / 0.09 (oval: 0.79),
  FWHM 0.62 m (oval: 3.12 m), return residual ≤ 0.025 m at 1 s.
- Springboard 90 kg near corner: dip 0.144 m, clearance to middle rope
  0.295 m (no collapse through the 0.45 m gap).
- Mat: standing 100 kg compression 0.011 m; 0.8 m slam max compression
  0.072 m inside held ±0.08 m; rebound 1.29 m/s; settles clean.
- Apron: 100 kg standing deflection 0.001 m.
- Perf: 12 ropes with LOD (4 full-rate + 8 idle) 3.7 ms/frame on this
  shared VM; all-full-rate 7.4 ms/frame here, faster on desktop/phone JS.

## Exact gaps

1. **Stiffness/damping/tension source: zero in 2K data** (compiled code).
   Values above are tuned, labelled, and reproducible via the harness —
   not recovered source. Only a decomp of the engine binary changes this.
2. Apron physics: no held data; rigid-platform assumption labelled.
3. Solver is proven in the harness, **not yet wired into the playable
   build** — integration (replace oval spread call sites with
   `RopeChain.spread`, drive bow from `RopeImpact`, mat from `MatSolver`)
   is the next lane's step, with in-game video proof owed to the owner.
4. Body coupling is a point/impulse model, not full ragdoll capsules;
   per-limb rope contact needs the ragdoll lane's bodies.

## Ranked next

1. Wire into playable build + in-game entry/whip/springboard video proof
   (owner eye-check is the real gate; harness numbers are the floor).
2. Per-limb capsule contact against the chain (ragdoll lane bodies).
3. Rope-break / barbed / exploding variants on this chain (gap list
   items 10–11) once base ropes pass owner eye-check.
4. Engine-binary decomp hunt for true stiffness constants (only route to
   source values; long shot, do not block 1–3 on it).

— Muse Fringe
