# The Announce Desk

Mars's order (2026-11-22 ~12:03): set up the commentary desk with the characters.
This is the DESK ITSELF — the models seated at the real 2K26 announce table,
positioned from the 2K26 propset. Character wiring (roster entries, movesets,
everybody selectable as a fighter) is the working-game coordinator's job, not
this brick's: `BANNON_ANNOUNCE_DESK` assigns no roster entries and touches no
moveset data.

**v1.2.0 — furniture convergence (lane (g6), PR #406).** The desk FURNITURE is
owned by lane (g6)'s `BANNON_ARENA_PARTS_2K` brick: the 0006 table + 4408
cover + 4409 monitors ×3 + 0075 lights ×3 + 0012 chairs ×3 at (0,0,6.525).
This brick owns the PEOPLE + the seating + the branding skirts: when the (g6)
cluster is live, this brick builds NO furniture and seats the team behind
(g6)'s table. When (g6) is absent, disabled, or not attached (procedural mode
is 2K-only for (g6); or #406 not merged yet), this brick builds the SAME 0006
cluster itself from (g6)'s repo GLB paths as a fallback. **This PR lands NO
furniture GLBs** — all 29 arena GLBs are (g6)'s. Merge #406 first.

## The team (proposal — Mars decides)

Seat 1 is screen-left, seat 2 center, seat 3 screen-right (from the hard cam).

| Seat | Who | Why |
|---|---|---|
| 1 — color | **Corey Graves** | Real 2K26 commentator; his 2K26 model is in hand (`corey_graves/default_attire.glb`, 1.85 m). The engine's color rotation already includes him by role. |
| 2 — play-by-play (center) | **Michael Cole** | Mars's order: "Michael Cole is the commentator model." Center seat is the WWE lead-commentator convention. 1.75 m, rigged 2K26 (`michael_cole/default_attire.glb`). Note: the canon play-by-play VOICE is Commentator Marks (voice-only, no model); Cole is the seat MODEL. Voices and models are separate systems. |
| 3 — color | **Cody Callahan** | His engine role IS `COMMENTARY_VOICE_B` ("Color (Commentator B)", look 'SUIT'). Both suit GLBs switch at the desk (see below). |
| Rotation | **Booker T / Wade Barrett** | Both have 2K26 announcer attires in hand (`booker_t_announcer`, `wade_barrett_announcer`) and are real 2K26 commentators. The brick swaps them into the color seats via `setSeatOccupant(seat, key)`. |
| Ring announcer (standing) | **Mike Rome** | The creator's ANNOUNCER picker already defaults to Mike Rome; his 2K26 model is in hand (1.85 m). He stands ringside at the base of the front-right ring steps (~(4.2, 0, 4.2)), facing the ring — his waiting spot. In-ring intros are match logic, not the desk. |
| Referee (standing) | **John Cone** | Senior WWE ref; his 2K26 model is in hand (1.80 m). He stands ringside between the desk and the timekeeper area (~(−3.4, 0, 7.6)), facing the ring. The in-ring ref is match logic. Alternates in hand: Rod Zapata, Ryan Tran, Shawn Bennett, Victoria D'Errico. |
| GM | **Cody Callahan (dual role)** | The engine already casts him as `COLOR_CODY`, role 'Color / Manic GM'. Manager ≠ GM in general, but the engine's own data already makes Cody the on-screen authority voice; a second GM figure would contradict the books' Corporate Structure setup, where Cody is the authority. No separate GM seat. |

Differing proposal (working-game lane i4, PR #371, MERGED): its
`commentary_teams.json` names Referee 00 2019 (charId 255, the BANNON_REF GLB)
as the primary ref and lists WWE GM figures (Adam Pearce, Nick Aldis, Ava,
Anonymous GM, Stephanie, Triple H, Shawn Michaels — all Tier-4, models
pending) as GM slots. The desk brick reads that JSON for role data when it
serves, so the two lanes agree on roles; the seat defaults above are this
lane's proposal. Mars reconciles.

## Cody's suits

Cody Callahan has 3 GLBs; the 2 suits are the desk models (identified by the
cody-models lane, renders shown to Mars 2026-11-22 ~15:00):

- **Suit A — sober** (`assets/models/CODY_sober_repaired.glb`): blue/black plaid
  suit, white shirt, black dress shoes.
- **Suit B — stressed** (`assets/models/CODY_stressed_repaired.glb`): dark
  burgundy/maroon solid suit, white shirt, sneakers, haggard/wide-eyed face.
- **Gear** (`CODY_gear_skinned.glb`): wrestling gear (trunks + boots) — NOT a
  desk model.

Both suit GLBs preload; the switch is an instant visibility flip via
`BANNON_ANNOUNCE_DESK.setCodySuit('sober' | 'stressed')`. The suit state is
shared with `BANNON_DESK` (PR #371) through localStorage key `bannonDeskSuit`,
and its per-match bell flip drives the seated Cody too. Cody Callahan is NOT
Cody Rhodes (Rhodes is a different character with his own 2K26 suit).

Caveats (cody-models lane + this lane's bake): the `_repaired` GLBs carry
~19/12 NaN floats (~6 verts each) and a stray Icosphere object (the renders
are clean; the brick hides `Icosphere` meshes on load). **Cody's rest pose is
a twisted zombie** — the left arm points forward-down (hand z +0.37) and the
right arm points back-down (hand z −0.38), both hanging at the centreline
(measured from the mesh regions, not the bones) — so the FK baker uses
asymmetric arm rotations for him (left shoulder −19°, right shoulder −88°).
The legs are twisted the same way: the left leg starts forward (LeftUpLeg
z +0.106) and the right leg starts back (RightUpLeg z −0.114), so the legs
are asymmetric too (left thigh −85°, right thigh −107°, right shin +102° —
a symmetric −85° left the right knee 0.18 low and the right foot 0.21 below
the left, lifting the whole body 0.24 above the seat; the first bake's
hipAboveSeat was 0.319, now 0.139, both knees at hip height). The baker also
drops the smeared Tripo Hips weight on leg-dominant verts (the auto-rigger
puts ~25–30% Hips weight down the thigh). The right knee sits 0.20 behind
the left (the rest pelvis is twisted) — hidden behind the table from the
front. Three of his hand bones (`bone_10`, `bone_17`, `bone_19`) carry WRONG IBMs
(IBM ≠ restWorld⁻¹) — they stretch hand verts under skeleton posing, which is
one more reason the desk bakes by FK (the FK baker never touches IBMs).

## The table: 0006 via (g6) — and the 9404 evidence

v1.1.0 built the **9404 EmissiveAT** table, on the propset census: 9404 is the
table in EVERY standard 2K26 gameplay broadcast set
(`PropsSet_Gameplay_EmissiveAT_0`, `Double_EmissiveAT`,
`EmissiveAT_4th_Commentary`, `EmissiveAT_ChampPedestal`,
`501_Gameplay_2K25AT_SD` (+ NoPedestal), and the deprecated PrimeCart
variants), while **0006 + 0007** appear in exactly ONE propset
(`PropsSet_Gameplay_EliminationChamber` — a DOUBLE desk: two 0006 tables at
x=±1.60 m, each with a 0007 cover, FIVE chairs, NO monitors). That evidence
stands, and the 9404 measurements are preserved in the propset JSON under
`variants`.

v1.2.0 defers to (g6)'s **0006** default per the coordinator's steer
(2026-11-22 ~20:11): (g6) landed the whole desk cluster (0006 + 4408 cover +
4409 monitors + 0075 lights + 0012 chairs) in PR #406, and the desk seats the
team behind it. 9404 remains available as a `setTable('9404')` variant on the
(g6) brick — the seating is identical (same slot, same chairs), so switching
the default later is a one-line (g6) change, not a desk change. The 0006 is
also the clean table: no WWE marks (the 9404/9409 variants carry WWE scratch
marks on their leg textures — lane (h)'s follow-up, see Branding).

Other table variants (all in PR #406; the (g6) brick owns them): 4400
(Table_19), 9409 (same shell as 9404), 9422 (WM41 curved desk).

## Measurements

Source: `assets/reference/wwe2k26/arenas/propset-announce-desk.json`
(raw propset values + the frame map + mapped placements) and the (g6)
registry (`BANNON_ARENA_PARTS_2K.REGISTRY`). Frame map (proven by the
ring-steps lane): `pos_ring = (x_cm, -y_cm, -z_cm)/100`,
`yaw_ring = -yaw_propset`. The (g6) coords (PropsSet_501/940) agree with
EmissiveAT_0 to 3 decimals except the side monitors.

| Part | Ring position (m) | Yaw | Notes |
|---|---|---|---|
| 0006 table | (0, 0, +6.525) | 0° | top y=0.778, 2.489 m wide, 7,197 tris, 4 textures |
| 4408 cover | (0, +0.75, +6.525) | 0° | 2.465 × 0.28 × 0.597 m, 254 tris, sits on the table top |
| 0012 chair L (Graves) | (−0.879, 0, +7.553) | 180° | seat 0.45 m |
| 0012 chair C (Cole) | (−0.045, 0, +7.565) | 210° | seat 0.45 m |
| 0012 chair R (Cody) | (+0.811, 0, +7.585) | 160° | seat 0.45 m |
| 4409 monitors ×3 | (0, +0.756, +6.52) / (−0.835, +0.769, +6.644) / (+0.843, +0.767, +6.622) | 0°/+20°/−20° | pitch −15° |
| 0075 lights ×3 | (0.18/0.65/−0.65, +0.77, +6.475) | 0° | |
| Rome (standing) | (4.2, 0, 4.2) | −135° | TUNED standby spot |
| Cone (standing) | (−3.4, 0, 7.6) | 156° | TUNED standby spot |

The desk sits at +Z (hard-cam/front side, opposite the stage) — the real WWE
layout. The old engine desk (`mdickie/desk.glb` at (0,0,−5.4)) was on the
wrong side and the wrong distance; the brick replaces it as the broadcast
desk. The `BANNON_WEAPONS` ANNOUNCE_DESK weapon def is untouched (a match
weapon, not furniture — the working-game lane owns weapon spawns).

**Chair-yaw finding.** The 0012 chair GLB faces +Z (backrest at −Z —
measured on the raw GLB: backrest verts y>0.85 have z-centroid −0.248; the
seat extends to +0.421). The propset chair yaws (20°/0°/−30°) read naively
through the frame map would face the chairs AWAY from the ring, so the desk
uses `yaw_ring = 180° − yaw_propset` (160°/180°/210°). Render-verified (see
evidence). **(g6)'s brick uses the uncorrected yaws (−20°/0°/+30°) — its live
chairs face away from the ring.** Their own table close-up render shows the
chairs facing the ring, so their render and their brick disagree; the brick is
what ships. This brick corrects the (g6) chairs at runtime (conditional: only
when |yaw| < 90°, so the correction self-disables if (g6) fixes their brick)
and seats the team at the corrected yaws. Flagged to the coordinator for a
(g6) fix; the harness measures the backrest from the GLB so the finding is
checked, not assumed.

**Seated pose — BAKED STATIC GLBs (v1.1.0).** The 2K26 rigs CANNOT be posed
live: their GLB node positions are non-anatomical (the leg chain spirals UP
to y=2.07, the spine chain goes DOWN, the shoulder sits at knee height), so
the crowd brick's `SEAT_POSE` collapses them — verified in Blender and in
exact three.js math (Cole's posed feet at −0.42, knees above the hips). The
deforming bones are the `H_*` helpers + J_Knee/J_Foot/J_Spine/J_Chest/J_Head;
J_Leg/J_Shoulder/J_Neck are near-weightless. The desk GLBs are therefore baked
by forward kinematics (`bake_seated.py`) with anatomical pivots measured from
each mesh (region-end method: knee = top of the J_Knee region ~0.59, ankle =
top of the J_Foot region, shoulder/elbow from the helper regions, hip = the
J_Hips node). Vertices deform by blending the part matrices with the skin
weights. The output is a static posed GLB: no skeleton, no JOINTS/WEIGHTS.
The `vector` joint (skin joint 0, a static bone at the origin) carries the
shoe weight in the 2K26 sources — the baker strips it and renormalizes (the
same defect class as the Vince M '98/suit gloves+shoes, PR #308). Live posing
returns when the universal-rig re-rig lands (plan + spec merged as #378).

**Placement is by FEET CONTACT** (group y = −feetY × scale): the seat height
does not scale with the model, so hipAboveSeat placement leaves the feet
floating by 0.45×(1−scale) (5 cm for Cole). Feet-on-the-floor is the visible
constraint; the small buttocks sink is hidden inside the chair. Derived seated
hipAboveSeat: Cole 0.078, Graves 0.115, Booker 0.102, Wade 0.089, Cody 0.139.
Scale comes from the STANDING raw height — the seated GLB's Box3 height is the
seated height, so Box3 scaling would overscale ~18%.

**Facing.** All desk models face glTF +Z at yaw 0 — verified by the toe-bone
test (the toe bone sits forward of the foot bone) for both the 2K26 rig and
Cody's Mixamo rig, and by the crowd brick's fan-yaw formula
(`atan2(-x, -z)`). An earlier nose-based probe wrongly read Cody as facing
−Z (hair/beard beat the nose); the toe bone is unambiguous. (Caveat: Cody's
toe delta's largest component is X (+0.132), so his facing may be slightly
diagonal — the renders show him facing the camera correctly.)

## Textures

- **Desk props:** the (g6) furniture GLBs ARE textured (0006: 4 JPEG images;
  4408: 2; 4409/0075/0012: 1 each). This lane ALSO built textured versions of
  the 9404/0012/4409/0075 (DDS → JPEG q88; the prop DDS files are headerless
  raw BC1, mip 0 first — decoded via `dds_wrap.py` + Pillow), but they are
  NOT landed: (g6)'s files are the same assets, and landing mine again under
  different names would be duplicates (forbidden by the coordinator's steer).
  Normal maps are NOT wired anywhere yet (DXT5nm needs a channel swizzle + B
  reconstruction).
- **Characters:** all 2K26 character GLBs in-repo are TEXTURELESS (images: 0,
  single `2k26_default` material) — the repo-wide white-mannequin issue. The
  brick assigns interim flat per-mesh materials (suit/shirt/skin by mesh
  name: `M_Jacket`, `M_Bottoms`, `M_Head`, `M_Hair`, …). Real character
  textures are the texture program's job. Cody's suit GLBs ARE textured
  (3 embedded images each).
- **Branding:** the default 0006 table is CLEAN (no WWE marks). The brick
  hangs two overlay skirt planes (2.40 × 0.70 m) on the LIVE table's
  front/back faces, drawn with the branding brick's own generator
  (`BANNON_BRANDING.generators.drawTableArt` + `resolveContext` +
  `heroForContext`) — per-show Bannon art, not mark coverage. The skirt
  z-offsets come from the live table's Box3 at hang time, so all five table
  variants work; the skirts re-hang when the variant changes ((g6) rebuilds
  the desk group on every variant change) and re-draw when the show changes.
  The overlay approach (not drawing into the table texture) is forced by the
  tiled UVs — measured on the 9404 (u spans 0..1.96 on every face, no clean
  front-panel UV rect). The variant tables 9404/9409 carry WWE scratch marks
  on their LEG textures — covering those is lane (h)'s follow-up, not this
  brick's (the skirts cover the front/back faces, not the legs). The real 2K
  textures are never hand-edited. The brick exposes the live table's first
  material as `BANNON_ANNOUNCE_DESK.tableMaterial()` for lane (h).

## Interop

- **BANNON_ARENA_PARTS_2K (lane (g6), PR #406, OPEN — merge first).** Owns
  the desk furniture. This brick defers to it when its cluster is attached
  (`status().attached`), waits while it loads (`partsPending` — building the
  fallback during the load would double the furniture when (g6) swaps in),
  removes its fallback when (g6) attaches, and corrects (g6)'s backwards
  chair yaws at runtime (see above). The fallback builds the same 0006
  cluster from (g6)'s repo GLB paths; if they 404 (#406 not merged yet) the
  furniture fails gracefully and the people still seat. (g6)'s brick also
  removes the branding brick's procedural table — but only once per attach,
  so a show change re-adds it behind (g6)'s back; this brick's poll covers
  that gap.
- **BANNON_DESK (working-game lane i4, PR #371, MERGED).** Seats the team
  STANDING behind the MDickie desk at (0,0,−5.4) and explicitly defers the
  seated broadcast desk to the arena side. This brick IS that follow-up: it
  seats the team behind the real table and detaches i4's standing figure
  groups from the scene (their 33 ms update loop re-shows hidden groups
  during fights, so hiding is not enough; the detach poll is the only robust
  handoff without editing their brick). When this brick is kill-switched
  off, the detach stops and i4's desk resumes. Role data comes from
  `assets/data/commentary_teams.json` when it serves (same seats at land
  time).
- **BANNON_BRANDING (lane (h), PR #397, MERGED).** Provides the table-art
  generator used for the overlay skirts, and builds a procedural announce
  table (`BANNON_ANNOUNCE_TABLE` at x −3.6, z 9.3) that this brick's poll
  detaches whenever the real desk is present (removal + a guarded
  `BPHYS.rebuildRing()` — hiding is not enough, BPHYS bakes from arenaGroup
  regardless of visibility). The clean fix for lane (h) is one line in
  `ensureTable` (see the brick header); until then the poll is the handoff.

## Files

This PR lands (no furniture GLBs — (g6) owns those):

- `tools/arena/BANNON_ANNOUNCE_DESK.html` — the brick (spliced byte-identical
  into `BANNON_v150.html` + `BANNON_v150.src.html`).
- `assets/reference/wwe2k26/glb/arena/desk_cole_seated.glb` — baked, static.
- `assets/reference/wwe2k26/glb/arena/desk_graves_seated.glb` — baked, static.
- `assets/reference/wwe2k26/glb/arena/desk_booker_seated.glb` — baked, static.
- `assets/reference/wwe2k26/glb/arena/desk_wade_seated.glb` — baked, static.
- `assets/reference/wwe2k26/glb/arena/desk_cody_sober_seated.glb` — baked, static, textured.
- `assets/reference/wwe2k26/glb/arena/desk_cody_stressed_seated.glb` — baked, static, textured.
- `assets/reference/wwe2k26/glb/arena/desk_rome_standing.glb` — baked, static.
- `assets/reference/wwe2k26/glb/arena/desk_cone_standing.glb` — baked, static.
- `assets/reference/wwe2k26/arenas/propset-announce-desk.json` — source data.
- `tools/harness/announce_desk_truth.cjs` — truth harness
  (`node tools/harness/announce_desk_truth.cjs`).
- `assets/data/commentary_teams.json` — `_desk_geometry` note updated to the
  real desk geometry.
- `docs/announce-desk/evidence/` — renders (see below).

**Dependency:** PR #406 must merge first (the furniture GLBs + the
`BANNON_ARENA_PARTS_2K` brick). Without it, the desk team still seats but the
furniture is absent until #406 lands.

## Evidence (renders, eye-checked)

`docs/announce-desk/evidence/` — the (g6) 0006 cluster + the seated team,
rendered with the brick's interim flat materials applied (DESK_COLOR=1), so
the 2K26 announcers appear in the colors the live game shows (not white
mannequins); Cody is fully textured in both suits:

- `desk_wide.jpg` — wide ringside shot (hard-cam side): full desk + team.
- `desk_front.jpg` — front view from the ring side: faces + desk front.
- `desk_team.jpg` — full commentary team close.
- `cole_closeup.jpg` — Michael Cole seated.
- `graves_closeup.jpg` — Corey Graves seated.
- `cody_suitA.jpg` — Cody in the plaid suit (sober).
- `cody_suitB.jpg` — Cody in the maroon suit (stressed).

## Harness

`node tools/harness/announce_desk_truth.cjs` — **212 checks, all passing**
(§1–§8): the desk GLBs are the real 2K26 parts (mesh names, tri counts,
measured dims, embedded images; the chair's backrest measured from the GLB);
the brick's layout equals the propset JSON (positions + the 180-base chair
yaws; monitors against the (g6) live placements); seated contact (baked GLBs
carry no skeleton/JOINTS/WEIGHTS; feetY/rawH/hipY re-measured; feet-contact
algebra; poses actually folded); both Cody suit GLBs exist with the 58-joint
Mixamo rig + textures and the brick wires both into the switch; the brick is
spliced byte-identical into both engine files; the brick does no
roster/moveset wiring; branding (generator use, live-table skirts with Box3
offsets, built-table detach, 9404 UV tiling justification); (g6) interop
(defer/wait/fallback-removal, fallback paths are (g6)'s repo paths, no
duplicate furniture GLBs landed, chair correction logic + poll coverage).
The old engine (mdickie desk, no brick) FAILS it.

## Follow-ups (not this lane)

- (g6) chair-yaw fix: their brick should place the chairs at 160/180/210
  (the 180-base correction) instead of −20/0/+30. This brick's runtime
  correction covers the live scene until then (and self-disables when fixed).
- Variant-table leg branding (lane (h)): WWE scratch marks on the 9404/9409
  leg textures.
- 4417 AT cover, 4041 bottles, 0094 contract (dressing; no GLBs converted).
- 0013 timekeeper cart (the (g6) bell floats without it — their stated gap).
- Character textures (the texture program's job).
- Normal maps for the desk props (DXT5nm swizzle + B reconstruction).
- The 0006+0007 Chamber double-desk variant (5 chairs, no monitors).
- Live posing for the desk team (universal-rig re-rig, #378) — the desk
  characters sit still until then.
- LODs for the desk characters (~330k tris at LOD0 for 3 seated + 2 standing
  — the tri budget is the coordinators' call; the desk uses the same GLBs as
  the fighters, no unique cost beyond the instances).
- The `BANNON_WEAPONS` ANNOUNCE_DESK weapon spawn at (0,0,−5.4) (working-game
  lane's call now that the real broadcast desk is at +6.525).
