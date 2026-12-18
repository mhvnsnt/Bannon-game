# FitGirl unpack — WWE 2K26 [FitGirl HV Repack] — progress record

Lane: bannon-fitgirl-unpack, started 2026-11-21 ~09:04 EST (Mars's order ~09:02:
unpack EVERYTHING, get it all in the repo and wired up).
Workdir: ~/workspace/bannon-fitgirl-unpack/
VM: bannon-oracle-vm (132.145.194.139), SSH ONLY via the HTTP CONNECT tunnel.

## The repack (verified)

Location: /data/2k/downloads/2k26fg/WWE 2K26 [FitGirl HV Repack]/
Torrent: wwe2k26-fitgirl.torrent (9 files, 115,700,578,492 B total).
Release: "WWE 2K26 v1.06 + 6 DLCs [Monkey Repack]", HYPERVISOR, FitGirl #6636.
Original size 129.2 GB (FitGirl page), repack 107.8 GB.

| File | Size (B) | Status |
|---|---|---|
| fg-01.bin | 61,895,801,021 | on VM, FreeArc (ArC header confirmed) |
| fg-02.bin | 27,859,156,815 | on VM, FreeArc |
| fg-03.bin | 25,617,425,603 | on VM, FreeArc |
| fg-04.bin | 321,982,431 | MISSING from VM dir |
| setup.exe | 6,108,730 | on VM (Inno Setup, PE32) |
| MD5/fitgirl-bins.md5 | 244 | on VM (md5s for all 4 bins) |

## Unpacker route — SOLVED (pre-made, from a Nov 19 lane)

No unarc on VM PATH, but a complete Wine+FreeArc toolchain already exists:
- /data/2k/tools/wine-tools/ + /home/ubuntu/.wine/drive_c/: unarc.dll,
  unarc_cmd.exe (C wrapper, source /data/2k/tools/unarc_cmd.c, drives
  FreeArcExtract), xtool.exe, oo2core_9_win64.dll (Oodle), cls-srep/magic2/
  lollypop, razor, bzip3, ISDone.dll, arc.ini (edited Nov 20 02:01: srep
  section added pointing at srep64.exe, bzip3 `-j fgrplc` flag removed),
  records.inf.
- /data/2k/tools/fg-setup/tmp/ — pristine copy of the setup.exe support files.
- Wine 9.0. Proven template (kinshasa + animit lanes, exit 0):
  cd /home/ubuntu/.wine/drive_c; WINEDEBUG=-all WINEPREFIX=/home/ubuntu/.wine
  wine unarc_cmd.exe x "Z:\data\2k\downloads\2k26fg\WWE 2K26 [FitGirl HV Repack]\fg-01.bin" -o+ "-dpZ:\data\2k\extracted\2k26" <file>
  Output ALWAYS to a file (wineserver holds SSH pipes open forever).
  One unarc job at a time (RAM contention lesson, fg-01 2026-11-19).
  Wine Temp -> /dev/shm for extraction (srep spill mitigation); restored by trap.
- FreeArc "l" lists TOTALS ONLY (no per-file names) — proven from the
  FreeArc source (unarcdll.cpp): "l" emits total_files/origsize/compsize
  only. Per-file names come from "filename" events during x/t.
  Sizes in callbacks are (MiB, bytes-truncated-to-int32).

## Bin contents (measured with `unarc l`)

| Bin | Files | Unpacked | Packed | Notes |
|---|---|---|---|---|
| fg-01 | 11 | 79,351,148,553 B (~79.35 GB) | 61,895,800,639 B | files 1-7 decompress as ONE unit (proven by the bf02 "x" 2026-11-21 ~18:13 — see "WHOLE-BLOCK 'x' FINDING" below); files 8-11 block membership unknown (never reached) |
| fg-02 | 3 | 31,179,600,985 B (~31.18 GB) | ~27,858,640,896 B | single solid block; "t" COMPLETE exit 0 (all 3 CLEAN) |
| fg-03 | 90 files + 1 dir | 27,357,571,004 B (~27.36 GB) | 25,617,425,603 B | "t" COMPLETE exit 0 2026-11-21 17:51 UTC — all sound\*.pck, 0 errors |
| fg-04 | 166 files | 784,665,539 B (~0.78 GB) | 321,982,431 B | "t" COMPLETE exit 0 2026-11-21 17:52 UTC — exe + DenuvOwO + coldclient + DLLs (see "fg-04 contents" below) |
| TOTAL (4 bins) | 270+ | 138,672,986,081 B (~138.67 GB) | ~115.70 GB | vs 129.2 GiB = 138.73 GB original — reconciles within ~60 MB (setup-embedded files + rounding) |

fg-01 file order (from "t" runs + elimination): bakedfile00.cak (249 B),
bakedfile01.cak (4,316,569,388 B), bakedfile02.cak (5,298,173 B),
bakedfile03.cak (2,044,979,990 B), bakedfile100.cak (22,262,508,919 B),
bakedfile50.cak (6,408 B), bakedfile51.cak (12,886,159,034 B),
bakedfile52/60/61/80 (CONFIRMED by elimination — all 14 v1.06 CAKs
accounted for: fg-01 = 00/01/02/03/50/51/52/60/61/80/100, fg-02 =
56/57/90; individual sizes UNKNOWN, ~37.84 GB total; integrity UNKNOWN
— the "t" runs aborted at bf51 before reaching them, and the bf02 "x"
proved they are UNREACHABLE via "x" while bf51's block is corrupt —
see "WHOLE-BLOCK 'x' FINDING").

## fg-01 integrity: 6/11 verified clean, bf51 ERRORS, 4 unknown

- "t" run #1 (launched ~14:33 UTC, PIDs 677137/677138) ABORTED at
  14:47:31 UTC with: `"error", -11, 0, "ERROR: archive data corrupted
  (decompression fails)"` — right after bf51's filename event.
- CALLBACK TIMING PROVEN from the FreeArc source
  (/data/2k/extracted/fasrc/FreeArc-master/Unarc/unarcdll.cpp:94-98):
  ProgressFile fires "filename" at file START. So bf00, bf01, bf02,
  bf03, bf100, bf50 all decompressed CLEAN (each successor's event
  fired = the previous file finished without error). The error is in
  bf51's data or its solid-block tail.
