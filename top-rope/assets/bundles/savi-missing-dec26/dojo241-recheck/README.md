# Mishima Dojo 241 textures — thorough re-search Dec 26, 2026 (2nd pass)
Sign: Muse Fringe

Matched exact texture pixels: **0/241**. No invented/renamed textures.
Denominator = textures-241.txt (241 names). Note: blend assignment JSON
(mishima-dojo-rar-dec26/match-summary.json) lists 245 //textures/ paths;
the 4 not in textures-241.txt are MoonMap2_2500x1250.png,
T7_T_ENV_s0candle_D.tga, moon-normal.png, moon.png — also 0 found.

## Held re-search (this pass, beyond Dec 26 first pass)
- Whole ~/workspace filename scan (fdfind --hidden --no-ignore):
  T7_T_ENV_s0* / s3rock / s3snow / s3sky / s15Mountain / Rock_0* /
  MoonMap2 / MasterTexture_Shadow = 0 texture files (only NM_ROCK_0*
  No-Mercy move JSONs). stg00/mishima/dojo/s0wal/s0wod/s0atc/s0flr/
  s0Hcom/s0bonfire/s0candlestand/s0woodpanel filenames = only the
  known UV/material packs + unrelated XXXSL dojo stage/scene files.
- All 149 checked-out archives listed: 146 zips namelist-scanned,
  hits only mishima-dojo-uv.glb parts + material JSONs; 2 unreadable
  (Unreal 5.9 zip, rig_tools zip), 1 rar (Tekken 8 save). 0 s0 textures.
- Held repo trees (tekken-cup-juice-dec26 tree-*.txt, Dec 26):
  game-reverse-engineering 164,552 paths: T7_T_ENV_s0 = 0, Stage/stg00/
  absent (stg01,02,03,04,05,06,08,10,11,12,13sty,14,15,16,17,18,19,20,
  21,81,stgChr_* only); western-heart 268,241 / Bannon-game 22,355 /
  XXXSL-assets 6,154 paths: T7_T_ENV_s0 = 0, Stage/stg00/ = 0.
  Exact-stem scan of all 241+4 vs all 4 trees: only unrelated generic
  moon.c/moon.h, sky.frag/sky.vert/sky.cpp, wmxix sky.png.
- Near names in held stg03/stg15 are NOT matches, not packed:
  T7_T_ENV_s3sky_D (wanted s3sky_D2), T7_T_ENV_s3snowtile05_D/N
  (wanted snowtile01 D/N/R), s3rocket* (wanted s3rock D/N/R),
  T7_SM/MI_ENV_s15Mountain mesh/material (wanted T7_T_SM_ENV_s15Mountain_D).
- GitHub code search mhvnsnt: API rate-limited Dec 26 18:05 UTC (403),
  not retried; tree scans above cover the same held repos.
- A fresh partial clone of game-reverse-engineering was started and
  stopped by an execution-risk check; nothing was run/extracted from it.

## Public re-search (web search/fetch only, no sign-in)
- Exact-name search "T7_T_ENV_s0wal01"/"T7_T_ENV_s0atc01": 0 relevant hits.
- TekkenMods: stg00 = Mishima Dojo confirmed (documentation Stages page).
  Mod 814 "Heihachi & Kazuya VS Jack 4s Dojo" rar 28.5MB exists
  (tekkenmods.com/mod/814/heihachi-kazuya-vs-jack-4s-dojo); binary
  download fetch failed in text browser and was not retried via another
  route. Stage-mod paks normally reference base-game textures rather
  than shipping them, so contents are unproven either way.
- Honmaru replacement (Nexus tekken7/mods/4, GamePressure 45.7MB),
  Potato Mishima Dojo pak, colorgrading mods: all ~mods paks for an
  installed game, no public loose T7_T_ENV_s0* texture set found.
- Blender/Sketchfab/models-resource/DeviantArt/GameBanana searches:
  no downloadable Mishima Dojo port with textures found. AyakaMods
  StudioNEO port login-gated — skipped per task. No pirated dumps used.

## Exact remaining route to 241/241
Owner owns TEKKEN 7 Steam (app 389730); Steam sign-in NOT approved in
this task and not attempted. With owner approval: DepotDownloader
selective pull of the pakchunk holding Stage/stg00 (Steam password +
Guard approve), or extract from an existing install; then UModel/FModel
export TekkenGame/Content/Stage/stg00/Shader/Texture T7_T_ENV_s0*
(+ stg03 s3rock/s3sky/s3snowtile01, stg15 s15Mountain) to TGA/PNG,
rename exact to textures-241.txt, pack <10MB zips MANIFEST+SHA256SUMS.
Rock_*/Sky/T_MasterTexture_ShadowModel_D/MoonMap2/moon* (port-author
extras, 16 names) may not exist in stg00 export; source = original
port author's textures/ folder (mishima-dojo_2024-map.rar held only
the .blend, 0 packed images — proven Dec 26 first pass).
UV GLB + 102 material assignments already wired; slots await pixels.

— Muse Fringe
