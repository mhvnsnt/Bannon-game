# Lane V deep constants hunt — 2026-12-23
Owner right that values exist in 2K26; hunt result by system:
- Rope stiffness/damping/tension/breakforce: NOT in any held data file (exhaustive list in rope_physics_summary.json: Rope.mcd/mtls, ring jsfb x4, Ring_Mat.ycl, 197 bf02, 170 hkt, rope.glb, 2K22 ~444 hkt). Lives in compiled exe code. Calibrated k90/damp2.2/wave140 stays labelled calibrated. Recovery: exe binary RE (owner-held) — no internet/modding table found 2026-12-23 search.
- Rope rebound exact: capsule r0.099 L5.8 x12, friction 0, restitution 0.3984 (ring_break.hkt). 2K26 rig 25 bones, heights .4531/.9031/1.3531.
- Ring exact 2K26: mat 50kg prismatic +-0.08m friction1.75 restitution0; posts friction1.6494.
- Damage exact 2K26: HP presets 30..350 (69 rec), DamageLevel 11 triples. AttackData decoded once 18,373 rows (weapons-2k26.json meta) but dump not in repo; Oracle target MoveData/AttackData.jsfb offset 2888250206 stored245906 expanded473392.
- Weapon break exact: PropsData_BreakSettings 749 rec/259 props f3 10-130 threshold-inferred; prop gravityFactor1.875 etc; masses chair4.08 sledge10 ladder20 table5+5+20.
Wired: assets/data/2k26_physics_constants.json + gate PASS 6/6.
Oracle extraction targets with offsets in JSON (ring/ring_break/ring_pole/RopeBreak/AttackData).
— Muse Cape (lane V)
