# Roster audit + procedural-arena root cause + video proof gate — 2026-12-15

## Owner words, verbatim as relayed Dec 15, 2026 17:11 CST

> OWNER REJECTION Dec15 17:11 retargeted video: no movement, static/tiny
> bodies, CAIN ELIAS LOADING, procedural arena. Retargeted in-match claim
> WITHDRAWN. Redo gate: input-driven locomotion+strike+grapple,
> frame-difference measured + eye-checked, bodies large, HUD on, 2K arena
> visible or don't send. No default swap until redo passes. Document
> verbatim in repo.

> RYUJI_TATSU is NOT a character in this game

(Second quote as relayed in this lane's tasking, Dec 15 17:11 CST
rejection. Go-ahead build/boot/record anyway is on record, Dec 15
13:28 CST.)

Plain words: the "108/108 measured-working roster" count was wrong in
its denominator. It counted one name the owner says is not a character
in this game, two names that do not exist anywhere in the game code,
and 29 unapproved proposal candidates as if they were roster
characters. Corrected counts are below. The retargeted video showed
the procedural arena because the arena file 404'd in the partial
folder the video was served from and the capture never checked arena
state — root cause below, with the fix for the proof route. No
default was downgraded, no model file was deleted.

## 1. Roster audit: the 108 against the actual game code

Source of the 108: `docs/WIRING_ROUNDS.md`, "Which characters work —
96 of 108 measured" (Dec 14 sweep table, 108 rows). Audited Dec 15
against the shipped code in `BANNON_v150.src.html`:

- `CHAR_MODEL_DEFAULTS` (the default-body table the sweep reads):
  357 keys.
- `window.BANNON_MODEL_SOURCES` embedded roster data: 842 entries —
  673 `candidate`, 155 `canon`, 9 `original`, 5 `numbered`.
  Candidates carry `canon_name: null`, faction `Roster Candidate`
  (or similar) and a bio starting "PROPOSAL — not canon until Mars
  approves".
- Engine code outside that embedded data (CHAR_META / MOVESET_DB /
  defaults tables) for names not in the embedded data.

The 108 split by code-given status:

| Class | Count | Meaning |
|---|---:|---|
| canon | 51 | embedded status `canon` (includes RYUJI_TATSU, removed below) |
| original | 9 | embedded status `original` |
| numbered | 4 | embedded status `numbered` (O_GODD_DAMME, PERK_SPANGLED, STONE_CORE, WILDEBEEST) |
| engine-only | 13 | not in embedded data, present in engine code: AARON_RUBEN, CIPHER, ECHO, EL_TORO_DE_ORO, FINXSSE, HALL_NIGHTER, HOLLOW, KOBRA, ONYX, QUEEN_TYNESHIA, STAN_COMBS, STATIC, TRIPLE_XXX |
| candidate (proposal) | 29 | embedded status `candidate`, `canon_name: null`, PROPOSAL bio — not approved characters |
| not in code at all | 2 | SUICIDEMDICKIE, SUMMER_BUTTERFLYMAIME — 0 occurrences in the shipped HTML |

### Removed from the roster / working count

1. **RYUJI_TATSU — owner-removed.** Owner: not a character in this
   game. Removed from numerator and denominator. His Dec 15 sunk fix
   (live sole in the rig2k ground snap,
   `docs/RYUJI_TATSU_SUNK_FIX_2026-12-15.md`) is a real engine fix and
   stays in the code; it just does not close a roster count for a
   character who is not in the game. Code entries naming him
   (`CHAR_MODEL_DEFAULTS`, `CHAR_ALT_MODELS`, the embedded
   model-sources brick, model-gallery entries) were NOT deleted in
   this lane: the embedded brick is generated
   (`tools/models/gen_model_wiring.py` from `src/data/model_sources.json`,
   per its header), so removing him from code has to happen at that
   generator source or the next regeneration brings him back. That
   removal is owed and named here; until it lands he is uncounted,
   not presented as a roster character, and no proof video is made
   of him.
2. **SUICIDEMDICKIE and SUMMER_BUTTERFLYMAIME — never existed.**
   Zero occurrences of either string in `BANNON_v150.src.html`; not
   in `CHAR_MODEL_DEFAULTS`, not in the embedded roster, not
   selectable. They read as two names concatenated in the Dec 14
   sweep list (SUICIDE + MDICKIE, SUMMER_BUTTERFLY + MAIME — all
   four real code keys). Both rows "WORKS" by drawing the
   WRECK_PATTERSON fallback body, i.e. they measured a fallback, not
   a character. Removed from numerator and denominator.

