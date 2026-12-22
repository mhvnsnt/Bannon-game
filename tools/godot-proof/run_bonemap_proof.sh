#!/usr/bin/env bash
# Bone-map proof render: converted VPW2/AKI/Tekken proof pairs on real
# 2k26rig fighters. Additive scene; route/match/crowd untouched.
# Usage: tools/godot-proof/run_bonemap_proof.sh [out.avi] [telemetry.json]
# Requires assets/bonemap_clips.json baked by bonemap_convert proof step
# (docs/evidence/nm-bonemap-dec22/REPORT.md).
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
PROJ="$ROOT/tools/godot-proof"
GODOT="${GODOT:-$HOME/workspace/tools/godot/Godot_v4.7.2-stable_linux.x86_64}"
[ -x "$GODOT" ] || { echo "FAIL: godot binary not held at $GODOT"; exit 3; }
mkdir -p "$PROJ/assets"
for f in bannon viper; do
  src="$ROOT/assets/characters/$f/${f}_2k26rig.glb"
  dst="$PROJ/assets/${f}_2k26rig.glb"
  [ -f "$src" ] || { echo "FAIL: held asset missing: $src"; exit 3; }
  if [ "${FORCE_ASSETS:-0}" = "1" ] || [ ! -f "$dst" ]; then
    python3 "$PROJ/transcode_glb_webp.py" "$src" "$dst"
  fi
done
[ -f "$PROJ/assets/bonemap_clips.json" ] || {
  echo "FAIL: $PROJ/assets/bonemap_clips.json missing (bake proof clips first)"
  exit 3; }
OUT="${1:-$PROJ/bonemap_proof.avi}"
TELEMETRY="${2:-$OUT.telemetry.json}"
mkdir -p "$(dirname "$OUT")" "$(dirname "$TELEMETRY")"
"$GODOT" --headless --path "$PROJ" --import
xvfb-run -a -s "-screen 0 1280x720x24" "$GODOT" --path "$PROJ" \
  --rendering-driver opengl3 --write-movie "$OUT" --fixed-fps 60 \
  --resolution 960x540 res://bonemap_proof.tscn -- --telemetry="$TELEMETRY"
ls -lh "$OUT" "$TELEMETRY"
