# Aurora Forge run Jan 1 2027 — Muse Fringe
Owner approved: "Yes run Aurora Forge and land entrance pack"
- AuroraForge Stable v4.7.0 Linux x64 tar.gz 368,935,102 B sha256 1902ab9ea31528a5033256e98e484ec9c7d4c8865527fe66b8b2a765069bb416 (chunked download, 100MB write cap)
- Ran bundled electron/cak-reader.js openArchive headless (Linux catalog browsing native per README_LINUX; native extraction Windows-only Oodle helper per main.js)
- bakedfile02.cak 5,298,173 B sha256 677fc507072d43814fd8ee5138a5fc14bd8a82e5a06dee7cc135e49e78a5184d: 197/197 files resolved, 46 folders, expanded 27,436,104, all jsfb. Targets: Arena/ArenaData.jsfb + ArenaList present; Input 0, StateMachine 0, ADEFS 0, .clips 0, Camera/HUD 0 in bf02.
- bakedfile50.cak 6,408 B sha256 01425567021d1a70f3e8dc31e2af18e731a48edb82b50ea95fc84067b92bc050: 89 catalog entries, 0 payload files, 89 external references, 2 folders. No Input/ADEFS/CLIPS/state payload in bf50.
- Extracted 7 uncompressed bf02 entries raw (28K). 190 compressed entries: raw and decodePairs payloads both fail ooz Kraken; exact missing = Windows AuroraCakHelper + oo2core_9_win64.dll route (or Oracle streaming), protected transform not in Linux reader. Not claimed extracted.
- InputSettings/ADEFS/CLIPS/state graph remain 0 from bf02/bf50; live in bf01/bf03-class archives (fg-01 Oracle stream) per lane1 report. Exact Swanton/substitutes unchanged.
- Entrance pack landed Bannon-game main 682c805a8b90db8111843b9825951025a0b522cc, 9 files added, 0 deletions verified compare.
Sign: Muse Fringe