### Candidate proposals are not roster characters

The 29 `candidate` rows (ABYSS, ARASHI, AVALANCHE, AVIATOR,
BOOKER_T, BRAIN_DAMAGE, CODY_RHODES, CRIMSON_MASK, GOLDUST,
GREAT_KHALI, KAITO_YAMAMURA, KAZUNARI_MURAKAMI, LIL_BILL, LUCHADOR,
MARS, MINORU_TANAKA, NAOFUMI_YAMAMOTO, OSAMU_NISHIMURA, RUSEV,
RYBACK, SAWYER_WRECK, SKIP_SHEFFIELD, SLEDGE, STAN_HANSEN,
TAIYO_KEA, TANK_SHACKLE, THE_GUARDIAN, THE_REPETITION, VORTEX) are
registered and selectable in code, and their bodies were measured,
but the code itself says they are proposals, not canon, until the
owner approves. They are reported as their own count from now on,
never folded into the roster-character count.

### Corrected counts (supersedes 96/108, 107/108, 108/108)

- **Measured-working roster characters: 76/76**
  (50 canon after RYUJI_TATSU removal + 9 original + 4 numbered +
  13 engine-only; all measured WORKS across the Dec 14 sweep, the
  Dec 15 re-measure of the 12 BROKEN, and the live-sole fix).
- **Measured-working candidate proposals: 29/29** (separate count,
  not roster characters until owner-approved).
- **Removed as non-characters: 3** (RYUJI_TATSU owner-removed;
  SUICIDEMDICKIE, SUMMER_BUTTERFLYMAIME not in code).
- 76 + 29 + 3 = 108, the old denominator, fully accounted for.
- Board percentages do not move: Bodies/models stays 55% and overall
  stays 45%, because that denominator is the 806 referenced GLBs and
  their delivery (156/806 in Bannon-game git), which this audit did
  not change. What changed is only that the roster count is now
  honest about who is a character.

Caveats carried, not hidden: the 76/76 rests on the Dec 14 sweep
(96 WORKS) + Dec 15 re-measure (11/12) + controls; a full re-sweep
of all 76 on the current build was not re-run in this lane. JAGER's
WORKS was via the KOBRA fallback body (his own default file was not
in the served tree), as recorded in WIRING_ROUNDS.

## 2. Why the retargeted video showed the procedural arena

The rejected video (`bannon-retargeted-proof.mp4`, TITAN vs
CAIN_ELIAS 2K26-rig variants) was recorded by a one-off harness
serving a **partial local copy** of the game (only the bodies that
lane fetched were in the served folder), at desktop settings,
960x540, headless Chromium SwiftShader. Evidence from that run's own
log (`video/result.json` on the build machine):

- **`404 assets/models/2k26/arena/arena2k26.glb`** — the real 2K
  arena file was not in the served folder. It is landed in
  Bannon-game main (`assets/models/2k26/arena/arena2k26.glb`,
  14,067,680 B); the partial copy simply did not hold it. The same
  log 404s the BUC show images (`assets/images/shows/buc/floor.png`
  etc.), the referee/commentary bodies and 101 paths total — a
  partial tree, not main.
- In the arena brick, `finishAttach` on any failed GLB logs
  "keeping procedural arena" and returns: **procedural is the
  designed fallback when the 2K set fails to load**, and
  `hideProcedural()` only runs after a successful attach. So a 404
  arena = procedural arena on screen, silently (that capture
  predates the loud arena-failure banner, main 98fcf9c).
- The harness never checked arena state: it waited for `menu`, set
  `MATCH_SETUP`, called `startFight()`, waited only for the two
  fighter bodies to bind, skipped the walkout and recorded 25 s.
  It never read `BANNON_ARENA_2K.status()`, never waited for
  `ready:true`, and never failed the capture on the arena 404 it
  had itself logged.
- Even with the file present, that route could not have shown the
  2K arena in its window: desktop viewport = full `arena2k26.glb`
  (not the phone LOD) + default real-body crowd under SwiftShader.
  The arena lane proved that combination does not reach `ready`
  in this VM (run A: blocked >10 min at 640x360;
  `docs/ARENA_ATTACH_RETRY_2026-12-15.md`), while the lighter route
  (phone LOD + procedural crowd, patient poll to `ready:true`)
  attaches in ~125 s with zero arena/audience 404s. Attach
  `ready:false` during a capture = procedural still on screen,
  because procedural hides only on successful attach.
