#!/usr/bin/env bash
# Bannon playable match runner (match.gd, extends proof main.gd).
# Usage:
#   tools/godot-proof/run_match.sh --route-check <telemetry.json>
#   tools/godot-proof/run_match.sh [out.avi] [fixed_fps]   # demo movie
#   tools/godot-proof/run_match.sh --play                  # keyboard play
# Copies real 2k26rig fighters + referee_00_2019 + textured audience
# (crowd 64) + real 2K26 ring/arena kit GLBs in (not duplicated in
# git), bakes source clips, imports when the asset manifest changed.
# No browser. No procedural ring/arena/crowd fallback: missing assets
# fail loud. (Integrate lane A Dec 20: audience/announcer-table/
# referee_00_2019 were not copied, so the playable match had no crowd
# and main.gd's announcer table load failed.)
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
# Sparse clones: source GLBs/clips may live read-only in a sibling clone.
# BANNON_ASSET_ROOT points at that clone's root; clips bake from $ROOT
# when held there, else from the asset root. Nothing is written there.
ASSET_ROOT="${BANNON_ASSET_ROOT:-$ROOT}"
[ -f "$ROOT/assets/moves/2k26/clip-joint-hashes.json" ] || ROOT_CLIPS="$ASSET_ROOT"
ROOT_CLIPS="${ROOT_CLIPS:-$ROOT}"
PROJ="$ROOT/tools/godot-proof"
GODOT="${GODOT:-$HOME/workspace/tools/godot/Godot_v4.7.2-stable_linux.x86_64}"
[ -x "$GODOT" ] || { echo "FAIL: godot binary not held at $GODOT"; exit 3; }
mkdir -p "$PROJ/assets"

copy_glb() {
  # Reuse an already-transcoded copy in this clone (generated asset,
  # regenerable; re-transcoding 150MB every run hit disk quota and
  # forced re-import). FORCE_ASSETS=1 regenerates.
  if [ "${FORCE_ASSETS:-0}" != "1" ] && [ -f "$PROJ/assets/$(basename "$1")" ]; then
    return
  fi
  if [ ! -f "$1" ] && [ -f "$PROJ/assets/$(basename "$1")" ]; then
    echo "reuse generated $(basename "$1") (source not in sparse tree)"
    return
  fi
  [ -f "$1" ] || { echo "FAIL: held asset missing: $1"; exit 3; }
  case "$(basename "$1")" in
    barricade_modern_led.glb|arena_chair.glb|*__bakedfile01.glb)
      python3 "$PROJ/transcode_glb_webp.py" "$1" \
        "$PROJ/assets/$(basename "$1")" --max-image 1024 ;;
    *)
      python3 "$PROJ/transcode_glb_webp.py" "$1" \
        "$PROJ/assets/$(basename "$1")" ;;
  esac
}
copy_glb_as() {
  if [ "${FORCE_ASSETS:-0}" != "1" ] && [ -f "$PROJ/assets/$2" ]; then
    return
  fi
  if [ ! -f "$1" ] && [ -f "$PROJ/assets/$2" ]; then
    echo "reuse generated $2 (source not in sparse tree)"; return
  fi
  [ -f "$1" ] || { echo "FAIL: held asset missing: $1"; exit 3; }
  case "$2" in
    marks_cole.glb)
      python3 "$PROJ/transcode_glb_webp.py" "$1" "$PROJ/assets/$2" --max-image 1024 ;;
    *)
      python3 "$PROJ/transcode_glb_webp.py" "$1" "$PROJ/assets/$2" ;;
  esac
}
# Lane C Dec 20: arena shell texture gate, fail-loud before any render
# (same gate run_movie.sh runs; textured bf01 parts, flat 0).
python3 "$PROJ/arena_shell_gate.py" --root "$ASSET_ROOT" > /dev/null || {
  echo "FAIL: arena shell gate (see arena_shell_gate.py --root $ASSET_ROOT)"; exit 3; }
echo "arena shell gate: PASS (textured bf01 parts, flat 0)"
copy_glb "$ASSET_ROOT/assets/characters/bannon/bannon_2k26rig.glb"
copy_glb "$ASSET_ROOT/assets/characters/viper/viper_2k26rig.glb"
for part in fleetcenter_new__bakedfile01 header__bakedfile01 \
    curtain__bakedfile01 wall_l__bakedfile01 wall_r__bakedfile01; do
  copy_glb "$ASSET_ROOT/assets/models/2k26/arena/$part.glb"
