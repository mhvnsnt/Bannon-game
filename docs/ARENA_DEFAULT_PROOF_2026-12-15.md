# Arena default proof + loud arena-failure patch — 2026-12-15

Plain words first: the game boots into the real 2K arena by default in code
(preset switches BUC -> BUC_2K, the 18 presets point at
`assets/models/2k26/arena/arena2k26.glb`), and every arena/audience/audio
file the boot asked for loaded. What is NOT proven yet: seeing the finished
2K arena attached on screen in this VM. Headless Chromium here renders on
software (SwiftShader) on a shared 1.5-CPU / 6 GB cell with other lanes
running; the main thread blocks for 10+ minutes during arena/crowd attach
and the renderer was OOM-killed on 3 of 6 runs. That is a proof-machine
limit, stated plainly, not a pass. The board % does not move on this.

Owner go-ahead for build/boot/record: 2026-12-15 13:28 CST.

## Build check

- Base: Bannon-game main 72708df (tip moved to 3234300 during the lane;
  no src/html changes in between, verified by diff).
- `node scripts/build_web.cjs --check` — BUILD UP TO DATE, 38 modules,
  143,307 lines before patch; 143,330 after.
- `node scripts/verify_parity.cjs` was FAILING on main before this lane
  (index.html drifted from BANNON_v150.html, public/index.html absent).
  Fixed in this landing: index.html and public/index.html are byte copies
  of the built game. Parity now OK.

## Loud arena-failure patch (this landing)

Before: if an arena GLB failed, `finishAttach` did `console.warn(... —
keeping procedural arena)` and the plain procedural arena silently became
what the player saw. That is exactly how the arena2k26.glb 404 hid.

Now, in `BANNON_v150.src.html` (built into BANNON_v150.html / index.html /
public/index.html):
- `console.error('[BANNON_ARENA_2K] ARENA LOAD FAILED: ...')`
- a red on-screen banner: "⚠ ARENA FAILED TO LOAD (preset) — the plain
  procedural arena is showing because the real 2K arena files did not load.
  This is an error, not the default." (error state only; cleared on the
  next successful attach)
- `window.__arenaLoadFailed = {key, failed, at}` and
  `BANNON_ARENA_2K.status().loadFailed` expose it to harnesses.

Law kept: 2K-parts arenas are the default; procedural only when chosen;
never a silent fallback.

## Boot proof (headless Chromium, repo main served exactly)

Method: sparse checkout + on-demand blob materialization from the partial
clone, so a path 404s only if it is truly absent from repo main. Every
request logged. Six runs; counts below are the fullest boot log (run 6,
phone-LOD arena) and the desktop-LOD boot (run 4).

Run 6: 580 responses (570x200, 5x206 audio range, 5x404), 566 unique paths.
Unique by category:
- arena: 1/1 loaded (`arena2k26_lod.glb`; desktop runs loaded
  `arena2k26.glb` 14,067,680 bytes, byte-exact size), zero arena 404s
- audience: 61/61 loaded, zero audience 404s
- audio: 5/5 streaming (206): bed_loud/bed_med/bed_quiet/chant_bed_1 +
  ceo_mindset, zero audio 404s
- clips: 170 loaded, 2 404s — the known missing pair
  `assets/moves/clips/DIVING_HEADBUTT_GABLE__RECV.json` + `.json.jgz`
  (absent in both repos, already on record)
- other GLBs: 61/61; other: 265 loaded, 1 404 (`health`, the game's own
  update-server probe path)
- page errors: 0
- 3 failed requests were the game's CDN fallback to
  raw.githubusercontent.com (proxy tunnel refused in this VM), not repo
  files.

Baseline was 275/296 requests loaded with arena/audience 404s (Dec 14).
Now: zero arena, audience, or audio 404s; the only clip 404 is the known
GABLE receiver pair.

Default-preset state, measured in page: preset BUC at first paint, then
the tail bricks install and switch it — RAW_2K interim, then BUC_2K with
`BANNON_ARENA_2K26.status() = {applied:true, currentIs2K26:true,
stem:'arena2k26'}` (desktop) / `'arena2k26_lod'` (phone LOD run), arena
state `loading`, `loadFailed:null`, no banner. Attach completion
(`ready:true`) was not reached in this VM: main thread blocked 10+
minutes in arena/crowd attach under SwiftShader, renderer OOM-killed on
3 runs. Video: `~/workspace/bannon/bannon-arena-default-proof.mp4`
(512 s, menu + boot; frames eye-checked — menu renders, clicks landed on
the SENSES panel in run 6, no match reached). An earlier run (1280x720)
reached a match on the procedural arena before the bricks finished —
that is the failure mode the loud patch + default switch exist to end,
and it is recorded here as seen, not hidden.

Next proof step (named): rerun the same script on a machine with a real
GPU or an unloaded cell, wait for `BANNON_ARENA_2K.status().ready`, then
QUICK FIGHT entrances video. Script kept at
`~/workspace/bannon/proof-lane/proof.cjs`.

## Audio play proof

In-game: 5 audio files streamed (206) during boot. Direct decode/play in
Chromium from repo files: `assets/audio/bannon_theme.m4a` (entrance
theme, 60.4 s) playing, currentTime 0 -> 2.06 s, readyState 4;
`assets/audio/2k26/bell_1.ogg` (4.47 s) playing; `theme_2k26_01.ogg`
(169.29 s) playing. Entrance-triggered theme inside a match is not yet
proven (no match reached in this VM).

## Titan pose proof

Viewer pose test (same vendored three r128 + GLTFLoader as the game),
`assets/characters/titan/titan_2k26rig.glb`: 175 joints, rig2k true,
95,386 verts, elbow/knee/shoulder/spine pose applied and rendered —
`docs/evidence/arena-proof-2026-12-15/titan-pose.png`, eye-checked:
masked Titan in blue/gold gear, posed, no spikes or collapse. In-match
Titan entrance is not yet proven (same VM limit).

## Board

No % move: arena/audience/audio boot loading is proven, on-screen attach
+ entrances video is still owed. Arena/shows stays 65%, overall stays
45% wired-and-proven.
