#!/bin/sh
# Exact held-material route (owner owns TEKKEN 7 Steam app 389730; banks already extracted in GRE).
# Usage: fetch_banks.sh <code> <outdir>   e.g. kin ./banks
set -eu; CODE=${1:?code}; OUT=${2:?outdir}; mkdir -p "$OUT"
for p in "teardown/tekken7-steam/tkdata/mothead/mask/${CODE}rotsm.arc" "teardown/tekken7-steam/tkdata/mothead/mask/common.arc" "teardown/tekken7-steam/tkdata/mothead/json/${CODE}mot.json"; do
  gh api -H "Accept: application/vnd.github.raw" "repos/mhvnsnt/game-reverse-engineering/contents/$p" > "$OUT/$(basename "$p")"
done
python3 "$(dirname "$0")/t7_clipmap.py" "$OUT/${CODE}mot.json" "$OUT/${CODE}rotsm.arc" "$OUT/${CODE}_clipmap.json" "$OUT/common.arc"