- Coordinated arena-lane findings (already in repo, not repeated as
  new work here): re-attach spiral — something re-calls
  `setArenaPreset` with the same key repeatedly after attach (849
  attach lines in one run), saturating the main thread; named fix
  is a same-key no-op guard in the arena brick. Loud-failure banner
  landed (98fcf9c). Default unchanged: boot BUC -> BUC_2K on the
  real 2K26 arena; procedural never shows by default on a complete
  tree.

### Fix for the proof route (default not downgraded)

A proof capture is only valid if all of these hold, checked by the
harness itself, failing the capture otherwise:

1. Serve a complete tree of current main (sparse checkout +
   on-demand blob materialization, as the arena lane did), never a
   partial folder with fetched bodies only. A 404 then means truly
   absent from main.
2. Capture-only lighter settings, disclosed in the doc, game
   default untouched: `localStorage bannon_arena_2k26_lod='phone'`
   (desktop default stays `arena2k26.glb`), procedural crowd
   (`bannon_crowd_mode='2k'`, low), small viewport. These change
   the capture, not the game.
3. Poll `BANNON_ARENA_2K.status()` and do not call `startFight()`
   until `ready:true` with the 2K preset attached. If it never
   readies, the capture fails — it does not record procedural and
   call it proof.
4. Fail the capture on any arena/audience 404 in the response log,
   and log preset + status + arena GLB response with the video.
5. Same-key no-op guard in the arena brick remains the owed code
   fix (arena lane's named next step); until it lands, a disclosed
   capture-harness guard may no-op same-key `setArenaPreset` calls
   after `ready:true`, exactly as arena run E did. No repo code was
   changed for that capture and none is claimed here.

## 3. Video proof gate (standing, from the owner rejection)

Static pose is never movement proof. A movement/physics/animation
video is only sent when every line passes:

1. **Input-driven:** real inputs drive, in order, locomotion
   (walk/run toward and around the opponent), a strike that
   connects, and a grapple/move where deliverer and receiver both
   play the source animation and it looks like the source move on
   both bodies (source-animation law), physics variation on top.
   CPU-vs-CPU idle drift is not proof.
2. **Frame-difference measured:** frames extracted from the final
   video file, compared numerically (frame-to-frame difference and
   body position/size change across each beat), numbers reported
   with the video. A static/near-static capture fails its own
   measurement before sending.
3. **Eye-checked:** frames from the actual final file looked at by
   the agent first — bodies moving, feet grounded, no loading
   text, no floating, no clipping through mat/ropes.
4. **Bodies large in frame:** close framing where skinning, facing
   and grounding are visible. Broadcast-distance tiny bodies prove
   nothing.
5. **HUD on:** names, life bars, labelled buttons visible the whole
   time (text dumps off never means HUD off).
6. **2K arena visible:** real 2K arena on screen per section 2,
   no procedural fallback, no arena 404 — or the video is not sent.
7. **Both bodies fully loaded before the action:** no LOADING
   state inside the proof beats; bind state (model url, rig, bone
   count) logged from the running game and matching the screen.
8. **No default swap / no count moves** until the gate passes for
   that body, per body.

Status: retargeted in-match proven stays **0/5**, default swap
**0/5** (`docs/RETARGETED_VIDEO_REJECTION_2026-12-15.md`). The redo
video under this gate is still owed; this lane corrected the counts
and the arena root cause so the redo records on a route that can
actually show the 2K arena. Issue #718 carries the same correction.

## Ranked next steps

1. Record the redo video on the fixed proof route (complete main
   tree, phone-LOD capture settings disclosed, wait `ready:true`,
   input-driven beats, frame-difference numbers) — closes 0/5.
2. Same-key no-op guard in the arena brick + find the repeat
   `setArenaPreset` caller — makes attach usable without a capture
   guard on any machine.
3. Remove RYUJI_TATSU at the model-sources generator source so code
   matches the owner's roster; re-run generator, verify no other
   character changes.
4. Owner decision on the 29 candidate proposals (approve into
   roster or strike), so the denominator stops carrying proposals.
5. Full re-sweep of the 76 roster characters on current main to
   replace the Dec 14 + partial Dec 15 evidence with one run.
