# Godot fighting-clean proof — 2026-12-19 (owner verdict follow-up)

Owner, 2026-12-19 22:42 CST, on the Godot clean locomotion proof
(main `3cb93ce`): fighters look clean standing; they must stay that
clean with every animation and movement, nothing breaking or
deforming unless 2K26 itself does it cleanly, every model, every
game. This proof puts the same two referee-clean bodies into actual
fighting: grapple, punch, throw, full source branches, closer
broadcast camera, real 2K ring kit. Proof scene in
`tools/godot-proof/`; not the full game port, no Spawn material.

## Video

`bannon-godot-fight-clean-proof.mp4` — 960x540, 468 frames, 30 fps
fixed-step, 15.6 s, sha256
`65db440f769ed7b8176455fc12362b8cfb796a572d5fe7331de68ffb95328fcc`.
Tile: `godot-fight-clean-tile.png` (idle / grapple / punch contact /
punch down / throw grip / lift / slam / down). Eye-checked frame by
frame at segment beats: bodies large in frame, fist meets forehead,
waist lock engaged, chokeslam grip-lift-slam-down reads, ropes thin
red at correct heights, no overlap/pass-through, no handcuff arms,
no resetting.

Route: idle faceoff 0.8 s → grapple → reset → punch → reset →
throw → end pose held. Resets are 0.35 s smoothstep pose blends with
a small lift so feet do not drag; they are proof-route resets, not
claimed as source get-up animations.

## Exact source clips (full branches, roots preserved)

Paired clips keep their root tracks: root carries shared-space
placement/lift; stripping it overlaps the bodies and destroys
contact. Idle root X/Z stripped as before.

| Segment | BANNON | VIPER | Frames @60 |
|---|---|---|---|
| Idle | `FE499E6930958024` | same | 0–180 window |
| Grapple: Waist Lock Grab & Lockup (2k22 source) | `7050DD59A970ECF0` lock | `7050DE59A970EEA3` front | 91 |
| Punch: Iron Knuckle Punch | `272E6877F847351A` | `C6C1DC717910F8A9` | 227 |
| Throw: Chokeslam 6 | `DB3E4EA4F1A07CC1` | `91AE3AADE5EA9AF2` | 461 |

Sampling convention unchanged (ANIMFIX): raw quaternion
`[w,x,y,z]` → `(x,-y,-z,w)`; raw translation cm → `(x,-y,-z)/100`
on TNORM rest; markers skipped; every bone reset to rest each frame
before the blended pose is applied.

## Gates, every frame

Cleanliness gate (`tools/harness/cleanliness_gate.py`, adversarial
self-test PASS) on both bodies, all seven clips, every 60 Hz source
frame: **PASS** with `--allow-fold`. Disclosure: strict mode fails
only the behind-pelvis source-fold runs (punch defender pairRun 19,
chokeslam attacker 74 / defender 29) — the source itself folds the
body in the fall/slam; stretch exactly 1.000, crush min ≥ 0.904,
discontinuity ≤ 33.8°/frame, handcuff frames 0, hinge twist 0,
area-crush fraction ≤ 0.025. `cleanliness.json`.

Route gate (`tools/godot-proof/route_gate.py`, new): every rendered
frame checked — stretch vs bind, joint jump, rotation discontinuity,
sustained handcuff, toe floor, pelvis separation, punch/grapple/
throw contact, throw lift/end state, screen framing.
**PASS, reproducible: 3 headless runs, 1 distinct frame hash**
(`3f8b2e9cc437f862…`). Movie telemetry also PASS; joint/camera
telemetry identical to headless (only screen-x differs with headless
viewport aspect). Numbers: stretch [0.9794, 1.0015], jump max
0.6134 m/frame (chokeslam slam toe at 30 fps), rotation max 72.38°,
toe Y min −0.0299 m, pelvis sep min 0.1977 m, handcuff runs [0, 0],
contact punch 0.1895 m wrist→head joint-centre (fist surface meets
forehead on screen), grapple 0.0233 m, throw 0.0443 m, receiver hips
max 1.8058 m, end hips BANNON 1.041 / VIPER 0.1684, median
body-height fraction idle 0.465 / grapple 0.400 / punch 0.401 /
throw 0.405. `route-gate.json`. Reproduce:
`tools/godot-proof/run_route_gate.sh <workdir> <json>`.

## Ring / arena (procedural shapes out)

Procedural `bannon_ring.glb` (rope Ø 0.104–0.110 m, emissive
orange-yellow, rectangular deck) removed from the scene. Real 2K
kit at authored scale, mat top y=0, kit group y=−1.067:
`ring_mat`, `led_apron` ×4, `led_corner_post` (all four posts),
`turnbuckle` + `turnbuckle_cover` ×12, `rope` ×12 (Ø 0.032 m,
source red texture untouched, heights 0.46/0.91/1.37, span half
2.496), `floor`, `floor_mattress`, `titantron`, `stairs` ×2.
GI-bake proxies, `_caa_scroll`, duplicate `_movie` pair and rope
LOD hidden by name. Arena shell `arena2k26_lod.glb` at scale 1.0
(was 0.32 miniature), duplicate `floor_`/`tron_` meshes hidden so
the textured kit originals show; shell dressed dark by name
category (screen/truss/seat/curtain). Camera: FOV 36°, distance
5.0 m, height 2.2 m, slight arc, pelvis-midpoint tracking — bodies
large, front ropes read as broadcast foreground. HUD names/life
bars stay; caption small bottom-left naming segment + clip hashes.

## Named defects / not yet

- Arena shell/hdr/curtain/wall texture mapping still not held
  (94 meshes); shell is dark dressing, not recovered 2K26 textures.
  Fetch list: `docs/ARENA_TEXTURE_LANE_2026-12-19.md`.
- No crowd, no referee in this scene yet. Audience LOD GLBs are
  held in repo (`assets/reference/wwe2k26/glb/audience/`); they need
  source placement, not hand-scattered procedural placement.
- Reset blends are proof-route resets, not source get-ups.
- Toe joint dips to −0.0299 m at worst frame (source dip + sole
  offset); no visible mat penetration at proof framing.
- Software render (llvmpipe) timing is not a device FPS verdict.
- M-Endorphin physics/variants/reversals/surfaces are not in this
  Godot scene; this is source-exact clips clean. Owner Dec 20 00:09
  / 00:10 direction (real crowd/textures/lighting, all animations
  pulled and wired, M-Endorphin systems built on, physics variance
  not canned) is the ranked next work, not claimed here.

## Ranked next

1. Crowd + referee in scene from held audience/referee material with
   source placement; arena shell texture mapping fetched/wired.
2. Cleanliness + route gates as default for every model/clip proof;
   extend route to reversal, tired variants, pin.
3. M-Endorphin physics layer on top of source-exact core (earned
   yaw/spin, surfaces, variance), then full playable match route.
