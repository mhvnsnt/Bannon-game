set -euo pipefail
echo "host=$(hostname) user=$(whoami) runner=$RUNNER_NAME repo=$GITHUB_REPOSITORY"
# --- workspace wipe first (deploy-vm proven pattern; no checkout in this job) ---
ws="${GITHUB_WORKSPACE:-}"
if [ -n "$ws" ] && [ -d "$ws" ]; then find "$ws" -mindepth 1 -maxdepth 1 -exec rm -rf {} + 2>/dev/null || true; fi
df -h / /dev/shm
WORK=/dev/shm/bf01-true588; mkdir -p "$WORK"
cat > "$WORK/targets.tsv" <<'TSV'
Animation/Acts/Basic/MotionArea_00750_00760.clips	17904	750
Animation/Acts/Basic/MotionArea_01330_01370.clips	484056	1333,1334,1335,1336,1348,1349
Animation/Acts/Basic/MotionArea_01400_01420.clips	174256	1405
Animation/Acts/Basic/MotionArea_01510_01671.clips	570248	1510,1526,1527,1528,1566
Animation/Acts/Basic/MotionArea_02020_02100.clips	72280	2027,2028
Animation/Acts/Basic/MotionArea_02110_02125.clips	492912	2113,2114,2115,2116
Animation/Acts/Basic/MotionArea_02125_02130.clips	32784	2127
Animation/Acts/Basic/MotionArea_02150_02200.clips	339728	2150
Animation/Acts/Basic/MotionArea_02300_02500.clips	381784	2300,2301,2302,2304,2305,2306
Animation/Acts/Basic/MotionArea_03950_04010.clips	69552	3950,3960,3961,3962,3963,3970,3971,3972,3973
Animation/Acts/Basic/MotionArea_04050_04100.clips	73696	4051,4052
Animation/Acts/Basic/MotionArea_05000_05640.clips	11488	5000,5001,5002
Animation/Acts/Basic/MotionArea_05640_05800.clips	45376	5640
Animation/Acts/Basic/MotionArea_05847_05900.clips	71744	5847,5848
Animation/Acts/Basic/MotionArea_05900_05958.clips	46120	5900
Animation/Acts/Basic/MotionArea_05958_06000.clips	41856	5958
Animation/Acts/Basic/MotionArea_06500_06502.clips	21608	6500
Animation/Acts/Basic/MotionArea_10330_10900.clips	42240	10330
Animation/Acts/Basic/MotionArea_11600_11650.clips	187800	11600,11601,11602,11603,11604,11607
Animation/Acts/Basic/MotionArea_15430_15440.clips	1067024	15430,15431,15434,15435,15436,15437
Animation/Acts/Basic/MotionArea_15440_15450.clips	796128	15440,15442,15443
Animation/Acts/Basic/MotionArea_15540_15550.clips	76352	15540
Animation/Acts/Basic/MotionArea_15550_15560.clips	160288	15555,15557,15558
Animation/Acts/Basic/MotionArea_15560_15568.clips	349584	15560,15561,15562,15563
Animation/Acts/Basic/MotionArea_15568_15580.clips	206600	15568,15569,15573,15574,15575
Animation/Acts/Basic/MotionArea_16300_16500.clips	1316496	16300,16301,16302,16303,16304,16305,16306,16307,16308,16309,16310,16311,16312,16313,16314,16315,16316,16317,16318,16319,16320,16321,16322,16323,16324,16325,16326,16327,16328,16329,16330,16331,16332,16333,16334,16335,16336,16338,16341,16345,16347,16350,16359,16361
Animation/Acts/Basic/MotionArea_16500_16700.clips	630672	16500,16501,16502,16503,16504,16505,16506,16507,16508,16509,16510,16511,16512,16513,16514,16515,16516,16517,16518,16519,16520,16521,16522,16523,16524,16525,16526,16527,16528,16529,16530,16531,16532,16533,16534,16535,16536,16537,16538,16539,16540,16544,16547,16550,16560
Animation/Acts/Basic/MotionArea_16700_16900.clips	403752	16700,16701,16702,16703,16704,16705,16706,16707,16708,16709,16710,16711,16712,16713,16714,16715,16716,16717,16718,16719,16720,16721,16722,16723,16725,16744,16745,16757
Animation/Acts/Basic/MotionArea_16900_17000.clips	540784	16900,16901,16902,16903,16904,16905,16906,16907,16908,16909,16910,16911,16912,16913,16914,16915,16916,16917,16918,16919,16920,16921,16922,16923,16924,16925,16926,16927,16928,16929,16930,16931,16932,16933,16934,16935,16940,16944
Animation/Acts/Basic/MotionArea_17000_17300.clips	453168	17001,17002,17003,17004,17005,17006,17007,17008,17009,17010,17011,17012,17013,17014,17015,17016,17017,17018,17019,17020,17021,17022,17023,17024,17025,17026,17027,17028,17029,17030,17031,17032,17033,17034,17035,17036,17037,17038,17039,17040,17041,17044,17050,17051,17070
Animation/Acts/Basic/MotionArea_17300_17600.clips	332216	17302,17303,17304,17305,17306,17307,17308,17309,17310,17311,17312,17313,17314,17315,17316,17317,17318,17319,17320,17321,17322,17323,17324,17325,17326,17327,17328,17329,17330,17331,17332,17333,17334
Animation/Acts/Basic/MotionArea_17600_18000.clips	28136	17600
Animation/Acts/Basic/MotionArea_18200_18250.clips	571848	18200,18201,18202
Animation/Acts/Basic/MotionArea_20930_21000.clips	237056	20930,20931,20932
Animation/Acts/Basic/MotionArea_23100_23101.clips	212656	23100
Animation/Acts/Basic/MotionArea_23101_23103.clips	139744	23101,23102
Animation/Acts/Basic/MotionArea_23103_23110.clips	160136	23103,23104
Animation/Acts/Basic/MotionArea_23111_23113.clips	93216	23112
Animation/Acts/Basic/MotionArea_23113_23120.clips	38664	23113
Animation/Acts/Basic/MotionArea_23303_23311.clips	64184	23310
Animation/Acts/Basic/MotionArea_23315_24000.clips	26824	23315
Animation/Acts/Basic/MotionArea_27000_27500.clips	239216	27050,27054,27055,27056,27060
Animation/Acts/Basic/MotionArea_33301_33303.clips	107664	33301
Animation/Acts/Basic/MotionArea_35002_36034.clips	18928	36001
Animation/Acts/Basic/MotionArea_36042_36800.clips	227408	36200,36201,36202,36203,36211,36212,36213,36250,36351
Animation/Acts/Basic/MotionArea_37600_37700.clips	155536	37600,37601,37602,37603,37606,37607
Animation/Acts/Basic/MotionArea_37800_38000.clips	53360	37800,37801
Animation/Acts/Basic/MotionArea_40124_40129.clips	193608	40125,40127,40128
Animation/Acts/Basic/MotionArea_40200_40300.clips	242240	40200,40201,40202,40204,40205,40206,40209,40210
Animation/Acts/Basic/MotionArea_40550_40600.clips	143096	40551
Animation/Acts/Basic/MotionArea_40700_40720.clips	5568	40700
Animation/Acts/Basic/MotionArea_41000_41050.clips	742352	41000,41001,41002,41004,41005,41006,41007,41008,41009,41010,41011,41016,41024,41034,41049
Animation/Acts/Basic/MotionArea_41050_41100.clips	292720	41050,41051,41052,41053,41054
Animation/Acts/Basic/MotionArea_41100_41150.clips	210264	41100,41103,41110
Animation/Acts/Basic/MotionArea_41150_41200.clips	32	41150
Animation/Acts/Basic/MotionArea_41200_41250.clips	128456	41200,41202
Animation/Acts/Basic/MotionArea_42150_42200.clips	729728	42150,42151,42152,42154,42155,42156,42157,42158,42159,42160,42170
Animation/Acts/Basic/MotionArea_42350_42400.clips	21336	42351,42353
Animation/Acts/Basic/MotionArea_42400_42450.clips	719584	42400,42401,42402,42403,42404,42405,42406,42407
Animation/Acts/Basic/MotionArea_42450_42550.clips	75312	42450
Animation/Acts/Basic/MotionArea_43000_43050.clips	55984	43000,43001,43002,43003
Animation/Acts/Basic/MotionArea_43050_43051.clips	7072	43050
Animation/Acts/Basic/MotionArea_43100_43150.clips	28480	43100,43101,43102,43103
Animation/Acts/Basic/MotionArea_43500_44300.clips	16680	43500,43501
Animation/Acts/Basic/MotionArea_44300_45000.clips	142152	44302,44303,44306,44307,44310
Animation/Acts/Basic/MotionArea_45340_45350.clips	857472	45340,45341,45342,45343,45344,45346,45347,45348,45349
Animation/Acts/Basic/MotionArea_45400_45450.clips	33704	45407
Animation/Acts/Basic/MotionArea_45540_45550.clips	405400	45542,45543,45544,45545,45549
Animation/Acts/Basic/MotionArea_45550_45590.clips	1036416	45550,45552,45558,45560,45563,45566,45567,45568,45569,45571,45572,45573
Animation/Acts/Basic/MotionArea_45590_45600.clips	100712	45591,45592,45593
Animation/Acts/Basic/MotionArea_45600_45650.clips	1402104	45600,45601,45602,45604,45607,45608,45609,45610,45611,45612,45613,45615,45616,45617,45619,45620,45621
Animation/Acts/Basic/MotionArea_50369_50375.clips	296840	50369,50370,50371,50372,50373,50374
Animation/Acts/Basic/MotionArea_51400_51450.clips	33368	51400,51401
Animation/Acts/Basic/MotionArea_51450_51500.clips	280328	51450,51451
Animation/Acts/Basic/MotionArea_52000_52050.clips	282248	52001,52002,52003,52004,52005,52006,52008,52009,52010,52011,52012,52014
Animation/Acts/Basic/MotionArea_52200_52250.clips	60640	52200
Animation/Acts/Basic/MotionArea_52500_52600.clips	163504	52500,52501,52502
Animation/Acts/Basic/MotionArea_52650_52700.clips	403592	52650,52651,52652,52653,52656,52660,52663,52665,52666,52667
Animation/Acts/Basic/MotionArea_52700_52750.clips	323640	52700,52701,52702,52703,52704,52705,52706,52707,52708,52709,52710
Animation/Acts/Basic/MotionArea_52750_53000.clips	284440	52750,52752,52754,52765
Animation/Acts/Basic/MotionArea_53050_53100.clips	342200	53050,53051,53052,53053,53055,53056,53057
Animation/Acts/Basic/MotionArea_53100_53150.clips	195384	53100,53101,53110
Animation/Acts/Basic/MotionArea_53150_53500.clips	89240	53150,53151
Animation/Acts/Basic/MotionArea_54500_54600.clips	38976	54511
Animation/Acts/Basic/MotionArea_55999_56000.clips	145328	55999
Animation/Acts/Basic/MotionArea_56300_56350.clips	281720	56301,56302,56303,56305
Animation/Acts/Basic/MotionArea_56350_56400.clips	140968	56357,56358
Animation/Acts/Basic/MotionArea_58650_58700.clips	255520	58657
Animation/Acts/Basic/MotionArea_58750_58800.clips	59792	58769
Animation/Acts/Basic/MotionArea_60000_60050.clips	155944	60002,60006,60015,60016,60017,60018,60019
Animation/Acts/Basic/MotionArea_60050_60100.clips	785376	60051,60068,60069,60070,60073,60074,60075,60077,60078
Animation/Acts/Basic/MotionArea_60100_60150.clips	998264	60101,60106,60110,60111,60113,60114,60115,60117,60118,60119,60121,60122,60123,60124,60126
Animation/Acts/Basic/MotionArea_60150_60170.clips	404216	60150,60151,60152,60153,60154
Animation/Acts/Basic/MotionArea_60170_60190.clips	92088	60170,60171
Animation/Acts/Basic/MotionArea_60190_60300.clips	100928	60190,60191,60192
Animation/Acts/Basic/MotionArea_60350_60360.clips	31704	60355
TSV
cat > "$WORK/verify-motion-ids.js" <<'JS'
'use strict';
// verify-motion-ids-true588.js — every one of the 588 target motions must have
// >=1 clip record (header motion ID u32 @ record offset 0x08) in its source file.
// Usage: node verify-motion-ids-true588.js <out-root> <targets.tsv>
//   targets.tsv rows: relpath<TAB>catalog_expanded_bytes<TAB>motion_id,motion_id,...
const fs = require('node:fs');
const path = require('node:path');
const layout = require('/data/2k/tools/animation-toolchain-src/animation-toolchain/animation/tools/clips-layout');
const [root, tsvPath] = process.argv.slice(2);
if (!root || !tsvPath) { console.error('usage: node verify-motion-ids-true588.js <out-root> <targets.tsv>'); process.exit(2); }
let filesOk = 0, motionsOk = 0, motionsTotal = 0; const failures = [];
for (const line of fs.readFileSync(tsvPath, 'utf8').trim().split('\n')) {
  const [rel, bytes, ids] = line.split('\t');
  const targets = ids.split(',').map(Number); motionsTotal += targets.length;
  const full = path.join(root, rel);
  if (!fs.existsSync(full)) { failures.push(`MISSING ${rel}`); continue; }
  const size = fs.statSync(full).size;
  if (size !== Number(bytes)) { failures.push(`SIZE ${rel}: got ${size} want catalog ${bytes}`); continue; }
  const report = layout.parseFile(full, { includeRaw: false });
  const raw = fs.readFileSync(full);
  const present = new Set();
  for (const r of report.records) present.add(raw.readUInt32LE(r.offset + 0x08));
  const missing = targets.filter(id => !present.has(id));
  if (missing.length) failures.push(`MOTIONS ${rel}: missing ${missing.join(',')} (${report.count} records)`);
  else { filesOk++; motionsOk += targets.length; console.log(`OK ${rel} bytes=${size} records=${report.count} motions=${targets.length}/${targets.length}`); }
}
console.log(`VERIFY-TRUE588 files_ok=${filesOk}/96 motions_ok=${motionsOk}/${motionsTotal}`);
if (failures.length || filesOk !== 96 || motionsOk !== 588) {
  for (const f of failures) console.log(`FAIL ${f}`);
  console.log('VERIFY-TRUE588: FAILED'); process.exit(1);
}
console.log('VERIFY-TRUE588: ALL 588 MOTIONS FOUND IN 96 FILES');
JS
python3 -c "import json; rows=[l.split('\t')[0] for l in open('$WORK/targets.tsv').read().strip().split('\n')]; assert len(rows)==96, len(rows); json.dump({'files':rows}, open('$WORK/selection.json','w'))"
echo "selection_files=96 targets_tsv_bytes=$(stat -c %s "$WORK/targets.tsv")"