done
for part in ring_mat led_apron led_corner_post turnbuckle turnbuckle_cover \
    rope floor floor_mattress titantron stairs 0006_announcer_table \
    barricade_modern_led arena_chair 4408_at_cover_22 \
    4409_at_monitor_22 0012_commentators_chair 9383_chain_link_fence; do
  copy_glb "$ASSET_ROOT/assets/reference/wwe2k26/glb/arena/$part.glb"
done
copy_glb_as "$ASSET_ROOT/assets/models/2k26/referee_00_2019/base.glb" \
  referee_00_2019.glb
# Canon announce desk (owner Dec22 Marks/Cody/Bob, not Booker/Corey):
# Marks specific model, Cody both suit attires (sober Plaid e569b0fd,
# coked Maroon 4d602674). Sources sync_from_source mhvnsnt/Bannon.
copy_glb_as "$ASSET_ROOT/assets/models/2k26/marks/marks_cole.glb" marks_cole.glb
copy_glb_as "$ASSET_ROOT/assets/models/CODY_sober_repaired.glb" cody_sober.glb
copy_glb_as "$ASSET_ROOT/assets/models/CODY_stressed_repaired.glb" cody_coked.glb
for aud in M_00_textured M_01_textured M_02_textured M_03_textured \
    M_04_textured M_05_textured M_06_textured F_00_textured \
    F_01_textured F_02_textured F_03_textured M_00_h2_textured \
    M_02_h1_textured F_00_h1_textured F_02_h1_textured; do
  copy_glb "$ASSET_ROOT/assets/reference/wwe2k26/glb/audience/$aud.glb"
done
# Stage clip inputs from asset root or this clone (sparse clones may
# hold only the newest clips; asset root holds the rest). Fail loud.
CLIP_STAGE="$PROJ/.clip-root"
mkdir -p "$CLIP_STAGE/assets/moves/2k26/clips-animit"
for clip in clip-joint-hashes.json clips-animit/FE499E6930958024.json.jgz \
    clips-animit/9C4A4C3F766DCF90.json.jgz clips-animit/FBE280371FDB0ABF.json.jgz \
    clips-animit/272E6877F847351A.json.jgz clips-animit/C6C1DC717910F8A9.json.jgz \
    clips-animit/DB3E4EA4F1A07CC1.json.jgz clips-animit/91AE3AADE5EA9AF2.json.jgz \
    clips-animit/5650ECD59002AE53.json.jgz clips-animit/5650EBD59002ACA0.json.jgz \
    clips-animit/5650EED59002B1B9.json.jgz clips-animit/894EAF0D30FA0421.json.jgz \
    clips-animit/8026924645E7FEC7.json.jgz clips-animit/80268E4645E7F7FB.json.jgz \
    clips-animit/803B164645F9881D.json.jgz \
    clips-animit/8026944645E8022D.json.jgz \
    clips-animit/8FF43441FDA532D6.json.jgz \
    clips-animit/451E424AF0DAC82D.json.jgz \
    clips-animit/0142B860C4A67599.json.jgz \
    clips-animit/D82A77B2A55244B4.json.jgz \
    clips-animit/44364113642719FE.json.jgz \
    clips-animit/FFD2E47A37C3D297.json.jgz \
    clips-animit/07367460054423B8.json.jgz \
    clips-animit/207588BBFF7AB6B0.json.jgz \
    clips-animit/EAC96CD464BFB1E3.json.jgz \
    clips-animit/A726CBDBA10D38A1.json.jgz \
    clips-animit/5BE437E493E69BD2.json.jgz \
    clips-animit/425D2887F815C381.json.jgz \
    clips-animit/F8CD1490EC5FE1B2.json.jgz \
    clips-animit/71EFD44308715D97.json.jgz clips-animit/BDA5102B40E56EC4.json.jgz \
    clips-animit/CECFE9A9B3F2DAD5.json.jgz clips-animit/6D8435B2091331A6.json.jgz \
    clips-animit/C1FC03FE0CF123B2.json.jgz clips-animit/0B8C17F518A70581.json.jgz \
    clips-animit/A356D13F097B876A.json.jgz clips-animit/EE2CC5361645F579.json.jgz \
    clips-animit/862B4FFAF1446B4B.json.jgz clips-animit/7BDC8BE0B4A38AD8.json.jgz \
    clips-animit/88767B01C9DF607B.json.jgz clips-animit/7E27B6E78D3E8008.json.jgz \
    clips-animit/82899131D75F9A6F.json.jgz clips-animit/4B79EA6B99C4CE23.json.jgz \
    clips-animit/3C88827B0CC0104F.json.jgz clips-animit/1ED2159CC21BBD81.json.jgz \
    clips-animit/ACD3D07531176494.json.jgz clips-animit/4EC04FD5852FBE90.json.jgz \
    clips-animit/C0B492C17F5BCB7C.json.jgz \
    clips-animit/BA1901DEBFD9F088.json.jgz clips-animit/376A007626226B90.json.jgz \
    clips-animit/4315BC99DB6017BA.json.jgz; do
  src=""
  for cand in "$ROOT_CLIPS" "$ASSET_ROOT" "$ROOT" "$CLIP_STAGE"; do
    [ -f "$cand/assets/moves/2k26/$clip" ] && { src="$cand/assets/moves/2k26/$clip"; break; }
  done
  [ -n "$src" ] || {
    echo "FAIL: held clip input missing (sparse checkout?): assets/moves/2k26/$clip"; exit 3; }
  [ "$src" = "$CLIP_STAGE/assets/moves/2k26/$clip" ] || cp "$src" "$CLIP_STAGE/assets/moves/2k26/$clip"
