# Arena attach retry (lighter route) — 2026-12-15

Plain words first: the real 2K arena now ATTACHED on screen in this VM and a
match ran inside it through entrances, eye-checked on video. The default is
unchanged: boot switches BUC -> BUC_2K on the real 2K26 arena. What made it
work was a lighter capture route plus finding the real blocker: something
re-calls `setArenaPreset` with the same key over and over after attach
(849 attach log lines in one run), and every repeat re-runs the full
attach/bake, saturating the main thread so menus, clicks and evaluates
starve. That re-attach spiral — not the arena files — is what blocked the
earlier proof. It needs a same-key no-op guard in the arena brick (named
next step below); this lane did not patch game code.

Owner go-ahead for build/boot/record: 2026-12-15 13:28 CST.
Base tested: Bannon-game main 32c9947 (served exactly: sparse checkout +
on-demand blob materialization, so a 404 means truly absent from main).
Headless Chromium, SwiftShader software rendering, shared cell with other
lanes' Chromium running (load average 3-10 during runs).

## Capture-only settings (game default untouched)

- `localStorage bannon_arena_2k26_lod='phone'` — forces `arena2k26_lod.glb`
  (desktop default stays `arena2k26.glb`, 14,067,680 B, proven loading in
  the earlier lane).
- Reduced crowd: `bannon_crowd_mode='2k'` (procedural fans on the 2K
  layout, quality low, 1,500 fans baked) instead of the default 2k-real
  bodies. `CROWD_LOD_MAX=4`, perf tier pinned POTATO, mobile UA, 320x180.
- Patient chunked wait: poll `BANNON_ARENA_2K.status()` every 3 s and do
  not touch menus until `ready:true`.
- Run E only, disclosed: a capture-harness guard wrapped
  `setArenaPreset` to no-op same-key calls once `ready:true` (the spiral
  above). No repo code was changed for the capture. Without the guard
  (runs B/D) attach still reached `ready:true`, but the spiral then
  starved clicks/evaluates and entrances could not be recorded.

## Runs (chunked attach profiling, seconds from goto)

- A real-low crowd, 640x360: crowd baked 800 REAL fans at 92 s, preset
  BUC_2K ~103 s, `arena2k26_lod.glb` 200 at 116.2 s, then main thread
  blocked; `ready` not reached in 627 s. 550 responses (545x200, 5x404);
  arena 1/1, audience 49/49, zero arena/audience 404s. Menu frame
  eye-checked: "1 FPS POTATO". No OOM kill this run.
- B procedural crowd, 320x180: arena GLB 200 at 105.9 s, attached 114.2 s,
  `ready:true` preset BUC_2K at 125.9 s. Then preset switched to NWC_2K
  and re-attached 493 times; QUICK FIGHT click dispatch hung >400 s.
- C procedural, 480x270: arena GLB 200 at 109.8 s, spiral saturated
  evaluates (EVAL-TIMEOUT from ~270 s); killed at 346 s.
- D procedural, 320x180, 3 s poll: arena GLB 200 at 76.2 s, `ready:true`
  BUC_2K at 84.2 s, `startFight()` called 94.5 s; spiral (849 attaches)
  starved the entrance window; responses froze at 422.
- E procedural, 320x180, 3 s poll + disclosed same-key guard: arena GLB
  200 at 110.7 s, crowd re-baked 1,500 fans on the adopted bowl
  (@1.00 arena2k) at 122.5 s, `ready:true` BUC_2K at 125.2 s,
  `startFight()` (BANNON vs TITAN) at 134.1 s, only 8 attach lines total.
  Entrances recorded (SKIP ENTRANCES / TAP TO SKIP frame, eye-checked),
  match running in the 2K arena with crowd stands and HUD through the
  472.5 s entrance window and final state at 509.5 s:
  preset NWC_2K, `ready:true, attached:true, loadFailed:null`, no banner.

## Run E counts

882 responses (872x200, 1x206, 9x404). Unique by category: arena 1/1,
audience 9/9, audio 1/1, other GLBs 99/99, clips 437 loaded — zero arena,
audience or audio 404s. The 9 404 responses are the known
`DIVING_HEADBUTT_GABLE__RECV` pair, the `health` update-probe path, and
`assets/data/wwe2k26-teams.json` + three `BANNON_mocap_full_data*.json`
probe paths (not arena/audience/audio). Page errors: 0. Failed requests
were the CDN fallback to raw.githubusercontent.com (proxy tunnel refused
in this VM), not repo files.

Video: `docs/evidence/arena-attach-retry-2026-12-15/
bannon-arena-attach-entrances-proof.mp4` (trimmed from 115 s: attach ->
entrances -> match, 320x180 upscaled, eye-checked frames
`entrances-skip-prompt.png`, `match-in-2k-arena.png`). Note the huge
mobile touch buttons cover much of the small frame; the ring, crowd
stands and arena bowl are visible around them. This is proof-machine
footage at ~1 FPS POTATO under SwiftShader, not a performance claim.

## Still owed / next steps (ranked)

1. Same-key no-op guard in the arena brick (`attachPreset`/`finishAttach`
   or the `setArenaPreset` wrap): if the key is already attached and
   ready, return. Also find the caller that re-sets NWC_2K repeatedly
   after boot. This is the fix that makes attach usable without a
   capture guard, on any machine.
2. Re-run entrances with default settings (desktop `arena2k26.glb`,
   2k-real crowd) on a real-GPU machine; in this VM run A shows the
   real-crowd + LOD route still blocks >10 min at 640x360.
3. Board: arena attach + entrances are now proven on the lighter route;
   Arena/shows % does not move until the guard lands and the default-
   settings run is seen (procedural arena still never shows by default;
   loud-failure banner from the earlier lane stayed silent, correctly).