CAK_PATH=/data/2k/extracted/2k26/bakedfile01.cak
OUT_LINUX=/data/2k/extracted/2k26-subsets/bakedfile01-true588
REQ_DIR=/data/2k/extracted/2k26-subsets/bakedfile01-req-true588
TOOLS=/data/2k/tools

# --- rerun shortcut: 96 files already extracted + verified -> skip unarc ---
if node "$WORK/verify-motion-ids.js" "$OUT_LINUX" "$WORK/targets.tsv" > "$WORK/preverify.log" 2>&1; then
  tail -2 "$WORK/preverify.log"; echo "SKIP extraction: existing 96 files verify (sizes + 588 motions)"
  rm -f "$CAK_PATH"; echo "cak_removed_if_present=yes"
  exit 0
fi
echo "existing output does not fully verify; extracting from bakedfile01.cak"
tail -3 "$WORK/preverify.log" || true

# --- gates ---
FREE=$(df --output=avail -B1 / | tail -1 | tr -d ' ')
echo "free_bytes=$FREE gate_bytes=8000000000"
[ "$FREE" -ge 8000000000 ] || { echo "::error::disk guard: $FREE free < 8GB required before unarc"; exit 1; }
for f in "$TOOLS/cak-extract-plan.js" "$TOOLS/cak-verify.js" \
         "$TOOLS/cak-helper-bin/AuroraCakHelper.exe" "$TOOLS/wine-tools/oo2core_9_win64.dll" \
         "$TOOLS/clip-catalog.js" \
         "$TOOLS/animation-toolchain-src/animation-toolchain/animation/tools/clips-layout.js" \
         "$HOME/.wine/drive_c/unarc_cmd.exe" "$HOME/.wine/drive_c/arc.ini" \
         "/data/2k/downloads/2k26fg/WWE 2K26 [FitGirl HV Repack]/fg-01.bin"; do
  [ -f "$f" ] || { echo "::error::missing required file: $f"; exit 1; }
