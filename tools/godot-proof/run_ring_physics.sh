#!/bin/bash
# Lane G ring physics proof. Kit/fighter GLBs copied in like run_movie.sh
# (not duplicated in git); chair from repo weapons GLB. — Muse Cape
set -euo pipefail
cd "$(dirname "$0")"
GODOT="${GODOT:-godot}"
mkdir -p assets
for f in ring_mat led_apron led_corner_post turnbuckle_cover floor bannon_2k26rig; do
  [ -f "assets/$f.glb" ] || echo "WARN assets/$f.glb missing (copy via run_movie.sh prep)"
done
[ -f assets/chair_2k26.glb ] || cp ../../../assets/models/2k26/weapons/0004-dent-able-chair-black.glb assets/chair_2k26.glb
export RING_PHYS_TELEMETRY="${RING_PHYS_TELEMETRY:-$PWD/ring_physics_telemetry.json}"
xvfb-run -a "$GODOT" --path . --fixed-fps 60 ring_physics_proof.tscn
python3 ring_physics_gate.py "$RING_PHYS_TELEMETRY"
