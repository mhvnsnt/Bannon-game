#!/usr/bin/env bash
# BANNON NODE GATE - DEFAULT VERDICT ROUTE (2026-12-19).
#
# The verdict comes from node first, always: zero browser, zero render.
# Browser capture is for visual proof only, after the gate verdict.
# Full route order: docs/evidence/godot-clean-2026-12-19/NODE_GATE_DEFAULT.md
#
# Runs, in order, each under `nice -n 10`:
#   1. node tools/harness/self_audit_gate.cjs --self-test
#      (adversarial: plants every defect class, requires detection,
#       plus a clean run that must pass)
#   2. node tools/harness/self_audit_gate.cjs <telemetry.json> [--strict]
#      for each telemetry file given.
#
# Usage:
#   tools/harness/run_gate_default.sh [--strict] [--no-self-test] [telemetry.json ...]
#   tools/harness/run_gate_default.sh            # self-test only
#
# Exit codes are the gate's own, preserved:
#   0 = PASS (self-test and every telemetry file passed)
#   1 = FAIL (self-test or any telemetry file failed the gate)
#   2 = usage/io error (bad flag, missing file, gate or node not found)
# With several files the worst code wins (2 over 1 over 0); every file
# still runs, so one bad file never hides the verdicts of the rest.
set -uo pipefail

ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
GATE="$ROOT/tools/harness/self_audit_gate.cjs"
STRICT=0
SELF_TEST=1
FILES=()

usage() {
  echo "usage: $0 [--strict] [--no-self-test] [telemetry.json ...]" >&2
  echo "  no files = self-test only. exit 0 PASS, 1 FAIL, 2 usage/io." >&2
}

for arg in "$@"; do
  case "$arg" in
    --strict) STRICT=1 ;;
    --no-self-test) SELF_TEST=0 ;;
    --self-test) SELF_TEST=1 ;;
    -h|--help) usage; exit 0 ;;
    -*) echo "ERROR: unknown flag: $arg" >&2; usage; exit 2 ;;
    *) FILES+=("$arg") ;;
  esac
done

command -v node >/dev/null 2>&1 || { echo "ERROR: node not on PATH" >&2; exit 2; }
[ -f "$GATE" ] || { echo "ERROR: gate not found: $GATE" >&2; exit 2; }

now_s() { date +%s.%N; }
elapsed() { awk -v a="$1" -v b="$2" 'BEGIN { printf "%.1f", b - a }'; }

WORST=0
RESULTS=()
TOTAL_START="$(now_s)"

# run_one <label> <gate args...>
run_one() {
  local label="$1"; shift
  local start end code verdict
  echo "== $label"
  echo "   nice -n 10 node tools/harness/self_audit_gate.cjs $*"
  start="$(now_s)"
  nice -n 10 node "$GATE" "$@"
  code=$?
  end="$(now_s)"
  case "$code" in
    0) verdict="PASS" ;;
    1) verdict="FAIL" ;;
    *) verdict="ERROR"; code=2 ;;
  esac
  [ "$code" -gt "$WORST" ] && WORST="$code"
  RESULTS+=("$(printf '%-5s exit=%d %6ss  %s' "$verdict" "$code" "$(elapsed "$start" "$end")" "$label")")
  echo "-- $verdict (exit $code, $(elapsed "$start" "$end")s) $label"
  echo
}

echo "node gate default verdict route - zero browser"
echo "node: $(node --version)  load: $(cut -d' ' -f1-3 /proc/loadavg 2>/dev/null || echo unknown)"
echo

if [ "$SELF_TEST" -eq 1 ]; then
  run_one "self-test" --self-test
fi

for f in ${FILES[@]+"${FILES[@]}"}; do
  if [ "$STRICT" -eq 1 ]; then
    run_one "$f" "$f" --strict
  else
    run_one "$f" "$f"
  fi
done

if [ "$SELF_TEST" -eq 0 ] && [ "${#FILES[@]}" -eq 0 ]; then
  echo "ERROR: nothing to run (--no-self-test with no telemetry files)" >&2
  usage
  exit 2
fi

TOTAL_END="$(now_s)"
echo "== SUMMARY"
for line in "${RESULTS[@]}"; do echo "   $line"; done
case "$WORST" in
  0) echo "VERDICT: PASS (exit 0, total $(elapsed "$TOTAL_START" "$TOTAL_END")s)" ;;
  1) echo "VERDICT: FAIL (exit 1, total $(elapsed "$TOTAL_START" "$TOTAL_END")s)" ;;
  *) echo "VERDICT: ERROR (exit 2, total $(elapsed "$TOTAL_START" "$TOTAL_END")s)" ;;
esac
exit "$WORST"