done
command -v node >/dev/null && command -v wine >/dev/null
if pgrep -f "unarc_cmd.exe" >/dev/null; then echo "::error::another unarc job is running"; exit 1; fi
echo "gates OK"

# --- Wine Temp -> /dev/shm (srep spill mitigation, bf03 proven) ---
WINE_TEMP="$HOME/.wine/drive_c/users/ubuntu/Temp"; SHM_TEMP=/dev/shm/wine-temp-true588
mkdir -p "$SHM_TEMP"
restore_temp() {
  if [ -L "$WINE_TEMP" ]; then rm -f "$WINE_TEMP"
    if [ -d "${WINE_TEMP}.real-true588" ]; then mv "${WINE_TEMP}.real-true588" "$WINE_TEMP"; else mkdir -p "$WINE_TEMP"; fi
    echo "Wine Temp restored"; fi
  rm -rf "$SHM_TEMP"
}
trap restore_temp EXIT
if [ -d "$WINE_TEMP" ] && [ ! -L "$WINE_TEMP" ]; then
  mv "$WINE_TEMP" "${WINE_TEMP}.real-true588"; ln -s "$SHM_TEMP" "$WINE_TEMP"; echo "Temp -> $SHM_TEMP"
else echo "Temp already a link or missing; leaving as-is"; fi