done
# Sentinel crowd/referee/prematch: bake all 943 clips (body+companion
# rotation) from anim26 bundles 42/43/54/55. Fail loud if bundles or
# bone maps are not checked out - no silent idle fallback.
SENTINEL_ROOT="$ROOT"
[ -f "$SENTINEL_ROOT/top-rope/docs/rig/k26_universal_bone_maps.json" ] || SENTINEL_ROOT="$ASSET_ROOT"
SENTINEL_BUNDLES="$ROOT/top-rope/assets/bundles/anim26"
[ -f "$SENTINEL_BUNDLES/anim26_42_base.zip" ] || SENTINEL_BUNDLES="$ASSET_ROOT/top-rope/assets/bundles/anim26"
if [ "${FORCE_ASSETS:-0}" = "1" ] || [ ! -f "$PROJ/assets/sentinel_clips.json" ] \
    || [ "$PROJ/prep_sentinel_clips.py" -nt "$PROJ/assets/sentinel_clips.json" ]; then
  python3 "$PROJ/prep_sentinel_clips.py" "$SENTINEL_ROOT" \
    "$PROJ/assets/sentinel_clips.json" --bundle-dir "$SENTINEL_BUNDLES"
else
  echo "reuse baked sentinel_clips.json"
fi
if [ "${FORCE_ASSETS:-0}" = "1" ] || [ ! -f "$PROJ/assets/clips_match.json" ] \
    || [ "$PROJ/prep_match_clips.py" -nt "$PROJ/assets/clips_match.json" ] \
    || [ "$PROJ/prep_clips.py" -nt "$PROJ/assets/clips_match.json" ]; then
  python3 "$PROJ/prep_match_clips.py" "$CLIP_STAGE" "$PROJ/assets/clips_match.json"
else
  echo "reuse baked clips_match.json"
fi
# Held entrance/bell/chant audio (asset root or this clone).
copy_audio() {  # src_rel dest [transcode]
  # Reuse existing dest: re-transcoding theme each run changed its
  # hash and forced a full Godot import every run (measured).
  [ -f "$PROJ/assets/$2" ] && { echo "reuse generated $2"; return; }
  src=""
  for cand in "$ASSET_ROOT" "$ROOT"; do
    [ -f "$cand/$1" ] && { src="$cand/$1"; break; }
  done
  if [ -z "$src" ] && [ -f "$PROJ/assets/$2" ]; then
    echo "reuse generated $2 (source not in sparse tree)"; return
  fi
  [ -n "$src" ] || { echo "FAIL: held audio missing: $1"; exit 3; }
  if [ "${3:-}" = "transcode" ]; then
    ffmpeg -v error -y -i "$src" -c:a libvorbis -q:a 5 "$PROJ/assets/$2"
  else
    cp "$src" "$PROJ/assets/$2"
  fi
}
copy_audio "assets/audio/bannon_theme.m4a" theme_bannon.ogg transcode
copy_audio "assets/audio/2k26/theme_2k26_02.ogg" theme_viper.ogg
copy_audio "assets/audio/2k26/bell_1.ogg" bell.ogg
copy_audio "assets/audio/2k26/chant_pop_1.ogg" chant_pop.ogg
copy_audio "assets/audio/2k26/hit_heavy_1.ogg" cage_smash.ogg

