# BANNON lane G — ring/rope/apron/weapon physics (2026-12-22)

Physics layer `tools/godot-proof/ring_physics.gd`, proof scene
`ring_physics_proof.tscn`, gate `ring_physics_gate.py`,
runner `run_ring_physics.sh`. Deterministic 60 Hz, 780 frames.

## Repo-proven inputs (not invented)
- Ring kit constants from `main.gd`: mat surface y=0 (kit origin
  MAT_TOP_Y=-1.067), ROPE_Y=[0.46,0.91,1.37], ROPE_HALF=2.496,
  rope diameter 0.032 m.
- Real kit GLBs in proof: ring_mat, led_apron, led_corner_post,
  turnbuckle_cover, floor; real BANNON rig body; real 2K26 steel
  chair `assets/models/2k26/weapons/0004-dent-able-chair-black.glb`.
- Weapon mass/reach from `assets/data/weapons-2k26.json`
  K2K_STEEL_CHAIR: 3.5 kg, reach 0.75 m.
- Spring constants are engine tuning, labelled as such in code;
  never presented as 2K26 numbers. WWE 2K26 zoning/rope animation
  clips themselves are NOT in repo as wired clips — this layer is
  the physics/zone system those clips will drive (root + grab
  targets); clip extraction/wiring remains owed.

## Implemented
- Zones ring/apron/turnbuckle/floor + support heights
  (mat/apron 0, turnbuckle rope levels, floor -1.067).
- Rope spring simulation: 4 sides x 3 levels x 17 nodes, corner
  pins, tension coupling, 240 Hz substeps, grab/pull hand pin.
- Springboard: stored deflection -> launch velocity, ballistic
  flight, zone landing (apron top-rope -> ring).
- Turnbuckle climb levels -1..2 gated on corner proximity, top
  rope dive -> ring.
- Weapon: pickup radius, swing arc/tip speed/impact impulse,
  drop ballistic + bounce/friction.

## Gate PASS (gate.json)
max deflection 0.491 m, recovery <0.05 m, launch 2.61 m/s,
zones ring 514 / apron 162 / turnbuckle 44 / floor 60 frames,
climb level 2, pickup f722, swing impulse 18.8 kg m/s
(tip 5.37 m/s), weapon bounces 1.

## Proof render eye-check (proof_tile.png)
TL rope pull deflection visible on south top rope; TR apron
springboard compress; BL turnbuckle top climb; BR floor chair
pickup. Honest defects: body is bind-pose root-driven (no zoning
clip yet), caption absent in still mode, floor/apron kit areas
render pale in this proof lighting, chair dark. Full movie not
rendered (shared-CPU slow); stills + full telemetry gated.

— Muse Cape (lane G)
