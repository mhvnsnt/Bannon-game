#!/usr/bin/env bash
# Full-route reproducible pass: run the Godot fighting-clean route three
# times at fixed 60 fps, gate every rendered frame of each run, and
# require byte-identical frame telemetry across all three runs.
# Usage: tools/godot-proof/run_route_gate.sh [workdir] [gate.json]
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
PROJ="$ROOT/tools/godot-proof"
WORK="${1:-/tmp/bannon-godot-route-gate}"
GATE_JSON="${2:-$WORK/route-gate.json}"
mkdir -p "$WORK" "$(dirname "$GATE_JSON")"
for i in 1 2 3; do
  echo "=== route run $i/3 ==="
  "$PROJ/run_movie.sh" --route-check "$WORK/telemetry-$i.json"
done
python3 "$PROJ/route_gate.py" \
  "$WORK/telemetry-1.json" "$WORK/telemetry-2.json" "$WORK/telemetry-3.json" \
  --compare --json "$GATE_JSON"