echo "godot: $($GODOT --version 2>/dev/null | head -1)"
echo "load: $(cat /proc/loadavg)"
# Separate manifest per runner: alternating route/match runs
# used to overwrite one manifest and force a full reimport.
MANIFEST="$PROJ/assets/.asset-manifest-match.sha256"
TMP_MANIFEST="$(mktemp)"
(cd "$PROJ/assets" && sha256sum \
  bannon_2k26rig.glb viper_2k26rig.glb fleetcenter_new__bakedfile01.glb \
  header__bakedfile01.glb curtain__bakedfile01.glb \
  wall_l__bakedfile01.glb wall_r__bakedfile01.glb ring_mat.glb \
  led_apron.glb led_corner_post.glb turnbuckle.glb turnbuckle_cover.glb \
  rope.glb floor.glb floor_mattress.glb titantron.glb stairs.glb \
  9383_chain_link_fence.glb \
  0006_announcer_table.glb barricade_modern_led.glb arena_chair.glb \
  4408_at_cover_22.glb 4409_at_monitor_22.glb \
  0012_commentators_chair.glb referee_00_2019.glb marks_cole.glb \
  cody_sober.glb cody_coked.glb \
  M_00_textured.glb M_01_textured.glb M_02_textured.glb \
  M_03_textured.glb M_04_textured.glb M_05_textured.glb \
  M_06_textured.glb F_00_textured.glb F_01_textured.glb \
  F_02_textured.glb F_03_textured.glb M_00_h2_textured.glb \
  M_02_h1_textured.glb F_00_h1_textured.glb F_02_h1_textured.glb clips_match.json sentinel_clips.json sentinel_clips.bin \
  theme_bannon.ogg theme_viper.ogg bell.ogg chant_pop.ogg cage_smash.ogg) > "$TMP_MANIFEST"
if [ "${FORCE_IMPORT:-0}" != "1" ] && [ -f "$MANIFEST" ] \
    && cmp -s "$TMP_MANIFEST" "$MANIFEST" \
    && [ -n "$(ls "$PROJ/.godot/imported" 2>/dev/null)" ]; then
  echo "import: cached (asset manifest unchanged, FORCE_IMPORT=1 to redo)"
  rm -f "$TMP_MANIFEST"
else
  echo "import: asset manifest changed or FORCE_IMPORT=1"
  time "$GODOT" --headless --path "$PROJ" --import
  mv "$TMP_MANIFEST" "$MANIFEST"
fi

if [ "${1:-}" = "--play" ]; then
  exec "$GODOT" --path "$PROJ" res://match.tscn --resolution 960x540
fi

if [ "${1:-}" = "--route-check" ]; then
  TELEMETRY="${2:?usage: run_match.sh --route-check <telemetry.json>}"
  mkdir -p "$(dirname "$TELEMETRY")"
  time "$GODOT" --headless --path "$PROJ" res://match.tscn \
    --fixed-fps 60 --resolution 960x540 \
    -- --demo ${DEMO_ARGS:-} --telemetry="$TELEMETRY"
  ls -lh "$TELEMETRY"
  exit 0
fi

OUT="${1:-$ROOT/tools/godot-proof/match-out.avi}"
FPS="${2:-60}"
TELEMETRY="${TELEMETRY:-$OUT.telemetry.json}"
mkdir -p "$(dirname "$OUT")" "$(dirname "$TELEMETRY")"
time xvfb-run -a -s "-screen 0 1280x720x24" "$GODOT" --path "$PROJ" \
  res://match.tscn --rendering-driver opengl3 --write-movie "$OUT" \
  --fixed-fps "$FPS" --resolution "${MATCH_RES:-960x540}" \
  -- --demo ${DEMO_ARGS:-} --telemetry="$TELEMETRY"
ls -lh "$OUT" "$TELEMETRY"