# --- unarc bakedfile01.cak from fg-01.bin (size discovered+logged, FDIR checked;
#     ~4.32GB per bf03 script notes, exact bytes NOT hard-failed) ---
mkdir -p /data/2k/extracted/2k26 "$OUT_LINUX"
if [ "${FORCE_UNARC:-false}" = "true" ]; then rm -f "$CAK_PATH"; echo "force_unarc: removed existing CAK"; fi
if [ -f "$CAK_PATH" ]; then
  echo "CAK already present bytes=$(stat -c %s "$CAK_PATH") magic=$(head -c 4 "$CAK_PATH") — reusing (force_unarc=true to redo)"
  [ "$(head -c 4 "$CAK_PATH")" = "FDIR" ] || { echo "::error::existing CAK header is not FDIR"; exit 1; }
else
  export WINEDEBUG=-all WINEPREFIX=/home/ubuntu/.wine
  cd /home/ubuntu/.wine/drive_c
  set +e
  timeout 7200 wine unarc_cmd.exe x 'Z:\data\2k\downloads\2k26fg\WWE 2K26 [FitGirl HV Repack]\fg-01.bin' \
    -o+ '-dpZ:\data\2k\extracted\2k26' bakedfile01.cak > /data/2k/extracted/unarc-x01-true588.log 2>&1
  UNARC_EXIT=$?; set -e
  echo "unarc exit=$UNARC_EXIT log=/data/2k/extracted/unarc-x01-true588.log"
  [ -f "$CAK_PATH" ] || { echo "::error::CAK missing after unarc (exit $UNARC_EXIT)"; tail -20 /data/2k/extracted/unarc-x01-true588.log; exit 1; }
  CAK_BYTES=$(stat -c %s "$CAK_PATH"); MAGIC=$(head -c 4 "$CAK_PATH")
  echo "cak_bytes_discovered=$CAK_BYTES cak_magic=$MAGIC"
  [ "$MAGIC" = "FDIR" ] || { echo "::error::CAK header is not FDIR — corrupt extract, kept for inspection"; exit 1; }
  [ "$CAK_BYTES" -ge 1000000000 ] || { echo "::error::CAK suspiciously small ($CAK_BYTES B, expected ~4.32GB) — partial extract kept"; exit 1; }
  if [ "$UNARC_EXIT" != "0" ]; then echo "WARNING unarc exit=$UNARC_EXIT but CAK present+FDIR (wine exit-hang precedent) — planner/verify decide"; fi
