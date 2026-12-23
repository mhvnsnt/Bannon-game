#!/usr/bin/env bash
# Bannon Godot fighting-clean proof runner.
# Usage:
#   tools/godot-proof/run_movie.sh [out.avi] [fixed_fps]
#   tools/godot-proof/run_movie.sh --route-check <telemetry.json>
# Copies real 2k26rig fighters + real 2K26 ring/arena kit GLBs in (not
# duplicated in git), bakes exact paired source clips, imports when the
# asset manifest changed, then renders a deterministic fixed-fps movie
# (or runs the same fixed-step route without a movie for the route gate).
# No browser.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
PROJ="$ROOT/tools/godot-proof"
GODOT="${GODOT:-$HOME/workspace/tools/godot/Godot_v4.7.2-stable_linux.x86_64}"
[ -x "$GODOT" ] || { echo "FAIL: godot binary not held at $GODOT"; exit 3; }
mkdir -p "$PROJ/assets"

# Godot glTF cannot import EXT_texture_webp textures (verified 4.7.2);
# transcode the copies to PNG, mesh/skin untouched. Kit/arena GLBs carry
# JPEG/PNG today; same route keeps one path for every GLB entering Godot.
copy_glb() {
  # Reuse an already-transcoded copy (same route as run_match.sh;
  # re-transcoding every GLB each run burned minutes under load).
  if [ "${FORCE_ASSETS:-0}" != "1" ] && [ -f "$PROJ/assets/$(basename "$1")" ]; then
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
  [ -f "$1" ] || { echo "FAIL: held asset missing: $1"; exit 3; }
  case "$2" in
    marks_cole.glb)
      python3 "$PROJ/transcode_glb_webp.py" "$1" "$PROJ/assets/$2" --max-image 1024 ;;
    *)
      python3 "$PROJ/transcode_glb_webp.py" "$1" "$PROJ/assets/$2" ;;
  esac
}
# Lane C Dec 20: arena shell texture gate, fail-loud before any render.
python3 "$PROJ/arena_shell_gate.py" --root "$ROOT" || exit 3
copy_glb "$ROOT/assets/characters/bannon/bannon_2k26rig.glb"
copy_glb "$ROOT/assets/characters/viper/viper_2k26rig.glb"
for part in fleetcenter_new__bakedfile01 header__bakedfile01 \
    curtain__bakedfile01 wall_l__bakedfile01 wall_r__bakedfile01; do
  copy_glb "$ROOT/assets/models/2k26/arena/$part.glb"
done
for part in ring_mat led_apron led_corner_post turnbuckle turnbuckle_cover \
    rope floor floor_mattress titantron stairs 0006_announcer_table \
    barricade_modern_led arena_chair 4408_at_cover_22 \
    4409_at_monitor_22 0012_commentators_chair; do
  copy_glb "$ROOT/assets/reference/wwe2k26/glb/arena/$part.glb"
done
# Visuals lane Dec 20: real referee + textured audience variants only
# (audience lod1 GLBs are untextured and must never be shown).
copy_glb_as "$ROOT/assets/models/2k26/referee_00_2019/base.glb" referee_00_2019.glb
# Canon announce desk (owner Dec22 Marks/Cody/Bob, not Booker/Corey).
copy_glb_as "$ROOT/assets/models/2k26/marks/marks_cole.glb" marks_cole.glb
copy_glb_as "$ROOT/assets/models/CODY_sober_repaired.glb" cody_sober.glb
copy_glb_as "$ROOT/assets/models/CODY_stressed_repaired.glb" cody_coked.glb
AUDIENCE="M_00_textured M_01_textured M_02_textured M_03_textured \
  M_04_textured M_05_textured M_06_textured F_00_textured \
  F_01_textured F_02_textured F_03_textured M_00_h2_textured \
  M_02_h1_textured F_00_h1_textured F_02_h1_textured"
for aud in $AUDIENCE; do
  copy_glb "$ROOT/assets/reference/wwe2k26/glb/audience/$aud.glb"
done
# Decoded exact paired source clips -> compact JSON the scene samples.
for clip in clip-joint-hashes.json clips-animit/FE499E6930958024.json.jgz \
    clips-animit/9C4A4C3F766DCF90.json.jgz clips-animit/FBE280371FDB0ABF.json.jgz \
    clips-animit/272E6877F847351A.json.jgz clips-animit/C6C1DC717910F8A9.json.jgz \
    clips-animit/DB3E4EA4F1A07CC1.json.jgz clips-animit/91AE3AADE5EA9AF2.json.jgz; do
  [ -f "$ROOT/assets/moves/2k26/$clip" ] || {
    echo "FAIL: held clip input missing (sparse checkout?): assets/moves/2k26/$clip"; exit 3; }
