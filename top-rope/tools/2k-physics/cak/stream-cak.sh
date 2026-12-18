#!/bin/bash
# stream-cak.sh — extract ONE CAK from a FitGirl bin, verify, catalog, delete.
# Streaming driver for the bannon-fitgirl-unpack lane (Mars's order 2026-11-21).
# Follows the proven pull-kinshasa/pull-animit template exactly.
#
# Usage: stream-cak.sh <bin> <cak-file> <expected-bytes> [keep]
#   bin: fg-01 | fg-02 | fg-03
#   cak-file: e.g. bakedfile02.cak
#   expected-bytes: exact size from the fg-0X "t" log (filename event)
#   keep: if "keep", do NOT delete the CAK after cataloging (only for tiny
#         CAKs: bf02 5.3 MB, bf50 6.4 KB — negligible disk).
#
# What it does:
#   0. Gates: disk (>= CAK bytes + 2 GB floor), no other unarc running,
#      bin present, toolchain present.
#   1. Redirects Wine Temp to /dev/shm (srep spill mitigation), trap-restored.
#   2. unarc x <bin> -o+ -dp<staging> <cak-file> (output to a FILE, never SSH).
#   3. Verifies: file exists, exact byte size, FDIR magic header.
#   4. Catalogs the CAK (cak-list.js) -> /data/2k/extracted/2k26-subsets/
#      <cak>-catalog.json.gz + a stock-charId grep (Foley/Fenix/Batista/Angle/
#      Austin/RVD/Elias + the 43 stock charIds from PR #234).
#   5. Deletes the CAK unless "keep" (streaming: one at a time).
#   6. Appends a STAGED record (path/size/sha256/catalog) to the lane log.
#
# Run from the local machine via: nohup bash stream-cak.sh ... > log 2>&1 &
# (log on /data, NOT /tmp). Never pipe wine output through SSH.
set -u
umask 022

BIN="${1:?usage: stream-cak.sh <fg-01|fg-02|fg-03> <cak-file> <bytes> [keep]}"
CAK_FILE="${2:?}"
CAK_BYTES="${3:?}"
KEEP="${4:-delete}"

CAK_DIR="/data/2k/extracted/2k26"
CAK_PATH="${CAK_DIR}/${CAK_FILE}"
BIN_WIN="Z:\\data\\2k\\downloads\\2k26fg\\WWE 2K26 [FitGirl HV Repack]\\${BIN}.bin"
BIN_LINUX="/data/2k/downloads/2k26fg/WWE 2K26 [FitGirl HV Repack]/${BIN}.bin"
TOOLS="/data/2k/tools"
LOG_DIR="/data/2k/extracted"
UNARC_LOG="${LOG_DIR}/unarc-${BIN}-${CAK_FILE}.log"
CATALOG_DIR="/data/2k/extracted/2k26-subsets"
CATALOG="${CATALOG_DIR}/${CAK_FILE%.cak}-catalog.json.gz"
STAGE_LOG="${LOG_DIR}/fitgirl-staged.log"
WINE_TEMP="$HOME/.wine/drive_c/users/ubuntu/Temp"
SHM_TEMP="/dev/shm/wine-temp-fitgirl"

log() { echo "[$(date -u +%H:%M:%S)] $*"; }
die() { log "FATAL: $*"; exit 1; }
free_bytes() { df --output=avail -B1 / | tail -1; }

restore_temp() {
  if [ -L "$WINE_TEMP" ]; then
    rm -f "$WINE_TEMP"
    if [ -d "${WINE_TEMP}.real-fitgirl" ]; then mv "${WINE_TEMP}.real-fitgirl" "$WINE_TEMP"; else mkdir -p "$WINE_TEMP"; fi
    log "Wine Temp restored to real dir"
  fi
  rm -rf "$SHM_TEMP"
}
trap restore_temp EXIT

# ---------------- phase 0: gates ----------------
log "=== PHASE 0: gates (${CAK_FILE} from ${BIN}, expect ${CAK_BYTES} B) ==="
NEED=$((CAK_BYTES + 2000000000))
# Parent's pause rule (2026-11-21 ~11:32): if free is under ~5G, pause and
# report rather than starting a new extraction — regardless of CAK size.
# The gate is therefore max(CAK + 2G floor, 5G).
if [ "$NEED" -lt 5000000000 ]; then NEED=5000000000; fi
FREE=$(free_bytes)
log "free disk: ${FREE} B (need >= ${NEED} B)"
[ "$FREE" -ge "$NEED" ] || die "disk gate failed: ${FREE} < ${NEED}. Do not run until disk relief lands."
[ -f "$BIN_LINUX" ] || die "bin not found: $BIN_LINUX"
for f in "$HOME/.wine/drive_c/unarc_cmd.exe" "$HOME/.wine/drive_c/arc.ini" \
         "${TOOLS}/cak-helper-bin/AuroraCakHelper.exe" "${TOOLS}/dump-cak-catalog.js"; do
  [ -f "$f" ] || die "missing required file: $f"
done
command -v node >/dev/null || die "node not found"
command -v wine >/dev/null || die "wine not found"
if pgrep -f "unarc_cmd.exe" >/dev/null; then
  die "another unarc job is running — one at a time (RAM contention lesson)"
