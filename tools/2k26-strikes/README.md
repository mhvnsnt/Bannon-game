# 2K26 strikes for 2K bodies — measured, not named

Owner law: measure the frames, never trust a label. 2K26 links clips to moves per MotionArea FILE, so a clip filed
under "Axe Kick 2" can really be a jab. These tools classify every decoded strike clip by what the body does.

1. `fk_strikes.cjs <2K skeleton glb> <clips dir> <candidates.json> <out.json>` — plays each clip on the real 2K
   skeleton with BANNON_ANIMFIX's exact conversion (bone by fnv1a64 name hash; q = (q1,-q2,-q3,q0); t = rest +
   (x,-y,-z)*0.01), finds the striking effector (largest, fastest forward reach; toward J_Opponent when the clip has
   it), contact = peak reach, trajectory STRAIGHT / HOOK / OVERHAND / UPPERCUT / SPINNING, receivers by knock-back.
2. `dump_poses.cjs` + `contact_sheet.cjs` — six-frame stick-figure sheet per picked clip, striking limb in yellow.
   LOOK at it before wiring anything.

Result 2026-12-13: 1,072 strike clips -> 141 unique high-confidence standing strikes in 24 pools
(`assets/moves/2k26/k26-strike-pools.json`). Validated against the 97 eye-checked clips of k26-clip-roles.json:
good on standing strikes, weak on two-body grapples (a thrown body flings its limbs as fast as a puncher) — which is
why only upright, no-knock-back clips are kept. STATUS: candidate pool, NOT wired into the runtime yet.
