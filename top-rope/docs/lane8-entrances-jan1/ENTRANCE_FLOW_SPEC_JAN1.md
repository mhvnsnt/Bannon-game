# Top Rope Lane 8 — Entrances + Animation Clean Gate — Jan 1 2027
Sign: Muse Fringe. For Savi attach. Owner v1086 verdict: same scripted fight
start every video, animations glitchy/buggy, entering walking through
crowd/barricade, no actual WWE 2K26 entrances, hand scratch.
Law: pre-done first, ALL WWE 2K26 base, his stuff on top, no hand-built
substitute entrances. This pack is spec + gate + audit; it invents NO
entrance motion. Every motion slot below binds a held 2K26 clip or is named
missing plain.

## Held audit (verified counts, prior lanes)
- Prematch/entrance sentinel clips 146/146 (prematch.clips 90 +
  ring_announcer.clips 56, anim26_54_base), sentinel 65535 provenance-only,
  never CAM-bind, never name. Pack 01 Dec26, 159 entries.
- Apron-entry unique clips 71/71 (292 CAM rows): apron, step-thru
  apron->ring, rope climbs Normal/Quick/Slow/Rear/Five Star/Giant/IYO SKY,
  roll/slide in-out. Pack 02 Dec26.
- Rope-corner unique clips 358/358 (3,735 CAM rows). Pack 03 Dec26.
- Zoning-edge variant clips 89/89, 15 zoning edges. Caveat: several edge
  clips are named moves (apron_to_floor = Apron Guillotine Drop), NOT pure
  locomotion; pack 02 is the entrance/apron locomotion source.
- Crowd clips 691/691 (anim26_42/43_base, crowd.clips), wired Dec20 on 64
  textured bodies; referee 106/106. Crowd seat placement uses labelled rows
  because NO source seat transforms are held.
- Clips overall 6,405 + 216 pairs; CAM bound 1,684/14,999 (audit lane).
- Rope rig held: 25-bone, spacing .208m, heights .453/.903/1.353m,
  dia .0322m; Havok capsules r.099 L5.8 restitution .3984 friction 0;
  posts r.0834. NO rope stiffness/damping in 2K data (compiled code), 0 held.
- Entrance timelines/registry/names/assignments + prematch set pieces were
  packed in pack 01 Dec26 (159 entries total incl. 146 clips); no separate
  verified count of complete per-wrestler entrance packages exists in the
  audited records. Entrance packages = PARTIAL (audit lane Jan1).

## Exact missing, zeros plain (attach-ready held = 0)
- Complete per-wrestler 2K26 entrance packages (stage pose + ramp walk +
  ringside + apron + ropes + ring pose as one profile): 0 attach-ready.
  Held pieces are prematch sentinel + apron/rope-corner clips above.
- Pyro effect packages/cue data: 0. Trons (titantron/ribbon/wall/stage/
  ramp/apron/post video): 0. Entrance music/theme audio + cue offsets: 0.
  Entrance lighting rigs/cues: 0. Nameplate/GFX packages: 0.
- Stage/ramp/barricade arena geometry with source collision: 0 verified
  attach-ready in audited packs (arena geometry may exist in repo tree;
  no verified entrance-path collision volume set is held).
- Crowd seat transforms: 0 (labelled rows in use). Crowd/barricade
  collision volumes: 0 held — this pack specifies them parametrically.
- Pure locomotion floor->apron step-up take separately named in CAM: 0;
  closest held = pack 02 apron/climb/step-thru + prematch.
- Native grip-IK/attachment table: 0. CAM unresolved 8,139 records /
  5,246 motions still extraction-owed (lane1 targets).
- 2K state-machine graph: 0. Entrance camera cut data: 0.

## Pre-done pull routes (mod community, free first)
- Aurora Forge free 2-Series (auroraforge.live): CAK Archive Explorer/
  Foundry extract, Entrance Entry Studio (edit templates/create new),
  Advanced Entrance Profile tools (entrance/victory/camera/lighting/event/
  presentation), GFX tools (titantrons, banners, aprons, stages,
  barricades), CLIPS Editor (2K26 animation), Custom Animation/Cutscene
  (CLIPS+ADEFS packages), Show Asset/Arena Effects incl. lasers,
  2K19-to-2K26 Animation Converter for entrance/victory motions.
  3-Series supporter build carries newest editors; free 2-Series first.
- TheLab (github.com/Carldvaz/TheLab): ArenaLab, AudienceLab (crowd data),
  BoothLab; arena packs (.arenalab) bundle arena + crowd + entrances +
  booths. Route for stage/ramp/barricade/crowd placement data.