done
# Reuse baked clips when newer than the prep script (deterministic
# bake; FORCE_ASSETS=1 rebakes).  Editing prep_clips.py rebakes.
if [ "${FORCE_ASSETS:-0}" = "1" ] || [ ! -f "$PROJ/assets/clips.json" ] \
    || [ "$PROJ/prep_clips.py" -nt "$PROJ/assets/clips.json" ]; then
  python3 "$PROJ/prep_clips.py" "$ROOT" "$PROJ/assets/clips.json"
else
  echo "reuse baked clips.json"
fi
# Sentinel crowd/referee/prematch pack (all 943, body+companion).
if [ "${FORCE_ASSETS:-0}" = "1" ] || [ ! -f "$PROJ/assets/sentinel_clips.json" ] \
    || [ "$PROJ/prep_sentinel_clips.py" -nt "$PROJ/assets/sentinel_clips.json" ]; then
  python3 "$PROJ/prep_sentinel_clips.py" "$ROOT" \
    "$PROJ/assets/sentinel_clips.json" \
    --bundle-dir "$ROOT/top-rope/assets/bundles/anim26"
else
  echo "reuse baked sentinel_clips.json"
fi

echo "godot: $($GODOT --version 2>/dev/null | head -1)"
echo "load: $(cat /proc/loadavg)"
# Separate manifest per runner: alternating route/match runs
# used to overwrite one manifest and force a full reimport.
MANIFEST="$PROJ/assets/.asset-manifest-route.sha256"
TMP_MANIFEST="$(mktemp)"
(cd "$PROJ/assets" && sha256sum \
  bannon_2k26rig.glb viper_2k26rig.glb fleetcenter_new__bakedfile01.glb \
  header__bakedfile01.glb curtain__bakedfile01.glb \
  wall_l__bakedfile01.glb wall_r__bakedfile01.glb ring_mat.glb \
  led_apron.glb led_corner_post.glb turnbuckle.glb turnbuckle_cover.glb \
  rope.glb floor.glb floor_mattress.glb titantron.glb stairs.glb \
  0006_announcer_table.glb barricade_modern_led.glb arena_chair.glb \
  4408_at_cover_22.glb 4409_at_monitor_22.glb \
  0012_commentators_chair.glb referee_00_2019.glb marks_cole.glb \
  cody_sober.glb cody_coked.glb \
  M_00_textured.glb M_01_textured.glb M_02_textured.glb \
  M_03_textured.glb M_04_textured.glb M_05_textured.glb \
  M_06_textured.glb F_00_textured.glb F_01_textured.glb \
  F_02_textured.glb F_03_textured.glb M_00_h2_textured.glb \
  M_02_h1_textured.glb F_00_h1_textured.glb F_02_h1_textured.glb \
  clips.json sentinel_clips.json sentinel_clips.bin) > "$TMP_MANIFEST"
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

if [ "${1:-}" = "--route-check" ]; then
  TELEMETRY="${2:?usage: run_movie.sh --route-check <telemetry.json>}"
  mkdir -p "$(dirname "$TELEMETRY")"
  # Same fixed-step scene, no movie encode. Headless dummy rendering:
  # joint/camera telemetry is identical to the movie run (verified
  # 2026-12-19; only screen-x differs with headless viewport aspect),
  # and it runs in seconds instead of software-rendering
  # every frame. The movie route below still renders for real.
  time "$GODOT" --headless --path "$PROJ" \
    --fixed-fps 60 --resolution 960x540 \
    -- --telemetry="$TELEMETRY"
  ls -lh "$TELEMETRY"
  exit 0
fi

OUT="${1:-$ROOT/tools/godot-proof/out.avi}"
FPS="${2:-60}"
TELEMETRY="${TELEMETRY:-$OUT.telemetry.json}"
mkdir -p "$(dirname "$OUT")" "$(dirname "$TELEMETRY")"
# --headless uses the dummy rendering driver and write-movie crashes
# (texture_2d_get null, verified 4.7.2). Movie needs real rendering:
# Xvfb + OpenGL Compatibility driver, still no browser/GPU.
time xvfb-run -a -s "-screen 0 1280x720x24" "$GODOT" --path "$PROJ" \
  --rendering-driver opengl3 --write-movie "$OUT" --fixed-fps "$FPS" \
  --resolution 960x540 -- --telemetry="$TELEMETRY"
ls -lh "$OUT" "$TELEMETRY"
