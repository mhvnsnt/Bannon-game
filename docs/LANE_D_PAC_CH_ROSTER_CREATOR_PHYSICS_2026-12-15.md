# Bannon lane D: pac/ch fetch + roster 76 re-sweep + creator/physics — 2026-12-15

Base: mhvnsnt/Bannon-game main `355da46`, board 45% (unchanged by this
lane; no percentage moves without playable/video proof). Own clone
`~/workspace/bannon-laneD` (blobless, no checkout, 6.0 MB) verified at
355da46. Owner go-ahead build/boot/record is on record (Dec 15, 2026
13:28 CST, as relayed in this lane's tasking).

**Execution stop, stated plainly:** after the clone, the cloned content
failed an execution-risk check in this session, with an instruction not
to check out, build, boot, record, or run git commands inside it, and to
ask the owner in plain words before going ahead. So this lane did the
repo/web/static work below and did **not** boot the game or record a new
video. No static-video claim is made. The creator/physics input-driven
video and the in-game 76 boot re-sweep are the first job once the owner
says go ahead and run it anyway. Existing videos in `~/workspace/bannon/`
were not re-claimed as this lane's proof.

Disk note: home quota was exceeded at lane start (48 GB filesystem-free,
quota full; parallel lanes). Regenerable npm cache (~261 MB) was cleaned,
which let the clone land. Web search then failed on the same quota
(tool-output spool), so the web leg below rests on the Dec 15 Expand D
search already in `docs/PROP_TEXTURES_MULTISET_2026-12-15.md`, re-checked
against repos today; the failed searches were not repeated.

## 6. pac/ch retail fetch: not held anywhere searched; exact remainder

Baseline correction: prop textures are **41/42**, not 7/42. Current main
tree: `assets/reference/wwe2k19/glb/props/` holds 83 GLBs = 42 originals
+ 41 `*_textured.glb`. The one remainder is 9012 Toni Storm glasses
(ships no DDS in its prop PAC; wants `glasses.dds` + `glasses_n.dds`
from the Toni Storm ch PAC). ch textures stay **0/7**.

Repo-first search, re-run this lane (Dec 15 evening CST):

- GitHub code search `user:mhvnsnt` (205 repos listed): `ch10002` 0,
  `ch10102` 0, `tx10002` 0, `glasses.dds` 0.
- Recursive trees: Bannon-game (12,226 paths, not truncated) hits are
  only the landed ch GLBs (`ch10002_0000/001A/001B/4E22`,
  `ch10102_0000/4E22`, kick3 + 57_mpc animated variants), the 9012 prop
  GLB, and lane-4 evidence. Bannon-play (505), wwe-wrestler-models
  (5,647), wrestling-game (10,987), off-the-top-rope (7): no hits.
  WWE-2k-repo root is 2k26-raw/assets/docs/tools, no pac/ch.
- Old Bannon `alt-sources/MANIFEST.tsv` (32,422 lines): 0 lines matching
  `pac/ch|ch10002|ch10102|tx10002`. The WWE 2K19 Essential Pack `pac/`
  in that manifest is menu 675, mov 176, arena 163, root 2, misc/prop/
  string 1 each — no `ch/`. `glasses` hits are 2K22 prop MDLs, not DDS.
- Local workspace find (bannon*, top-rope-cak-extract,
  xxxsl-2k-cas-decode): only lane-4 evidence mp4/png and the animated
  ch10002 GLB. No `.pac`, no `glasses.dds`.

Web/modding leg: today's searches failed on disk quota (above).
Expand D's Dec 15 search stands: retail sizes identified
(`ch10002.pac` 3.14 MB, `ch10102.pac` 12.91 MB in a full-game listing);
the only direct ch10002 download found was a modded Rock replacement
zip on Smacktalks (elbow-pad variant, no tx10002) — not retail, not
substituted, same verdict here.

Exact fetch remainder (unchanged, named so it can be closed in one pass):
from the owner's own WWE 2K19 install / Steam depot `pac/ch/` folder —
`ch10002.pac`, `tx10002.pac` (ch10002's textures live in the separate
tx archive; its unpacked tree has no 000A texture archive), and
`ch10102.pac` (carries `000A.bin`, 19,111,792 B, sha256
e00ba1753b62941814d3c334dd9083e23ff6838d52207a07ce8a9e60bccfcef0 in the
held index). Then pac_unpack + the YOBJ param decode already proven in
the multiset doc embeds ch 0/7 -> 7/7 and 9012 (41/42 -> 42/42) in one
pass, chunked + manifest/hash if big. Texture names wanted are already
decoded (`all_color`, `all_color_mr`, `head_mr`, `eye_n`, `eye_ov`,
`eye_mr`, `underwear_mr`, `l_kneepad_mr`, `r_kneepad_mr`, `shoes_mr`;
9012: `glasses`, `glasses_n`). Nothing was faked or substituted.

## 7a. Roster re-sweep: 76 actual roster characters, static leg done

Denominator, actual game roster only: Dec 14 sweep table 108 rows
(`docs/WIRING_ROUNDS.md`) − 29 candidate proposals − 3 non-characters
(RYUJI_TATSU owner-removed Dec 15; SUICIDEMDICKIE and
SUMMER_BUTTERFLYMAIME, still 0 occurrences in `BANNON_v150.src.html`
today) = **76**. No non-roster character is counted or presented.

Static re-sweep on current main (355da46), per-character rows in
`docs/evidence/lane-d-2026-12-15/roster76-static-resweep.json`:

- All **76/76** have a `CHAR_MODEL_DEFAULTS` entry in shipped code
  (357 keys total). Table-only defaults: 0.
- Default GLB present in Bannon-game git: **74/76** (173,671,580 B
  total; manifest delivery 72 `in_bannon_game_git` byte-exact + 2
  intentional variants: CAIN_ELIAS attire01 2,652,572 B vs archive
  27,643,320 B phone-sized, TITAN attire01 8,719,200 B vs 8,719,440 B).
- Default GLB sync-from-source only: **2/76** — JAGER
  `assets/characters/jager/jager_attire01.glb` (8,443,852 B) and
  KIKO_TANAKA `assets/characters/kiko_tanaka/kiko_tanaka_attire02.glb`
  (26,889,304 B), both in asset-manifest v2 verified against the old
  Bannon archive trees. Accounted delivery: 76/76; in-git: 74/76.
- Default changes since the Dec 14 table, exactly 3: JAGER fallback
  KOBRA body -> his own `jager_attire01.glb`; KIKO_TANAKA attire01 ->
  attire02; MDICKIE_LEGEND `mdickie_legend_default.glb` ->
  `mdickie_legend_rigged.glb` (in git).
- RYUJI_TATSU code entries remain (11 occurrences in src, incl. a
  CHAR_MODEL_DEFAULTS entry) — uncounted, not presented; removal at the
  generator source (`src/data/model_sources.json` ->
  `tools/models/gen_model_wiring.py`) is still owed, as recorded Dec 15.

Honest limit: this is the static/delivery leg. The in-game WORKS
re-measure of all 76 on current main (roster_sweep harness, fresh boot
per pair) was **not** re-run in this lane (execution stop above), so
the working count stays **76/76 measured Dec 14 + Dec 15 re-measure**,
not a fresh claim. JAGER's and KIKO_TANAKA's new defaults in particular
have no in-game measurement yet, and both need the sync route (or
landing in git) before a fresh checkout shows their own bodies.

## 7b. Creator/physics: static inventory, video owed

No creator/physics video was recorded this lane (execution stop above);
nothing below is a play claim. Menus/HUD/creator stays 50%, Physics
stays 35%, overall stays 45%.

Static inventory on current main:

- `assets/creation/`: 2,122 files — western-heart 1,922 (parts 1,565,
  parts-converted 305, templates 15, creation-suite-ui 11, wwe2k-caw 8,
  eye-library 5, tools 3, rest index/spec docs); thumbs/hair 83;
  face-paint 33; morphs 30 (makehuman 26, dd2 4); beards 4; 2k19 slots
  10 (48202/50102/50202/50302/50402, .cnpc+.cnct each) + cnct-slots
  json; 35 top-level catalogue/registry json/tsv/md. `assets/customizer/`: 0 files in
  Bannon-game (the 8 slot folders are still old-Bannon only).
- `assets/physics/`: 58 files — mhero 51 (customizer pieces: chains,
  footwear, gloves, hair, hoods, masks) + ppp 7. This tree is gear,
  not rope/mat/apron simulation.
- Shipped src text counts: `Rapier` 90, `RopePhysics`/`ropePhysics` 5
  each, `ringApron` 5, `apron` 577, `contact` 117, `self-collision` 1,
  `apronPhysics` 0, `matBounce` 0. Creator surfaces in code: MOVE
  FORGE (`#creator`, openCreator/creatorSel), model lab, studio,
  director, CAW/creation suite states (EDITOR_STATES). Code presence
  is not proof; slot-by-slot creator proof and ropes/mat/apron/contact
  proof are both still owed as input-driven video.

Video gate for the owed proof (Dec 15 17:11 owner gate, unchanged):
input-driven locomotion + strike + grapple and creator customization
changes on screen, frame-difference measured, eye-checked, bodies
large, HUD on (names, life bars, labelled buttons), real 2K arena
visible (`BANNON_ARENA_2K.status()` ready:true, zero arena 404s),
complete main tree served, capture-only phone-LOD disclosed. Static
pose is never movement proof; a capture that cannot show the 2K arena
is not sent.

## Ranked next steps

1. Owner plain go-ahead to run the cloned game in this session despite
   the execution-risk check -> record creator/physics video under the
   gate above + full 76 in-game re-sweep (JAGER/KIKO new defaults
   first). This is the only step that can move creator/physics/bodies %.
2. Owner WWE 2K19 install `pac/ch/` 3 files (ch10002.pac, tx10002.pac,
   ch10102.pac) -> unpack + embed: ch 0/7 -> 7/7, props 41/42 -> 42/42.
3. Land or sync-prove JAGER + KIKO_TANAKA default GLBs so a fresh
   checkout shows 76/76 own bodies (74/76 in git today).
4. Remove RYUJI_TATSU at the model-sources generator source; verify no
   other character changes on regeneration.
5. Owner call on the 29 candidate proposals (approve into roster or
   strike), counted separately until then.

Issue #718 (mhvnsnt/Bannon) carries the same summary.