- Gorilla Studio (github.com/R4veZer0/Gorilla): custom music/video injector,
  stock path index 321,236 paths/15 CAKs — route to locate tron/music/
  pyro asset paths before extraction.
- Extraction order: entrance profile records first (they name the motion,
  tron, music, pyro, lighting, camera IDs), then only the referenced
  assets. Never bulk-clone; disk ~64%.

## Entrance flow (attach-ready spec; data in entrance_flow.json)
Coordinate frame: meters, origin ring center at mat top, +Z toward stage,
+X stage-left from broadcast camera. All zone bounds parametric in
collision_volumes.json, scaled from arena profile, never hard-coded per
video. Swept character capsule (r=.32m, h=1.8m default, per-body scaled)
tested against every solid volume EVERY frame; any penetration = FAIL
(animation_clean_gate.py), no walk-through crowd/barricade ever.

Stages (each binds held clip or named-missing slot):
1. STAGE_REVEAL — spawn behind curtain/stage mark, stage pose/taunt.
   Music+tron+lighting+pyro cues fire here (slots, currently 0 held).
2. RAMP_WALK — ramp corridor only; corridor side volumes solid; facing ==
   velocity; ramp slope foot-IK; no lateral exit except barricade gap.
3. BARRICADE_GAP — the ONLY opening in the barricade ring; gap width
   >= 1.2m; barricade segments either side solid AABB; crowd volumes
   behind barricade solid, crowd bodies visual-only inside them.
4. RINGSIDE_AISLE — aisle between barricade and apron skirt; ringside
   taunt optional (variant); apron skirt + ring posts solid.
5. APRON_STEP_UP — pack 02 apron/step-up clip; feet land apron top,
   gate sole contact; no phasing through skirt.
6. THROUGH_ROPES — pack 02 step-thru clip; rope capsules pass-through
   ONLY inside this clip's marked window with rope deflection; outside
   window ropes solid. Heights .453/.903/1.353 held.
7. RING_POSE — corner/center pose, then to start zone (own corner or
   center per variant); opponent already in ring waits per variant
   (corner lean / pace / sit on ropes / shadowbox — held idle/loco).
8. FACEOFF / BELL — referee prematch clip (146 pack), announcer intro,
   varied faceoff distance/gesture, bell. Fight state graph (lane7)
   takes over; entrance never hard-cuts into identical fight start.

## Varied starts — kill the same scripted start
Per-match seed drives, recorded in match fingerprint:
- Entrant order (champion last by default, variant: challenger last,
  simultaneous tag, run-in during opponent entrance).
- Entrance variant per wrestler: FULL / RAMP_JOIN (already walking) /
  RINGSIDE_JOIN / IN_RING_WAIT / LIGHTS_OUT_REVEAL / CHAMPION_BELT.
- Camera cut set + timing jitter, crowd reaction level, taunt timing,
  opponent wait behavior, faceoff variant, referee position.
- Anti-repeat gate: fingerprint (order+variants+camera+faceoff+seed
  bucket) must differ from previous 5 matches; identical = FAIL, reseed.
  Same scripted start two videos running is a gate failure, not a style.

## Animation clean gate (animation_clean_gate.py, runnable)
Per-frame checks on exported frame data (format in script docstring):
bone reset/teleport, phase restart outside loop point, blend-weight jump,
facing snap + facing-vs-velocity, foot slide while planted, root jump,
bone stretch, floor penetration, solid-volume penetration (crowd/
barricade/ropes outside pass window). Thresholds in gate_thresholds.json.
Run: python3 animation_clean_gate.py --selftest  (clean PASS, glitchy FAIL)
     python3 animation_clean_gate.py frames.json [--volumes volumes.json]
Exit 0 PASS, 1 FAIL with per-frame named defects. Every entrance clip,
every transition, every fight clip passes this gate before attach;
a FAIL clip is quarantined with named reason, never shown as fixed.

## Ranked Savi wiring order
1. Collision volumes + swept capsule on entrance path (barricade gap,
   crowd blocks, ramp corridor) — kills walk-through first.
2. Entrance flow states 1-8 binding pack 01/02/03 clips + prematch
   referee/announcer; missing slots stay empty, never hand-animated.
3. Animation clean gate in attach pipeline; quarantine FAILs named.
4. Varied-start seed + anti-repeat fingerprint gate.
5. Aurora Entrance Entry Studio / Advanced Entrance Profile extraction:
   per-wrestler profiles, then referenced pyro/tron/music/lighting/camera.
6. TheLab AudienceLab/ArenaLab crowd+arena placement replacing labelled
   rows; stage/ramp/barricade source geometry+collision.
7. Champion/tag/run-in variants, victory entrances reuse same flow.

— Muse Fringe