fi
df -h / | tail -1

# --- plan + extract ONLY the 96 selected .clips ---
rm -rf "$REQ_DIR"
node "$TOOLS/cak-extract-plan.js" "$CAK_PATH" "$OUT_LINUX" "$WORK/selection.json" "$REQ_DIR" 67108864
[ -f "$REQ_DIR/run-batches.sh" ] || { echo "::error::planner produced no run-batches.sh"; exit 1; }
python3 -c "import json,sys; m=json.load(open('$REQ_DIR/manifest.json')); print('plan_totalFiles=',m.get('totalFiles')); sys.exit(0 if m.get('totalFiles')==96 else 'planner manifest totalFiles != 96')"
bash "$REQ_DIR/run-batches.sh"
[ -f "$REQ_DIR/DONE" ] || { echo "::error::batches finished without DONE marker"; exit 1; }

# --- verify: cak-verify sizes, catalog expanded bytes, 588 motion IDs ---
VERIFY_OUT=$(node "$TOOLS/cak-verify.js" "$REQ_DIR"); echo "$VERIFY_OUT"
echo "$VERIFY_OUT" | grep -q "ok: 96 | missing: 0 | wrong-size: 0 | helper-reported-fail: 0" \
  || { echo "::error::cak-verify FAILED — CAK kept for re-pull"; exit 1; }
node "$WORK/verify-motion-ids.js" "$OUT_LINUX" "$WORK/targets.tsv"
python3 - <<'PY'
import os
rows=[l.split('\t') for l in open('/dev/shm/bf01-true588/targets.tsv').read().strip().split('\n')]
total=sum(os.path.getsize('/data/2k/extracted/2k26-subsets/bakedfile01-true588/'+r[0]) for r in rows)
print(f"extracted_files={len(rows)} extracted_bytes={total} expected_bytes=25721792")
assert len(rows)==96 and total==25721792
PY

# --- delete the CAK (never staged beyond extraction) ---
rm -f "$CAK_PATH"; echo "deleted $CAK_PATH"
df -h / /dev/shm
echo "EXTRACT DONE: 96 .clips / 25,721,792 B in $OUT_LINUX"
