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
PROJ="$ROOT/tools/godot-proof"
GODOT="${GODOT:-$HOME/workspace/tools/godot/Godot_v4.7.2-stable_linux.x86_64}"
[ -x "$GODOT" ] || { echo "FAIL: godot binary not held at $GODOT"; exit 3; }
mkdir -p "$PROJ/assets"

copy_glb() {
  python3 "$PROJ/transcode_glb_webp.py" "$1" "$PROJ/assets/$(basename "$1")"
}
copy_glb "$ROOT/assets/characters/bannon/bannon_2k26rig.glb"
copy_glb "$ROOT/assets/characters/viper/viper_2k26rig.glb"
copy_glb "$ROOT/assets/models/2k26/arena/arena2k26_lod.glb"
for part in ring_mat led_apron led_corner_post turnbuckle turnbuckle_cover \
    rope floor floor_mattress titantron stairs 0006_announcer_table; do
  copy_glb "$ROOT/assets/reference/wwe2k26/glb/arena/$part.glb"
done
# Visuals 1504690: real referee + textured audience variants only
# (audience lod1 GLBs are untextured and must never be shown).
python3 "$PROJ/transcode_glb_webp.py" \
  "$ROOT/assets/models/2k26/referee_00_2019/base.glb" \
  "$PROJ/assets/referee_00_2019.glb"
for aud in M_04_textured M_05_textured M_06_textured F_00_textured \
    F_01_textured F_00_h1_textured; do
  copy_glb "$ROOT/assets/reference/wwe2k26/glb/audience/$aud.glb"
done
python3 "$PROJ/prep_match_clips.py" "$ROOT" "$PROJ/assets/clips_match.json"

echo "godot: $($GODOT --version 2>/dev/null | head -1)"
echo "load: $(cat /proc/loadavg)"
MANIFEST="$PROJ/assets/.asset-manifest.sha256"
TMP_MANIFEST="$(mktemp)"
(cd "$PROJ/assets" && sha256sum \
  bannon_2k26rig.glb viper_2k26rig.glb arena2k26_lod.glb ring_mat.glb \
  led_apron.glb led_corner_post.glb turnbuckle.glb turnbuckle_cover.glb \
  rope.glb floor.glb floor_mattress.glb titantron.glb stairs.glb \
  0006_announcer_table.glb referee_00_2019.glb \
  M_04_textured.glb M_05_textured.glb M_06_textured.glb F_00_textured.glb \
  F_01_textured.glb F_00_h1_textured.glb \
  clips_match.json) > "$TMP_MANIFEST"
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
    --fixed-fps 30 --resolution 960x540 \
    -- --demo --telemetry="$TELEMETRY"
  ls -lh "$TELEMETRY"
  exit 0
fi

OUT="${1:-$ROOT/tools/godot-proof/match-out.avi}"
FPS="${2:-30}"
TELEMETRY="${TELEMETRY:-$OUT.telemetry.json}"
mkdir -p "$(dirname "$OUT")" "$(dirname "$TELEMETRY")"
time xvfb-run -a -s "-screen 0 1280x720x24" "$GODOT" --path "$PROJ" \
  res://match.tscn --rendering-driver opengl3 --write-movie "$OUT" \
  --fixed-fps "$FPS" --resolution 960x540 \
  -- --demo --telemetry="$TELEMETRY"
ls -lh "$OUT" "$TELEMETRY"