- "t" run #2 (bf51 single-file, launched ~15:01 UTC, PIDs 690789/690790,
  log /data/2k/extracted/fg01-t-bf51.log) is RE-TESTING EVERYTHING —
  the filename filter appears IGNORED by the "t" command (log shows
  bf00..bf100 events at the same pace as run #1). It will confirm
  reproducibility when it reaches bf51 (~15:15 UTC). The "x" command
  DOES honor a filename filter (proven by kinshasa/animit).
- ANIMIT PRECEDENT (caution): the same error fired on the bf03
  extraction, yet bf03 came out complete + FDIR-valid + all clips
  verified. The error CAN be spurious/trailing-data. bf51's true
  verdict needs an extraction (BLOCKED on disk: 12.89 GB needed,
  8.8 G free) or a clean single-file "t".
- TOOLCHAIN VERDICT: NOT a missing-binary problem. 26 arc.ini entries
  reference binaries absent from the wine C: drive (oo2rec*.exe, ztool,
  precomp, reflate, lzma2.dll, cls-lolzx, rtool, ...) — but none of
  them exist anywhere under /data/2k/tools, and the three toolchain
  copies (fg-setup/tmp, wine-tools, wine C:) are the SAME set the
  FitGirl installer itself ships. arc.ini is FitGirl's generic
  template; the repack's chains use only the shipped set (xtool +
  oo2core_9_win64.dll for Oodle, srep, bzip3, lollypop, magic2, rz).
- ENUMERATION DEAD ENDS (all tried 2026-11-21): no stock unarc.exe
  exists (only unarc.dll + unarc_cmd.exe wrapper); "v" (verbose list)
  exits 0 with NO output; setup.exe `strings` shows no bakedfile/fg-0
  names (Inno script is compressed). The ONLY enumeration route is
  x/t filename events (decompression). Remaining 4 fg-01 files:
  4 of {52,56,57,60,61,80,90} — identify by single-file "t"/"x"
  probes (fast negative for non-members, full decompress for members).
- LAUNCH LESSON: a nohup'd wine launch HANGS the SSH call (wineserver
  holds the session pipes) — the launch survives but the SSH call
  times out at the tool level. Use tmux for future launches:
  `tmux new-session -d -s <name> '<cmd> ... > log 2>&1'`.

## fg-02 "t" run — LAUNCHED 15:27 UTC (tmux fg02-test)

log /data/2k/extracted/fg02-test.log. fg-02 is ONE solid block (3 files,
~31.18 GB) — the "t" run tests it whole. File 1 = bf56 (12,882,660,157
B) COMPLETED CLEAN at ~16:19 UTC (52 min, 4.1 MB/s — slower than
estimated; VM loaded by raw-push driver + sweep lanes). File 2 = bf57
(12,851,758,188 B) COMPLETED CLEAN at ~17:15 UTC. File 3 = bf90
(5,445,182,640 B) CONFIRMED — COMPLETED CLEAN at ~17:26 UTC (fg-02 "t"
TEST-EXIT:0 — ALL THREE fg-02 files verified clean: bf56, bf57, bf90).
NOTE: FitGirl bf90 is 66,380 B LARGER than the GameDrive bf90
(5,445,116,260 B) — slightly different build; the FitGirl catalog will
differ slightly. fg-01's 4 unknown files are now CONFIRMED by
elimination = {52, 60, 61, 80} (all 14 v1.06 CAKs accounted for:
fg-01 = 00/01/02/03/50/51/52/60/61/80/100, fg-02 = 56/57/90). CAVEAT:
fg-01's 4 have UNKNOWN individual sizes (~37.84 GB total) and UNKNOWN
integrity (the "t" run aborted at bf51 before reaching them) — resolved
by individual extractions (post-expansion, or as disk windows allow).
The sequencer moved on to fg-03 "t" at 17:26:36 UTC.

## Probe post-mortem (probe-fg01.sh, ran 15:20-15:24 UTC) — MOSTLY INVALID

- bf52/bf56/bf57: INVALID — wine never started (no output at all, not
  even the "total" line; likely wineserver transition right after the
  "t" run died). Must re-probe.
- bf60/bf61/bf80: FALSE POSITIVES — the probe matched the FIRST filename
  event, which was bf00's (extraction starts at the archive/block
  start), not the target's. Must re-probe with target-specific matching.
- bf90: NOT in fg-01 (valid fast-exit negative: wine started, read the
  directory, found no match, exited with only the "total" line).
