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
  python3 "$PROJ/transcode_glb_webp.py" "$1" "$PROJ/assets/$(basename "$1")"
}
copy_glb "$ROOT/assets/characters/bannon/bannon_2k26rig.glb"
copy_glb "$ROOT/assets/characters/viper/viper_2k26rig.glb"
copy_glb "$ROOT/assets/models/2k26/arena/arena2k26_lod.glb"
for part in ring_mat led_apron led_corner_post turnbuckle turnbuckle_cover \
    rope floor floor_mattress titantron stairs; do
  copy_glb "$ROOT/assets/reference/wwe2k26/glb/arena/$part.glb"
done
# Decoded exact paired source clips -> compact JSON the scene samples.
python3 "$PROJ/prep_clips.py" "$ROOT" "$PROJ/assets/clips.json"

echo "godot: $($GODOT --version 2>/dev/null | head -1)"
echo "load: $(cat /proc/loadavg)"
MANIFEST="$PROJ/assets/.asset-manifest.sha256"
TMP_MANIFEST="$(mktemp)"
(cd "$PROJ/assets" && sha256sum \
  bannon_2k26rig.glb viper_2k26rig.glb arena2k26_lod.glb ring_mat.glb \
  led_apron.glb led_corner_post.glb turnbuckle.glb turnbuckle_cover.glb \
  rope.glb floor.glb floor_mattress.glb titantron.glb stairs.glb \
  clips.json) > "$TMP_MANIFEST"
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
    --fixed-fps 30 --resolution 960x540 \
    -- --telemetry="$TELEMETRY"
  ls -lh "$TELEMETRY"
  exit 0
fi

OUT="${1:-$ROOT/tools/godot-proof/out.avi}"
FPS="${2:-30}"
TELEMETRY="${TELEMETRY:-$OUT.telemetry.json}"
mkdir -p "$(dirname "$OUT")" "$(dirname "$TELEMETRY")"
# --headless uses the dummy rendering driver and write-movie crashes
# (texture_2d_get null, verified 4.7.2). Movie needs real rendering:
# Xvfb + OpenGL Compatibility driver, still no browser/GPU.
time xvfb-run -a -s "-screen 0 1280x720x24" "$GODOT" --path "$PROJ" \
  --rendering-driver opengl3 --write-movie "$OUT" --fixed-fps "$FPS" \
  --resolution 960x540 -- --telemetry="$TELEMETRY"
ls -lh "$OUT" "$TELEMETRY"