fi
log "gates OK"

# ---------------- phase 1: Temp -> /dev/shm ----------------
log "=== PHASE 1: redirect Wine Temp to /dev/shm ==="
mkdir -p "$SHM_TEMP"
if [ -d "$WINE_TEMP" ] && [ ! -L "$WINE_TEMP" ]; then
  mv "$WINE_TEMP" "${WINE_TEMP}.real-fitgirl"
  ln -s "$SHM_TEMP" "$WINE_TEMP"
  log "Temp redirected to $SHM_TEMP (restored on exit by trap)"
else
  log "Temp already a link or missing; leaving as-is"
fi

# ---------------- phase 2: unarc x ----------------
log "=== PHASE 2: extract ${CAK_FILE} from ${BIN} ==="
if [ -f "$CAK_PATH" ] && [ "$(stat -c %s "$CAK_PATH")" = "$CAK_BYTES" ]; then
  log "CAK already present with exact size — skipping unarc"
else
  export WINEDEBUG=-all
  export WINEPREFIX=/home/ubuntu/.wine
  cd /home/ubuntu/.wine/drive_c || die "cannot cd to wine C:"
  timeout 7200 wine unarc_cmd.exe x "$BIN_WIN" -o+ "-dpZ:\\data\\2k\\extracted\\2k26" "$CAK_FILE" \
    > "$UNARC_LOG" 2>&1
  UNARC_EXIT=$?
  echo "extract exit: $UNARC_EXIT" >> "$UNARC_LOG"
  log "unarc exit: $UNARC_EXIT (log: $UNARC_LOG)"
  [ -f "$CAK_PATH" ] || die "CAK missing after unarc (exit $UNARC_EXIT) — see $UNARC_LOG"
  GOT=$(stat -c %s "$CAK_PATH")
  [ "$GOT" = "$CAK_BYTES" ] || die "CAK size wrong: got $GOT, want $CAK_BYTES (partial kept at $CAK_PATH)"
  MAGIC=$(head -c 4 "$CAK_PATH")
  [ "$MAGIC" = "FDIR" ] || die "CAK header is not FDIR — corrupt extract"
  if [ "$UNARC_EXIT" != "0" ]; then
    log "WARNING: unarc exit was $UNARC_EXIT but CAK is complete + FDIR-valid (wine exit-hang precedent) — continuing"
  fi
  log "CAK verified: ${CAK_BYTES} bytes, FDIR header"
fi
log "free disk now: $(free_bytes) B"

# ---------------- phase 3: catalog ----------------
log "=== PHASE 3: catalog ${CAK_FILE} ==="
if [ -f "$CATALOG" ]; then
  cp "$CATALOG" "${CATALOG}.bak-$(date -u +%H%M%S)"
  log "backed up pre-existing catalog to ${CATALOG}.bak-*"
fi
node "${TOOLS}/dump-cak-catalog.js" "$CAK_PATH" "${CATALOG%.gz}" \
  || die "dump-cak-catalog.js failed — CAK kept at $CAK_PATH for inspection"
gzip -f "${CATALOG%.gz}"
[ -f "$CATALOG" ] || die "catalog missing after gzip: $CATALOG"
log "catalog written: $CATALOG ($(stat -c %s "$CATALOG") B)"
# Stock charId grep (PR #234 stock set): Foley 144/245/246/247, Fenix 1453,
# Angle 105, Austin 101, RVD 116, Abyss 1347, New Jack 1349, Khali 419,
# Muta 1117, Boogeyman 970, Lita 124, + ELIAS by name.
zgrep -o -E "Characters/(144|245|246|247|105|101|116|1453|1347|1349|419|1117|970|124)[_/][^\"']*" "$CATALOG" \
  | sort -u > "${LOG_DIR}/stock-hits-${CAK_FILE%.cak}.txt" || true
zgrep -o -E "[^\"']*ELIAS[^\"']*" "$CATALOG" | sort -u >> "${LOG_DIR}/stock-hits-${CAK_FILE%.cak}.txt" || true
HITS=$(wc -l < "${LOG_DIR}/stock-hits-${CAK_FILE%.cak}.txt")
log "stock-charId hits in catalog: $HITS (see stock-hits-${CAK_FILE%.cak}.txt)"

# ---------------- phase 4: stage record ----------------
SHA=$(sha256sum "$CAK_PATH" | cut -d' ' -f1)
{
  echo "${CAK_FILE} | ${CAK_BYTES} B | sha256:${SHA} | bin:${BIN} | catalog:${CATALOG} | $(date -u +%FT%TZ)"
} >> "$STAGE_LOG"
log "staged record appended to $STAGE_LOG"

# ---------------- phase 5: delete unless keep ----------------
if [ "$KEEP" = "keep" ]; then
  log "KEEP: ${CAK_PATH} left staged (${CAK_BYTES} B)"
else
  rm -f "$CAK_PATH"
  log "deleted $CAK_PATH (streaming: one at a time)"
fi
log "free disk now: $(free_bytes) B"
log "DONE: ${CAK_FILE} inventoried."
