#!/usr/bin/env bash
# Bannon Godot write-movie route proof runner.
# Usage: tools/godot-proof/run_movie.sh [out.avi] [fixed_fps]
# Copies the real 2k26rig GLBs in (not duplicated in git), imports, then
# renders a deterministic fixed-fps movie headless. No browser.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
PROJ="$ROOT/tools/godot-proof"
OUT="${1:-$ROOT/tools/godot-proof/out.avi}"
FPS="${2:-30}"
GODOT="${GODOT:-$HOME/workspace/tools/godot/Godot_v4.7.2-stable_linux.x86_64}"
[ -x "$GODOT" ] || { echo "FAIL: godot binary not held at $GODOT"; exit 3; }
mkdir -p "$PROJ/assets"
# Godot glTF cannot import EXT_texture_webp textures (verified 4.7.2);
# transcode the copies to PNG, mesh/skin untouched.
python3 "$PROJ/transcode_glb_webp.py" "$ROOT/assets/characters/bannon/bannon_2k26rig.glb" "$PROJ/assets/bannon_2k26rig.glb"
python3 "$PROJ/transcode_glb_webp.py" "$ROOT/assets/characters/viper/viper_2k26rig.glb" "$PROJ/assets/viper_2k26rig.glb"
# Real 2K26 arena (LOD shell) + ring kit, same webp transcode route
# (arena/ring GLBs carry no webp images today; transcode is a no-op copy
# that keeps one route for every GLB entering Godot).
python3 "$PROJ/transcode_glb_webp.py" "$ROOT/assets/models/2k26/arena/arena2k26_lod.glb" "$PROJ/assets/arena2k26_lod.glb"
python3 "$PROJ/transcode_glb_webp.py" "$ROOT/assets/ring/bannon_ring.glb" "$PROJ/assets/bannon_ring.glb"
# Decoded 2K26 source clips -> compact JSON the scene samples.
python3 "$PROJ/prep_clips.py" "$ROOT" "$PROJ/assets/clips.json"
echo "godot: $($GODOT --version 2>/dev/null | head -1)"
echo "load: $(cat /proc/loadavg)"
if [ -n "$(ls "$PROJ/.godot/imported" 2>/dev/null)" ] && [ "${FORCE_IMPORT:-0}" != "1" ]; then
  echo "import: cached (.godot/imported present, FORCE_IMPORT=1 to redo)"
else
  time "$GODOT" --headless --path "$PROJ" --import
fi
# --headless uses the dummy rendering driver and write-movie crashes
# (texture_2d_get null, verified 4.7.2). Movie needs real rendering:
# Xvfb + OpenGL Compatibility driver, still no browser/GPU.
time xvfb-run -a -s "-screen 0 1280x720x24" "$GODOT" --path "$PROJ" --rendering-driver opengl3 --write-movie "$OUT" --fixed-fps "$FPS" --resolution 960x540
ls -lh "$OUT"
