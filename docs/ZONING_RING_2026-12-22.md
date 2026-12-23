# Ring zoning audit + build — lane D, 2026-12-22

Owner ask: ring/rope/apron/weapon physics + zoning animations (ring→apron→floor,
ring→turnbuckle→middle→top rope, all springboards: rope-grab/apron/running/corner/
inside, punches) and how WWE 2K26 code/files get into BANNON.

## How 2K26 maps in (file-proven, no source-code claim)
There is NO 2K26 source code in any held file and none is extracted. What transfers:
1. **Models**: CakeTools MDL→GLB (`tools/caketools/`, pilot 5/5 PASS Dec21);
   arena/weapon GLBs in repo (arena 7 GLB incl. bf01 parts, weapons 19 GLB paths,
   `assets/data/weapons-2k26.json` 59 weapons). TEX→DDS converter landed PR #14.
2. **Animations**: animit bank — `assets/moves/2k26/animit-move-map.json`
   8,321 named moves (7,394 confirmed / 927 unmapped; clip file-known 6,556 /
   verified 838 / unlinked 927), 5,801 decoded clip files `clips-animit/*.jgz`.
   Clips retarget onto Bannon rig (bone-map PR #12/#13); commercial tracks not
   redistributed beyond repo-held decoded data.
3. **Physics data**: decoded Havok catalogs in `top-rope/docs/decoded/2k-physics/`
   (ring mat slider ±0.08m/50kg, posts, 12 ropes/12 turnbuckles scenegraph,
   prop masses/break settings, ragdoll). 42 bakedfile01 entries (ring.hkt,
   ring_pole.hkt, AttackData, stage collision…) catalogued but NOT extracted —
   file deleted, Oracle re-extraction owed (`2K26_SOURCE_MAP.md`).
4. **Must be rebuilt** (not in any data file): rope stiffness/damping/rebound,
   zoning/state logic, springboard takeoff tuning, weapon swing/throw feel,
   punch damage numbers. BANNON_ZONING rebuilds these, calibrated, labeled.

## Inventory (denominators, animit-move-map name search, 8,321 rows)
| system | named | confirmed | clip file-known+verified | in playable code before lane D |
|---|---|---|---|---|
| springboard (all) | 161 | 161 | 161 | 0 (no springboard code found) |
| running springboard | 26 | — | — | 0 |
| corner springboard | 3 | — | — | 0 |
| apron springboard by name | 0 | 0 | 0 | 0 — use apron+springboard sets |
| apron moves | 121 | 71 | 71 | partial (AIR_STATES apron flag) |
| rope moves | 272 | 204 | 204 | rope lean/tangle partial |
| middle-rope | 118 | 97 | 97 | midrope flag only |
| top-rope | 59 | 27 | 27 | perch flag only |
| turnbuckle | 11 | 9 | 9 | 0 zoning |
| ring exit/out | 12 | 12 | 12 | ropeexit flag only |
| rope climb | 12 | 12 | 12 | climb flag only |
| punches | 186 | 149 | 149 | strikes wired (2k26-strikes) |
| weapon-named | 162 | 55 | 55 | BANNON_WEAPONS_2K pickup/swing/throw/break |
| whip | 67 | 33 | 33 | partial |
Categories: dive 489, corner 652, rope 186, apron 55, springboard 50, whip 25.
Existing: BANNON_MOVEMENT zone clamp + AIR_STATES {dive,vault,climb,midrope,
perch,falling,apron,ropeexit}; BANNON_WEAPONS_2K (mass/integrity/break, stackable
tables, ladder watch); arena shell textured PR #10. Missing before lane D:
zone graph, legal-transition enforcement, springboard system, rope spring sim.

## Built this lane
- `src/modules/BANNON_ZONING.js`: 9 zones, 23-edge transition graph, BFS path
  (ring→apron→floor, floor→…→top_rope), zoneAt(), 17-node rope spring/wave,
  ballistic body/weapon step with zone ground heights, springboard velocities
  (running/corner/apron/rope-grab/inside).
- `assets/data/zoning_anim_refs.json`: per-edge proven clip refs (name,
  motion_id, clip_file) generated from animit-move-map, file-known/verified only.
- `tools/zoning/zoning_gate.cjs`: **PASS 62/62** — zone probes, all owner paths,
  no floor→top teleport, 19/19 anim-ref edges populated, rope peak bow 0.147m
  settles <0.02m/2s ends pinned, springboards land ring (apron apex 1.72m,
  running 1.58m, corner 2.20m), thrown weapon lands floor.
- Proof: `docs/evidence/zoning-dec22/proof.png` eye-checked (zone diagram +
  trajectories; NOT in-engine render).

## Honest FAIL / owed
- ~~Not spliced into playable HTML~~ **SPLICED lane H 2026-12-22**: manifest-listed
  last (45 modules), build_web --check GREEN, dist/index/public parity identical,
  dist diff +278/-0 insertion-only; adapter wraps zoneAction/updateZone/
  startClimb/startDive/exitAerial, validates+records transitions, classifies
  springboard variants, ?zoning=1 overlay. Evidence
  docs/evidence/zoning-splice-dec22/. ~~Still owed: in-game screenshot,
  springboard takeoff feeding dive arc~~ **DONE lane L3 2026-12-22**:
  BANNON_ZONING v1.2.0 takeoff velocity (table x rope-coil x sprint)
  drives ballistic dive arc, apex/landing gated 90/90, ?zoning=1 overlay
  screenshot captured + eye-checked (docs/evidence/zoning-dive-l3-dec22/).
- Anim refs are linkage, not yet played per-transition in engine; apron→floor
  and floor→apron have no dedicated named transition clips (0 by name) —
  nearest apron set referenced, dedicated clips owed from unmapped 927.
- Rope constants calibrated, not extracted; ring.hkt/AttackData extraction owed.
- Weapon physics: ballistic+break exist; held-weapon vs rope/apron zone
  interactions not yet gated.

— Muse Cape (lane D zoning)
