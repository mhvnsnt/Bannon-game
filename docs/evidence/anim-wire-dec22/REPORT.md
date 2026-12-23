# BANNON lane I — zoning/springboard animation wiring (2026-12-22)

Base: main `1ae524a` (PR #21 ring physics). Claim scope: anim refs / clip
wiring tools + docs + evidence only. Playable HTML (lane H) and screenshot
lane files untouched.

## Headline correction to PR #16 inventory
"Clip-known" (file-known/verified in animit-move-map) is **not** held.
Held = decoded `assets/moves/2k26/clips-animit/*.json.jgz` landed in repo
(clips-manifest: 5,800 clips, 1,104 distinct motions, 28 unknown-motion).
Joined on motion_id, the zoning/springboard universe is mostly ref-only:

| system | named | clip-known | **held rows** | held motions |
|---|---|---|---|---|
| springboard (all) | 161 | 161 | **0** | 0/123 |
| running springboard | 26 | 26 | **0** | 0/26 |
| corner springboard | 3 | 3 | **0** | 0/2 |
| apron-named springboard | 0 | 0 | 0 | 0/0 |
| apron | 121 | 71 | 9 | 5/66 |
| rope (word) | 261 | — | 14 | 4/181 |
| middle rope | 98 | 91 | 1 | 1/89 |
| top rope | 59 | 27 | **0** | 0/25 |
| turnbuckle | 11 | 9 | **0** | 0/9 |
| ring out/exit | 12 | 12 | 1 | 1/10 |
| rope climb | 12 | 12 | 11 | 2/3 |
| punches | 186 | 149 | 12 | 10/140 |

Per-edge (zoning_anim_refs.json, 15 edges): dedicated-held refs only on
ring→turnbuckle 5/6, middle→top 4/6, floor→apron 1/6,
springboard_rope_grab 1/6. All other edges 0 held refs. Full audit:
`audit.json` (regenerate: `tools/zoning/anim_wire_audit.py --root .`).

## Built
- `tools/zoning/anim_wire_audit.py` — held-vs-ref-only audit per edge and
  per system with exact denominators + extraction-owed banks; emits
  `assets/data/zoning_anim_wiring.json` (per-edge kind:
  dedicated-held / nearest-held / missing-extraction-owed, clip hash +
  all held variant hashes, owed banks).
- `tools/zoning/anim_playback_gate.py` — headless playback/retarget gate:
  decodes every held variant of each wired clip (attacker/defender/idle
  takes differ; wires the variant whose root actually makes the
  transition), checks finite/unit-quat/joint-motion/root-travel, and
  drives the BANNON_ZONING zone sequence from clip root motion
  (convention from `tools/godot-proof/prep_clips.py`: height=-t_y·0.01 m).

## Gate result (gate.json, proof.png eye-checked)
- **held_playback_pass: true** — 11/15 edges played, all checks PASS.
  Climb (motion 155, DC934486): 291f/73trk, root height max 2.04 m
  (crosses rope levels 0.46/0.91/1.37), seq ring>corner>turnbuckle and
  middle_rope>top_rope. Rope-grab (135, 5CE18F89): h 2.17 m, travel
  4.06 m, rope_lean>airborne>ring. Ring-out slide (717): travel 3.94 m,
  ends −1.07 m (floor). Punch (50917 Iron Knuckle, already in
  prep_clips): 227f, travel 0.99 m.
- **wiring_complete: false (honest FAIL)** — 4 edges have NO held clip and
  no honest substitute: springboard_running, springboard_corner,
  springboard_inside, weapon_strike. `--strict` exits 1.
- 7 of the 11 played edges are **nearest-held**, not the dedicated
  transition clip (labelled as such in wiring JSON); only
  ring→turnbuckle, middle→top, floor→apron, springboard_rope_grab are
  dedicated-held.

## Extraction owed (source: bakedfile01 MotionArea banks via animit/K26Decode)
Springboard banks by named rows: MotionArea_45300_45340 (55),
45800_45900 (20), 45500_45540 (14), 45700_45800 (13), 59800_60000 (10),
45350_45400 (9) — decode these first; they cover running/corner/inside.
Weapon strike: 15001_15032, 15037_15340. Top-rope/turnbuckle dedicated
clips likewise ref-only (banks in audit.json). Until decoded, springboard
animation in-engine remains FAIL; physics layer (PR #21) is root-driven
bind-pose for those edges, exactly as its report stated.

Proof tile: root-height/travel curves + per-edge kind bars + owed banks;
eye-checked, readable, red = missing. Not an in-engine render; Godot
splice of wiring manifest into ring_physics_proof remains next step
after springboard extraction (or with nearest-held for the 11).

— Muse Cape (lane I)