- The "x" filter DOES work (kinshasa/animit extracted single CAKs), but
  the filename-event sequence for a filtered "x" is unproven — the bf02
  extraction's log will show whether "x" walks (bf00/bf01 events first)
  or jumps (only the target's event). Enumeration via elimination
  (fg-02 "t") is now the primary route; probes are the fallback.

## Disk volatility (2026-11-21 ~15:20-15:30 UTC)

Free space swung 8.8G -> 18G -> 13G within ~10 min (other lanes active:
sweep lane landing/clearing, Drive transfer running). Gates MUST check
free space immediately before each extraction (stream-cak.sh does).
bf51 (needs 14.89G) fit at 18G, does NOT fit at 13G — re-check at run
time; the Oracle disk expansion (authorized ~10:13) is the durable fix.

## CORRECTION: GameDrive CAKs are SPARSE/INCOMPLETE, not "wrong version"

Verified 2026-11-21 ~15:41 UTC (ext4, no compression — sparseness is
real): bf01 4.1G apparent / 521M on disk; bf03 169M; bf52 281M; bf90
574M; total ~1.6G on disk of 13.6G apparent (~12% downloaded). The
"wrong version" conclusion (bf01 key unrecovered, bf03 unrecognized
catalog) was WRONG — the files are incomplete torrent downloads (holes
read as zeros). Deleting them frees only ~1.6G, NOT 13.6G. The FitGirl
bins are the ONLY complete source of these CAKs. (The GameDrive torrent
is still being worked on — sound/ mtime 15:16 UTC; "finish all
downloads" is the parent's sweep order.)

## DISK CRITICAL again (2026-11-21 ~15:41 UTC): 2.2G free, 99% used

Swings today: 20G -> 8.8G -> 18G -> 13G -> 8.9G -> 5.9G -> 9.8G -> 2.2G
-> 3.5G. Writers: sweep lanes' git packs (4 packs modified in 15 min) +
qBittorrent (2K25 ISO sparse download growing) + PPP runner. ALL
extractions are BLOCKED until disk recovers (bf02 needs ~2G floor,
bf01 6.32G, bf51 14.89G, bf100 24.26G). The "t" runs write NOTHING and
continue safely. Durable fix: the authorized Oracle disk expansion
(main chat owns the console + 2FA).

## Catalog tool — FIXED

cak-list.js only PRINTS (no file output). The catalogs are
JSON.stringify(arc.files) from cak20/cak-reader.js openArchive (proven
by cak-extract-plan.js's usage). New dumper:
~/workspace/bannon-fitgirl-unpack/dump-cak-catalog.js (tries cak20,
falls back to cak). stream-cak.sh phase 3 now uses it. Validate on
bf02: expect 197 entries matching the existing bf02 catalog's format.

Fits now (one at a time, delete between): bf02 (5.3 MB), bf50 (6.4 KB),
bf01 (4.32 GB), bf03 (2.04 GB). BLOCKED until relief: bf51 (12.89 GB),
bf100 (22.26 GB), fg-02's 3 files (~31 GB total, sizes TBD).
Relief paths: (a) VM sweep lane landing+clearing (in progress);
(b) GameDrive CAKs (13.6 GB) — superseded by the bins but NOT in any
repo; deletion needs Mars's word. bf02 + bf50 are small enough to KEEP
staged permanently once extracted.
(c) ORACLE DISK EXPANSION AUTHORIZED (Mars 2026-11-21 ~10:13, trial
credits — overrides the free-only rule; main chat owns the OCI console
+ 2FA). THIS LANE'S SIZING NEED: >=25 GB free unblocks every single-CAK
extract (largest CAK bf100 22.26 GB + 2 GB floor); >=30 GB is
comfortable for the whole streaming program (one CAK at a time, delete
between). Current 8.8 G free. Report the need to the parent; the
expansion itself is the main chat's job (console + growpart/resize2fs).
(d) The 5TB Google One Drive is now the
project's big-file store (Mars ~10:12) — a 118.8 GB 2K transfer is
running to it; extracted CAKs could stage there via the sweep/Drive
lanes once the transfer path is proven.

## fg-04.bin verdict — RECOVERED + VERIFIED (2026-11-21 ~15:53 UTC)

fg-04.bin is NOW ON DISK (321,982,431 B, mtime Nov 21 15:16 UTC) —
the downloads-finish lane completed it ~10:16 EST. md5 VERIFIED:
b646dce5a32db0ef23530eab20a994f7 — EXACT match with fitgirl-bins.md5.
The repack is now 100% complete (all 4 bins + setup.exe + MD5).
Contents still TBD (enumerate via "l"/"t" once the unarc slot frees —
fg-04 is small, ~300-600 MB unpacked, minutes to test). It is REQUIRED
(no selective downloads in this repack — confirmed via the FitGirl
page) and holds non-CAK game data (all 14 CAKs live in fg-01/fg-02).

## DISK EMERGENCY + MISATTRIBUTION CORRECTION (2026-11-21 ~15:48 UTC)

- Disk hit 100% (3.3M free) at ~15:48 UTC, recovered to 11G by ~15:55
  (sweep lanes landing/clearing), then 7.2G. Expansion CONFIRMED
  +200GB (400GB total, ~$8.50/mo trial credits) — main chat owns the
  console step (Mars's 2FA).
- MEMORY.md (10:42 EST) blamed "the FitGirl unpack" for "burning
  ~300MB/min (extracted/ 2.8G and growing)". WRONG — proven by du:
  /data/2k/extracted/ is 2.8G of which 2.8G is 2k26-subsets/
  (PRE-EXISTING animit/kinshasa subsets, not this lane); this lane's
  footprint is kilobytes (logs + scripts); the staging dir 2k26/ is
  8K (bf00 stub only — NO probe partials); Wine Temp is 12K. The
  "t" runs write NOTHING. The disk was eaten by sweep git packs +
  qBittorrent downloads + PPP runner. Do NOT throttle this lane on
  disk grounds — it uses zero disk. (No extractions attempted while
  disk is critical; the "t" runs continue as they cost nothing.)

## fg-02 "t" — SLOW but WORKING (bzip3 bottleneck, ~7 MB/s)

Launched 15:27 UTC; at 15:55 still on bf56 (file 1 of 3). NOT stuck:
bzip3.exe is at 83% CPU (PID 708682), srep64.exe loaded (1.8G RSS),
unarc waits on anon_pipe_read (normal). fg-02's solid block uses a
srep+bzip3 chain that decompresses at ~7 MB/s under Wine (vs ~34 MB/s
for fg-01's "t"). At that rate fg-02's "t" needs ~60-75 min total.
IMPLICATION: the full streaming unpack is a MULTI-HOUR background job
(138 GB at 7-34 MB/s = 1.1-5.5 h of pure decompression, chain-dependent)
— report the range, not a single number.
OPTIMIZATION (TESTED 2026-11-21 ~16:01 UTC, 50 MB sample under Wine):
bzip3.exe decompresses at ~4.4 MB/s (-j 1) vs ~5.3 MB/s (-j 2) — only
~20% faster with 2 threads (streams are effectively single-block).
NOT worth an arc.ini change (20% gain vs risk to a proven config).
CONCLUSION: bzip3-under-Wine is ~5 MB/s, period — the slow chains run
at that rate. The full program's time estimate stands (1.1-5.5 h,
chain-dependent). A native-Linux bzip3 substitution into the Wine
pipeline is not feasible without a PE wrapper (out of scope).

## Parent follow-up (2026-11-21 ~11:32 EST) — ADOPTED

- fg-04 CONFIRMED complete by the parent (28 peers, verified, seeding).
  Already md5-verified by this lane too. Contents enumerated by the
  sequencer's fg-04 "t" step.
- PAUSE RULE ADOPTED: no extraction starts if free < ~5G (stream-cak.sh
  gate is now max(CAK + 2G, 5G); re-scp'd to the VM). The "t" runs are
  NOT extractions — they write zero bytes (proven) — so fg-02/fg-03/
  fg-04 tests continue; only the extraction steps are gated. The
  "300MB/min burn" attribution is still WRONG (see the misattribution
  correction above) — but the pause rule is followed regardless, on
  its own merits: disk IS critical and volatile.
- bf01 HIGH IN QUEUE confirmed: sequencer order is bf02 -> bf50 -> bf01
  (bf02/bf50 are minutes; bf01 follows immediately). The 13
  create-a-moveset layout files live in bf01 (GameDrive swarm dead x2,
  so this unpack is the only source). Missing CAKs still first per the
  brief (bf02 is the first extraction).
- Raw-push driver RUNNING again (batch-006 fixed, PIDs 733120+733163):
  stages ~2GB/batch, stops cleanly at its 3G floor. A known, bounded
  disk user — part of the disk volatility, not a runaway.

## Autonomous sequencer — LAUNCHED 16:04 UTC (tmux fitgirl-seq)

fitgirl-sequence.sh (workdir + /data/2k/extracted/) waits for the fg-02
"t" to finish, then runs: fg-03 "t" -> fg-04 "t" -> bf02 extract+ catalog
(keep) -> bf50 extract+catalog (keep) -> bf01 extract+catalog (delete).
Log: /data/2k/extracted/fitgirl-sequence.log. The sequencer is
session-independent (tmux on the VM) — it survives a daemon restart of
this lane. DAEMON RESTART ~10:57 EST killed 5 lanes (2 arcade + 3
Bannon); this lane SURVIVED. bf51/bf100/fg-02 CAKs are NOT in the
sequence (need the disk expansion).

## SEQUENCER RESULTS — fg-03/fg-04 "t" COMPLETE, bf02 EXTRACTED (2026-11-21 ~17:51-18:13 UTC)

- fg-03 "t" COMPLETE exit 0 (17:51:27 UTC, 25 min): 90 files, 0 errors,
  27,357,571,004 B unpacked. All sound\*.pck (crowdchants, crowds,
  game_mode, lines, lines_ps, lines_pses, music, orion, ra, ssvo,
  story, streaming_install). Largest: sound\ra_1.pck (1,614,651,379 B).
  90-vs-91 RESOLVED: "l" counts 91 = 90 files + the `sound\` directory
  entry ("t" emits no event for dirs). The "total" callback line is
  the PACKED size (packed MiB + packed bytes mod 2^32), not unpacked.
  Full list: ~/workspace/bannon-fitgirl-unpack/logs/fg03-test.log.
- fg-04 "t" COMPLETE exit 0 (17:52:39 UTC, ~1 min): 166 files, 0
  errors, 784,665,539 B unpacked. Contents = the LAUNCHER LAYER (no
  game-data CAKs): WWE2K26_x64.exe (708,933,592 B — the game binary),
  DenuvOwO bypass (AMD/INTEL .bin, .dll, .nfo, DenuvOwO_SRC_V4.rar
  10,997,938 B = the bypass SOURCE), coldclient emulator
  (steamclient.dll/.dll, GameOverlayRenderer64.dll, steam_settings/
  configs + achievements.json + items.json + ~130 achievement .jpgs),
  D3D12 DLLs, crashpad handler, bink2w64.dll, oo2core_9_win64.dll
  (+ .owo), steam_api64.dll, driver_intel (hyperhv/hyperlog/hyperevade/
  kdserial/hyperkd.sys) + driver_amd (SimpleSvm.sys),
  steamclient_loader_x64.exe, watchdog.exe, 0.sfv, .ini/.txt configs.
  Full list: ~/workspace/bannon-fitgirl-unpack/logs/fg04-test.log.
- bf02 EXTRACTED + CATALOGUED + STAGED (KEEP) 18:13:44 UTC:
  bakedfile02.cak 5,298,173 B (EXACT size match), sha256
  677fc507072d43814fd8ee5138a5fc14bd8a82e5a06dee7cc135e49e78a5184d,
  staged at /data/2k/extracted/2k26/bakedfile02.cak, record in
  /data/2k/extracted/fitgirl-staged.log. Catalog: 197 entries, ALL
  .jsfb (format VALIDATED — matches the expected 197). 0 stock-charId
  hits (bf02 is pure data tables, no character models). Contents:
  Characters/CharacterMapping.jsfb + CostumesTable.jsfb,
  Roster/CharMoveSetDataTable.jsfb + MoveSetPatch.jsfb (MOVESET DATA —
  the wave-3b characters lane needs this), Sdb/StringDatabases.jsfb,
  UI/Screens/CAS/CAS_Screens.jsfb (THE SDB NAME-PASS UNBLOCKER — the
  2,071 unverified part keys need this file), CAS/SuperstarDataTable.jsfb
  + CAS/jtables/* (creation-part tables), Arena/*, Belts/*, BattlePass/*.
  Catalog: /data/2k/extracted/2k26-subsets/bakedfile02-catalog.json.gz
  (11,892 B) + local copy in catalogs/. bf02 stream exit: 0.
- bf50 EXTRACTED + CATALOGUED + STAGED (KEEP) 18:34:10 UTC:
  bakedfile50.cak 6,408 B (EXACT size match), sha256
  01425567021d1a70f3e8dc31e2af18e731a48edb82b50ea95fc84067b92bc050,
  staged at /data/2k/extracted/2k26/bakedfile50.cak. Catalog: 89
  entries, ALL sound\*.pck references — bf50 IS the game's sound
  manifest. CROSS-CHECK (bf50 manifest vs fg-03 enumeration): PERFECT
  — all 89 manifest files are present in fg-03 (0 missing); the only
  fg-03 file not in the manifest is sound\streaming_install.pck (the
  install-time file, not part of the runtime sound set). The repack's
  sound set is COMPLETE by the game's own manifest. bf50 stream exit: 0.
- bf01 extraction RUNNING (started 18:34:10 UTC, ETA ~18:55 for the
  "x" + catalog; SEQUENCE DONE ~18:58-19:00). bf01 is 4.32 GB
  (DELETE after catalog — the sequencer deletes it).
- bf01 EXTRACTED + CATALOGUED + DELETED 18:58:29 UTC — SEQUENCE DONE:
  bakedfile01.cak 4,316,569,388 B (EXACT size match), sha256
  460f29afbad4c9c09f0c0f9b21f339b539aab0fae41f7a380cf030bb282d6a14.
  Catalog: 41,298 files (cak reader fallback — cak20 failed to
  validate; keyRecovered:false, but the catalog matches the
  GameDrive-era one within 8 bytes, so it is RELIABLE). 0 stock-charId
  hits. THE 13 CREATE-A-MOVESET LAYOUT FILES CONFIRMED PRESENT under
  UI/Projects/2K21_CREATE/create_moveset/ (CAM_ai_attributes,
  CAM_attributes, moveset_ai_select, moveset_combo_select,
  moveset_copy_from_superstar, moveset_help, moveset_mainmenu_combo,
  moveset_mainmenu, moveset_practice_match_options,
  moveset_preview_moves, moveset_superstar_nameplate_placement,
  moveset_swap_moves_replace, moveset_swap_moves_select) — every
  missing creator feature (swap move, practice play, combo screen, AI
  attributes, copy-from-superstar, move previews) has its layout file
  here. bf01's 1,237 .mcds are ARENA/PROPS/BELTS (not wrestlers) —
  the stock wrestler .mcds are in the Tier 4 CAKs. bf01 stream exit: 0.
- bf51 EXTRACTION LAUNCHED MANUALLY (tmux fitgirl-bf51, 19:01:13 UTC,
  log /data/2k/extracted/fitgirl-bf51.log): the decisive corruption
  test — stream-cak.sh fg-01 bakedfile51.cak 12886159034 delete.
  Gates OK (31.8G free ≥ 14.89G). ETA ~19:22-19:25 UTC. Watch the
  staged file's growth: if it stops well short of 12,886,159,034 B,
  bf51 is genuinely corrupt mid-file (the partial size = the
  corruption offset); if it reaches full size, the corruption is
  TRAILING (recovered, like bf03's).
- bf51 VERDICT — GENUINELY CORRUPT (19:21:25 UTC, decisive test DONE):
  the "x" wrote bf51's file to 1,932,562,631 B by 19:20:41 (~15% of
  12.89 GB) and then errored at 19:21:25 with the bf51 corruption
  (exit 255). FreeArc DELETED the partial file on error (the script
  logged FATAL: CAK missing after unarc). Corruption offset ≈ 2.4-2.6
  GB into bf51's 12.89 GB data (~19-20% in — from the last observed
  size 1.93 GB + ~44 s of growth at ~12 MB/s). NOT trailing — bf51
  is NOT recoverable from fg-01 as-is. Files 8-11 (bf52/60/61/80)
  stay unreachable (downstream of the corruption in the same block).
  RECOVERY PATH DECIDER: fg-01.bin's md5 check (tmux fg01-md5,
  launched 19:25:27 UTC; expected 13fdd8b73f8d8debb150a443524073c5).
  If the md5 MISMATCHES, the bin is a bad download — the torrent
  repair (force recheck + re-download bad pieces; parent/downloads
  lane owns qBittorrent) fixes bf51 + files 8-11. If the md5
  MATCHES, the corruption is IN the repack as authored (a FitGirl
  defect) — the fix is the DODI 2K26 v1.06 repack (10-13 peers,
  staged paused) or the GameDrive set (1 seeder) for bf51 +
  bf52/60/61/80.
- fg-01.bin md5 VERIFIED (19:40:16 UTC): 13fdd8b73f8d8debb150a443524073c5
  — EXACT match with fitgirl-bins.md5. fg-01.bin is a PERFECT
  download. CONCLUSION: the bf51 corruption is IN THE REPACK AS
  AUTHORED (a FitGirl defect) — the torrent re-download will NOT help
  (re-downloading the same pieces gives the same bad data; the
  torrent's pieces hash-match). Recovery for bf51 + bf52/60/61/80
  must come from ANOTHER SOURCE: (a) the DODI 2K26 v1.06 repack
  (10-13 peers, staged paused in qB — BEST BET, a different repack
  of the same game version); (b) GameDrive CANNOT supply bf51/60/61/80
  (its set is bf00/01/03/52/90 only; bf52 is 12% sparse); (c) Steam
  (DepotDownloader) — CONFLICTS with Mars's "2K26 NOT from Steam"
  rule, needs his ruling. The DODI download needs the +200GB
  expansion (disk is 30G free; DODI is ~100+GB) — the expansion's
  console step is still pending (main chat owns it, Mars's 2FA).
  NOTE: the FitGirl installer itself would fail on bf51 too — the
  repack is whole + md5-verified, but bf51's data is corrupt as
  shipped.
- bf100 EXTRACTION LAUNCHED (tmux fitgirl-bf100, 19:47:57 UTC, log
  /data/2k/extracted/fitgirl-bf100.log): stream-cak.sh fg-01
  bakedfile100.cak 22262508919 delete. Gates OK (31.9G free ≥ 24.26G).
  ETA ~20:11-20:15 UTC (walk + 22.26 GB write + bf51 error + catalog
  + delete). FIRST ATTEMPT (19:40:36) correctly REFUSED by the
  one-unarc gate — the weapons/physics lane held the slot extracting
  bf03 (started ~19:25, finished ~19:47, bf03 written exact size +
  taken by that lane; its run also ended with the bf51 error, exit
  255). This lane waited its turn; the gate worked as designed.
- bf100 ABORTED (19:56:19 UTC — DISK, other lanes): bf100's file
  reached 9,897,616,052 B (~9.9 GB of 22.26 GB) when the disk fell to
  9.0G free and was dropping ~75 MB/s from OTHER lanes' writes (the
  gate had passed at launch: 31.9G free; other lanes ate ~11 GB
  during the run). bf100 needed 12.36 GB more with 9.0G free — it
  COULD NOT complete; letting it run would have filled the disk
  (~90 s to zero). Killed unarc (SIGTERM, then SIGKILL for the
  survivor — the first pkill left the timeout wrapper alive, still
  writing to the unlinked partial; the SIGKILL stopped it), deleted
  the partial, disk recovered to 18G free. Script logged FATAL (exit
  143, CAK missing) + Wine Temp restored. bf100 RE-QUEUED for
  post-expansion (the +200 GB makes disk a non-issue). The mystery
  heavy writer (~75 MB/s) was NOT identified (downloads dirs stable;
  PPP _work path returned nothing) — likely a sweep lane's git pack
  or the raw-push driver staging; the parent may want to ask the
  sweep/driver lanes what wrote ~11 GB at ~19:55 UTC.

## WHOLE-BLOCK "x" FINDING (proven by the bf02 run, 2026-11-21 ~18:13 UTC)

"x" does NOT stop at the target file — it decompresses the ENTIRE solid
block and silently discards everything except the requested file(s).
Evidence: bf02's file was complete (exact size) at ~17:55 (3 min in),
but unarc kept decoding for 18 more min (xtool at 42-52% CPU, actively
working), emitted NO post-target filename events (no bf03/bf100/bf50
events — only pre-target files get events), and then errored at
~18:13 with `"error", -11, 0, "ERROR: archive data corrupted
(decompression fails)"` + extract exit 255 (the bf51 corruption).
Consequences:
1. EVERY fg-01 "x" takes ~21 min (walk + whole-block decompress to
   bf51's corruption point) and ends with the bf51 error (exit 255) —
   REGARDLESS of the target's size (bf02 is 5.3 MB and still took
   21 min). The script's fallback (file complete + nonzero exit ->
   WARNING + continue) handles it; bf02 stream exit 0.
2. Files 8-11 (bf52/60/61/80) are UNREACHABLE via "x" from fg-01 while
   bf51's block is corrupt — the decompression aborts at bf51 before
   reaching them. Recovery = FitGirl torrent re-download of fg-01's
   bad pieces (force recheck + re-fetch; swarm alive [86/70]) — touches
   qBittorrent (parent/downloads lane owns it; this lane does NOT touch
   qB) — OR the DODI 2K26 v1.06 repack (10-13 peers, staged paused) as
   an alternate source for those 4 CAKs.
3. The bf51 "x" itself is the decisive test: it will write bf51's
   12.89 GB and then error at the corruption point. If bf51's file
   completes (exact size + FDIR-valid), the corruption is TRAILING
   (like bf03's) and bf51 is recovered; if it fails partway, bf51 is
   genuinely corrupt. NOTE: even if bf51's file completes, files 8-11
   STAY unreachable (the error aborts the block decompression either
   way) — the torrent repair is the only route for them.
4. fg-02 "x" runs: fg-02 is one solid block (31.18 GB) at ~4.1 MB/s —
   a single fg-02 "x" decompresses the whole block (~2 h) regardless
   of target. Extracting all 3 fg-02 CAKs in ONE unfiltered "x" run
   decompresses the block ONCE (31 GB out — needs ~33 G free; disk is
   19-29 G volatile — the +200 GB expansion makes this safe). Do NOT
   run 3 separate filtered fg-02 "x" runs (3 x 2 h of redundant work).
5. REVISED TIME ESTIMATE (remaining streaming program): bf50 ~21 min +
   bf01 ~21 min + bf51 ~21 min (decisive test) + bf100 ~21 min +
   fg-02 all-3-in-one ~2 h (post-expansion) = ~3.5 h of decompression
   + cataloging/staging per CAK. fg-01 files 8-11 BLOCKED on the
   torrent repair (unknown duration — depends on the swarm + how many
   pieces are bad). fg-03/fg-04 files are enumerated + verified; their
   extraction is a separate decision (sound .pck = 27 GB, exe = 709 MB).

## bf51 follow-up plan (2026-11-21 ~17:00 UTC, UPDATED 18:13 UTC)

Disk hit 20G free at ~16:59 UTC — bf51's gate (14.89G) now PASSES when
disk holds. Do NOT edit the running sequencer (bash reads scripts
incrementally — editing risks corruption). Instead: after the sequencer
reports SEQUENCE DONE, launch bf51's extraction manually via tmux
(stream-cak.sh fg-01 bakedfile51.cak 12886159034 delete) — the script
re-checks disk at runtime and refuses if free < 14.89G. That extraction
settles the corruption verdict (complete + FDIR-valid + catalogs = the
"t" error was spurious/trailing, like bf03's; failure = genuinely
corrupt block, recovery via FitGirl torrent re-download of fg-01's bad
pieces, or the DODI 2K26 v1.06 repack (10-13 peers, staged paused) as
an alternate source). RE-HUNT NOTE (2026-11-21 ~11:54): the GameDrive
swarm has 1 seeder (barely alive) — the sparse GameDrive CAKs could
still fill in; and the +200GB expansion does NOT hold v128 + DODI 2K26
+ GameDrive remainder (~340GB) at once — downloads run one at a time.

## Per-CAK table (state as of 2026-11-21 ~18:20 UTC)

| CAK | Bin | Size (B) | Test | Extract | Catalog | Notes |
|---|---|---|---|---|---|---|
| bf00 | fg-01 | 249 | CLEAN | staged (stub) | n/a | 249 B stub |
| bf01 | fg-01 | 4,316,569,388 | CLEAN | DONE 18:58 UTC (catalogued, then DELETED) | DONE — 41,298 files | THE 13 create-a-moveset .jsfb layout files CONFIRMED present (UI/Projects/2K21_CREATE/create_moveset/); 1,237 .mcds are arena/props/belts (not wrestlers); 0 stock-charId hits; sha256 460f29af... |
| bf02 | fg-01 | 5,298,173 | CLEAN | DONE 18:13 UTC (KEEP, staged) | DONE — 197 entries, all .jsfb | data tables: CAS_Screens.jsfb (SDB name-pass unblocker), CharMoveSetDataTable + MoveSetPatch (movesets), 0 stock-charId hits; sha256 677fc507... |
| bf03 | fg-01 | 2,044,979,990 | CLEAN | done (animit, deleted) | exists | clips pulled |
| bf50 | fg-01 | 6,408 | CLEAN | DONE 18:34 UTC (KEEP, staged) | DONE — 89 entries, all sound\*.pck refs | the game's sound manifest; cross-check vs fg-03 PERFECT (all 89 present, 0 missing); sha256 01425567... |
| bf51 | fg-01 | 12,886,159,034 | ERROR x6 (deterministic — 2x "t" + bf02/bf50/bf01 "x" tails + the bf51 "x" itself) | FAILED 19:21 UTC (genuinely corrupt — partial to ~2.5 GB, then error; FreeArc deleted the partial) | — | corruption ≈ 2.4-2.6 GB into bf51's data (~20% in), NOT trailing. fg-01.bin md5 MATCHES (19:40 UTC) — the corruption is IN THE REPACK AS AUTHORED (FitGirl defect); torrent repair will NOT help. Recovery = DODI 2K26 v1.06 repack (best bet) or Steam (needs Mars's ruling) |
| bf52 | fg-01 (confirmed by elimination) | ? (~9.5 GB avg) | ? | BLOCKED (behind bf51's corruption — see whole-block finding) | exists (SPARSE GameDrive ver; TOC re-read FAILED — suspect) | needs the torrent repair (re-download fg-01's bad pieces) or the DODI repack |
| bf56 | fg-02 | 12,882,660,157 | CLEAN (fg-02 t, exit 0) | QUEUED (fg-02 all-3-in-one "x", ~2 h, post-expansion) | — | first in fg-02 solid block |
| bf57 | fg-02 | 12,851,758,188 | CLEAN (fg-02 t, exit 0) | QUEUED (fg-02 all-3-in-one "x") | — | second in fg-02 solid block |
| bf60 | fg-01 (confirmed by elimination) | ? | ? | BLOCKED (behind bf51's corruption) | — | needs the torrent repair or the DODI repack |
| bf61 | fg-01 (confirmed by elimination) | ? | ? | BLOCKED (behind bf51's corruption) | — | needs the torrent repair or the DODI repack |
| bf80 | fg-01 (confirmed by elimination) | ? | ? | BLOCKED (behind bf51's corruption) | — | needs the torrent repair or the DODI repack |
| bf90 | fg-02 | 5,445,182,640 | CLEAN (fg-02 t, exit 0) | QUEUED (fg-02 all-3-in-one "x") | exists (SPARSE GameDrive ver; TOC read OK, 219 .bk2) | FitGirl copy 66,380 B larger than GameDrive |
| bf100 | fg-01 | 22,262,508,919 | CLEAN | ABORTED 19:56 UTC (disk — other lanes ate ~11 GB during the run; disk fell to 9.0G with 12.36 GB still to write) — RE-QUEUED post-expansion | — | largest CAK; reached 9.9 GB before the abort; partial deleted, disk recovered to 18G |
| fg-03 (90 files + 1 dir) | fg-03 | 27,357,571,004 | CLEAN ("t" exit 0, 17:51 UTC) | enumerated (extraction = separate decision) | — | all sound\*.pck; largest ra_1.pck 1.61 GB |
| fg-04 (166 files) | fg-04 | 784,665,539 | CLEAN ("t" exit 0, 17:52 UTC) | enumerated (extraction = separate decision) | — | exe (709 MB) + DenuvOwO + coldclient + DLLs; bin md5-verified |

## FINAL REPORT (2026-11-21 ~19:57 UTC — lane's work complete except expansion-gated items)

TO PARENT — FitGirl unpack lane, final status:
1. UNPACKER: SOLVED (pre-made Wine+FreeArc toolchain, unarc_cmd.exe).
   Proven on all 4 bins (fg-02/fg-03/fg-04 "t" exit 0; fg-01 "t" + "x").
2. FG-04: RECOVERED + md5-VERIFIED (b646dce5...). Repack 100% complete.
   Contents ENUMERATED (166 files, 784,665,539 B, "t" exit 0): the
   LAUNCHER LAYER — WWE2K26_x64.exe (709 MB), DenuvOwO bypass (+ source
   .rar), coldclient emulator (+ ~130 achievement jpgs), D3D12, crashpad,
   Oodle/Bink/Steam DLLs, Intel+AMD drivers, configs. NO CAKs in fg-04.
   Extraction queued (optional — no lane is waiting on the exe/emulator).
3. FG-01: all 11 files enumerated (00/01/02/03/50/51/52/60/61/80/100);
   6 verified CLEAN (bf00/01/02/03/100/50); bf51 GENUINELY CORRUPT
   (decisive extraction 19:21 UTC — wrote to ~2.5 GB of 12.89 GB, then
   errored; corruption ≈ 20% into bf51's data, NOT trailing).
   fg-01.bin md5 MATCHES (19:40 UTC) — the corruption is IN THE REPACK
   AS AUTHORED (FitGirl defect); the torrent repair will NOT help.
   bf52/60/61/80 are UNREACHABLE via "x" while bf51's block is corrupt
   (whole-block "x" finding) — recovery = the DODI 2K26 v1.06 repack
   (10-13 peers, staged paused; needs the expansion for its ~100+ GB)
   or Steam (needs Mars's ruling — conflicts with "2K26 NOT from Steam").
   GameDrive CANNOT supply bf51/60/61/80 (its set is bf00/01/03/52/90
   only; bf52 is 12% sparse).
4. FG-02: "t" COMPLETE exit 0 — all 3 CLEAN (bf56 12.88 GB, bf57
   12.85 GB, bf90 5.45 GB). Extraction: all 3 in ONE unfiltered "x"
   (~2 h, post-expansion — do NOT run 3 separate filtered runs).
5. FG-03: "t" COMPLETE exit 0 — 90 files + 1 dir, 27,357,571,004 B,
   all sound\*.pck, 0 errors. Cross-check vs bf50's manifest PERFECT
   (all 89 manifest files present, 0 missing). Extraction = separate
   decision (27 GB, needs the expansion).
6. EXTRACTIONS DONE: bf02 (197 .jsfb, staged KEEP, 18:13 UTC;
   CAS_Screens.jsfb = SDB name-pass unblocker; CharMoveSetDataTable +
   MoveSetPatch = moveset data), bf50 (89 sound refs, staged KEEP,
   18:34 UTC; the game's sound manifest), bf01 (41,298 files,
   catalogued then deleted, 18:58 UTC; THE 13 create-a-moveset .jsfb
   layout files CONFIRMED; 1,237 .mcds are arena/props/belts).
   SEQUENCE DONE 18:58:29 UTC. All three: 0 stock-charId hits — the
   stock wrestler .mcds are in the Tier 4 CAKs (bf51/52/56/57/60/61/
   80/90/100). bf51 FAILED (genuinely corrupt). bf100 ABORTED (disk —
   other lanes ate ~11 GB mid-run; re-queued post-expansion).
7. DISK: volatile all day (2.2G-32G swings); 18G free at 19:57 UTC.
   Expansion +200GB authorized, console step pending (Mars 2FA) — it
   unblocks bf100 + fg-02 + the DODI download. MISATTRIBUTION
   CORRECTED: this lane uses ZERO disk during "t" runs (proven by du);
   the "unpack burning 300MB/min" claim was wrong. (This lane DID use
   disk during extractions — bf01's 4.32 GB + bf100's 9.9 GB partial —
   but both were deleted after use; the lane's standing footprint is
   ~5.3 MB (bf02 + bf50 staged).)
8. GAMEDRIVE CORRECTION: the GameDrive CAKs are ~12% sparse downloads,
   not a "wrong version". Deleting them frees ~1.6G, not 13.6G.
9. TIME ESTIMATE (remaining, post-expansion): bf100 ~21 min + fg-02
   all-3-in-one ~2 h = ~2.5 h decompression + cataloging/staging per
   CAK. bf51 + bf52/60/61/80 depend on the DODI download (duration TBD
   — 10-13 peers, ~100+ GB). fg-03 extraction (27 GB sound) is a
   separate decision. Every fg-01 "x" takes ~21 min (whole-block walk
   to bf51's corruption) regardless of target size.
10. DELIVERABLES: stream-cak.sh + dump-cak-catalog.js (on VM +
    workdir), fitgirl-sequence.sh (ran in tmux fitgirl-seq, SEQUENCE
    DONE), probe-fg01.sh, PROGRESS.md (this file), logs/fg02|fg03|
    fg04-test.log, catalogs/bakedfile01|02|50-catalog.json.gz,
    per-CAK table above. Staged on the VM: /data/2k/extracted/2k26/
    (bf02 + bf50 KEPT) + /data/2k/extracted/fitgirl-staged.log (3
    records with sha256). Raw-push manifest extension (extracted CAKs)
    is follow-up for the parent/driver — the manifest is fixed (bins
    only).

## Why this lane is the critical path (stock audit PR #234, 2026-11-21 ~09:37)

HARD FINDING: all 43 STOCK .mcds are NOT in any catalog we hold —
recovery is the FitGirl unpack. Stock includes all four Foley personas
(Mick Foley 144, Cactus Jack 245, Mankind 246 = Mangle, Dude Love 247 =
Guy Hate), Angle 105, Austin 101, RVD 116 (Rhino NOT in 2K26 — mod
hunt), both Elias brothers, Abyss 1347, New Jack 1349, Great Khali 419,
Great Muta 1117, Boogeyman 970, Lita 124. A-Train NOT in stock (mods
only). Once the Tier 4 CAKs are extracted, the .mcd pulls run against
them (Fenix/Batista lanes' job; this lane delivers the CAKs).

## What the bins hold vs what we had

- The GameDrive CAKs in /data/2k/downloads/2k26/WWE 2K26/ (bf00/01/03/52/90,
  13.6 GB apparent / ~1.6 GB on disk) are SPARSE/INCOMPLETE torrent
  downloads (~12%), NOT a "wrong version" (the earlier "bf01 key
  unrecovered / bf03 unrecognized catalog" conclusion was WRONG — holes
  read as zeros). Only the fg-01 re-extract produces working CAKs
  (animit lane, 2026-11-21; bf02 re-extracted + catalogued by this
  lane 18:13 UTC).
- The raw-push manifest (MANIFEST.bigfiles.tsv) pushes the 3 BINS
  (fg-01/02/03, split into 99 MB pieces) — NOT the extracted CAKs.
  The GameDrive CAKs are NOT in the raw-push manifest (only the 249 B
  bf00 stub is). Do NOT delete them without Mars's word (not in any repo).
- bf02.cak in fg-01 is only 5,298,173 B (small CAK, ~197 files per the
  catalog sample). The Fenix/Batista path runs through fg-01's remaining
  files (Tier 4 CAKs) — enumeration in progress.

## VM disk (moving target — other lanes)

- 08:58 EST: 20G free (after parent's PPP + staging clear).
- 14:21 UTC: 16G. 14:37 UTC: 8.5G. 14:40 UTC: 8.8G (stable).
- Growth is OTHER lanes, not this one (my "t" run writes 0 bytes;
  Wine Temp 12K): bannon-capture 1.7G -> 8.4G (+6.7G, arcade side),
  repro-006 3.9G (new, promisor lane), PPP runner regrew 176M -> 880M
  (listener still alive, a job ran after the clear).
- DO NOT delete other lanes' work. Disk relief for bf100 (22.26 GB)
  needs either the VM sweep lane landing+clearing, or Mars's word on
  the GameDrive CAKs (13.6 GB, superseded by the bins but not in repos).

## Queue (streaming, one CAK at a time) — UPDATED 2026-11-21 ~18:20 UTC

1. bakedfile02.cak (5.3 MB, fg-01) — DONE 18:13 UTC (staged KEEP).
2. bakedfile50.cak (6.4 KB, fg-01) — RUNNING (sequencer, ETA ~18:35).
3. bakedfile01.cak (4.32 GB, fg-01) — sequencer next (~18:35-18:56);
   the 13 .jsfb layout files (arcade fallback #2).
4. bakedfile51.cak (12.89 GB, fg-01) — MANUAL post-sequencer (decisive
   corruption test; needs 14.89G free at runtime).
5. bakedfile100.cak (22.26 GB, fg-01) — MANUAL post-sequencer
   (needs 24.26G free; expansion makes this safe).
6. fg-02's 3 files (bf56/bf57/bf90) — ONE unfiltered "x" (~2 h,
   post-expansion; 31 GB out, needs ~33G free).
7. fg-01 files 8-11 (bf52/60/61/80) — BLOCKED on the torrent repair
   (re-download fg-01's bad pieces) or the DODI repack.
8. fg-03's 90 sound .pck files + fg-04's 166 files — enumerated +
   verified; extraction is a separate decision (sound = 27 GB).

## Sibling lanes (do not collide)

- bf03 AnimIT pull lane (e370e524): DONE its VM work 14:11 UTC (7 clips,
  all 11 motions verified; CAK deleted). Its unarc run logged
  "ERROR: archive data corrupted (decompression fails)" + exit 255, but
  the CAK verified complete + FDIR-valid — the "t" run will show whether
  fg-01 has a genuinely corrupt block and where.
- VM sweep lane (~/workspace/bannon-vm-sweep/): pushing VM disk to repos.
- Promisor lane (~/workspace/bannon-2k26-raw/): repro-006 on the VM.
- Raw-push driver: STOPPED on batch-006 (promisor investigation) — do
  NOT run a parallel push; stage extracted CAKs under /data/2k/extracted/
  (established staging dir) and report for manifest extension.
