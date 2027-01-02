# Lane D archives/physics/donors — hard search Jan 1 2027 — Muse Fringe

## Verdict first
No new bf01/bf03 archive, AuroraCakHelper.exe, or oo2core_9_win64.dll exists on this VM.
The working extraction route is already built and proven on Oracle (Wine + AuroraCakHelper
+ oo2core_9 + unarc, fg-01.bin streaming) — it is blocked only because both Oracle
self-hosted runners are OFFLINE right now (verified Jan 1 via GitHub API: oracle-ppp
offline, oracle-bannon offline) and this VM's GitHub token has no workflow scope
(gist/read:org/repo). Rope stiffness/damping do not exist in any 2K data file searched
(compiled engine code); the real rope numbers that do exist are below, labelled by version.

## FOUND (exact, verified this run)
### Archives / Oracle
- Local exact .cak files: ONLY 4, all 41,527 B template archives bakedfile06-09.cak in
  goals/xbox-wwe-2k26-save-inspection/.../CakeTools-AlphaPreview/ (2K20-era templates).
  Zero bakedfile01.cak, zero bakedfile03.cak, zero AuroraCakHelper, zero oo2core on disk
  (full ~/workspace filename walk, .git/node_modules pruned; 985 bakedfile-name hits are
  bf01-derived GLB/PNG arena pieces + catalogs).
- bf02/bf50 catalogs held: top-rope-aurora-jan1 (197 jsfb bf02, 89 external refs bf50,
  7 uncompressed extracted, 190 compressed fail ooz — protected transform, per
  pack/REPORT_AURORA_JAN1.md). Input/State/ADEFS/CLIPS = 0 in bf02/bf50 (unchanged).
- bf01 catalog held: bannon-visuals-dec20/top-rope/docs/decoded/2k-physics/2k26/catalogs/
  bf01.json.gz (+bf02/bf03/bf50/bf52), bakedfile01_needed_entries.json (42 entries,
  1,152,574 B stored: Havok ring/ring_break/cage/Chamber/Wargames, new_rig_proto.hkt,
  skel_male/fem, AttackData, ConstraintContinue, RopeBreak rule). bf01.cak itself:
  4,316,569,388 B, extracted on Oracle Nov 21, catalogued, deleted; fg-01.bin 61.9 GB
  only on Oracle /data/2k; repos hold fg-01 parts 000-073/626 (directory at end, unusable alone).
- Oracle releases already pulled: physics-playground-pwa oracle-bf03-clips-2026-12-19
  (297 assets), oracle-bf01-clips-2026-12-20 (98 assets), oracle-bf01-probe-2026-12-20 (1).
  Staged subsets: /data/2k/extracted/2k26-subsets/bakedfile03 (290 .clips) and bakedfile01
  (96 banks pulled Dec 20, CaeAdvanced sentinel only — true588 MotionArea never staged).
- True588/expanded workflows ready: oracle-bf01-true588-extract.yml is ON
  physics-playground-pwa main (blob c2711caf; runs 50662174720 failed disk-full Dec 20,
  52029099223 cancelled Dec 27). Expanded145/149 workflows generated locally
  (bf01-true588-unblock-dec26/, bf01-expanded150-dec26/: 145 banks/823 motions,
  149 banks/835 motions) but NOT on origin — workflow-scope push blocked (PUT 404).
  Helper/Oodle/unarc live on Oracle at $TOOLS/cak-helper-bin/AuroraCakHelper.exe,
  $TOOLS/wine-tools/oo2core_9_win64.dll, ~/.wine/drive_c/unarc_cmd.exe (per workflow).
- Lead folders: bannon-bf01-dec20 = workflow copies only; bannon-bf01-helper-dec23b =
  empty sparse Bannon-game clone (no helper); bannon-bound-bf01-dec20 = Bannon clone
  with bf01-derived arena GLBs (read-only inspected, not run — execution-risk flagged).

### Helper / Oodle alternatives
- R4veZer0/Gorilla v1.23.0: deep .cak FDIR v9.9 inspection + 321,236-path index across
  15 stock caks + 26 vendored Aurora .js modules (electron/vendor/aurora-forge/,
  incl. cak-foundry/electron/cak-reader.js + cak-v99-key.js; tree list in evidence/).
  Code search: AuroraCakHelper 0, oo2core 0 in Gorilla. Inspection only, Windows app,
  does NOT extract protected entries. Not a helper replacement.
- AuroraForge Stable: local v4.7.0 Linux extracted JS held (top-rope-aurora-jan1/extracted,
  cak-reader/cak-v99/cak20, clips/adefs/pair-table services). Current upstream
  davegranlet/AuroraForge-Stable README (fetched Jan 1): "Binary releases only. Source
  downloads are temporarily disabled... No source archives are attached." So the
  free all-source archive is NOT currently pullable upstream; held local JS is the source.
  Windows helper + Oodle DLL are user-provided, not bundled (README_LINUX.txt).
- ooz (powzix/ooz, Kraken/Mermaid/Selkie/Leviathan/LZNA/BitKnit): open decoder exists,
  but bf02 compressed entries already failed ooz raw + decodePairs (protected transform
  before Oodle). ooz alone cannot open 2K26 protected entries. Wine: not installed on
  this VM (which wine = not found); Wine route exists only on Oracle where helper+DLL sit.
- Older tools: CakeTools (HanleysFramer/nothanley) 2K20 alpha + 2K22-23 versions,
  WrestleMINUS (2K19-20, Oodle), ARC Tool (OODLE/ZLIB) per Pro Wrestling Mods wiki;
  Aurora 2K20 CAK Workbench v1.7.5 (284,260 catalog entries, 6 archives) exists upstream.
  None opens 2K26 protected bf01/bf03 without the helper transform.

### Rope physics (labelled version — owner expansion 2K20-24 acceptable)
Source: bannon-visuals-dec20/.../2k-physics/rope_physics_summary.json + README.md.
- ZERO stiffness/damping/rest-length/tension/break-force/spring in: 2K26 Rope.mcd/.mtls,
  Ring_Default/Double/Archives/Scrapyard jsfb, Ring_Mat.ycl, all 197 bf02 jsfb, 170 2K26
  .hkt, rope.glb; 2K22 Rope.mdl x3, ~444 .hkt, .ycl/.tbl, StageHavokData/ConstraintContinue.
  Rope bend/bounce = compiled engine code. Do not hunt data tables again.
- 2K22 ring_break.hkt (Havok SDK 20170200): 12 rope capsules r=0.099 m, L=5.8 m,
  friction 0 / restitution 0.3984 (rebound ~40%); broken droop 0.554-1.483 m;
  posts r=0.0834 L=2.674, pads r=0.495, friction 0.2988/restitution 0.7969.
- 2K22+2K26 ring mat: RB_RingTop 50 kg, prismatic Y, limit +-0.08 m (8 cm give);
  2K26 mat friction 1.75/restitution 0, base 5.94 m square.
- 2K26 rope rig: 25 bones/rope, spacing 0.208 m, line 2.6801 m, heights
  0.4531/0.9031/1.3531 m, diameter 0.0322 m, bind pose only.
- 2K26 props (170 .hkt): gravityFactor 1.875, damping 0/0, friction 1.75 (ladder 2.5625),
  chair 4.08 kg, sledgehammer/light-tube 10 kg, ladder 20 kg, table 5+5+20 kg.
- Ragdoll: 2K22 new_rig_proto 22 bodies/318 kg, joint limits + motors (tau 0.8, damping
  1.0, maxForce 100) decoded; 2K26 RagdollGroup 280 groups/597 entries decoded;
  2K26 body file still only in bf01 (42-entry list above). Falls/Euphoria params:
  Endorphin-Euphoria guides held in crossgame registry (29 entries, guides_rope.js etc.);
  no Euphoria solver values held (GTA VI: 0 RAGE/Euphoria values, Dec 26 inventory).

### Pin/submission, weapons/cage/carry (held)
- Crossgame registry (bannon-crossgame100-dec26): 1,188 entries wired live 1,065/1,188 —
  WrestlingEmpire 353, Toribash 110, Physics-Jolt 61, WWE2K26-systems 33, Endorphin 29,
  GodWithin-Gang-HFF 19, Tekken7 12+29, WWE2K22-2K19-creation 24, props85 112,
  missing-props 31. PropConfig 69 props with attachment slots 15150-15157/15113-14;
  PropsData_BreakSettings 749 records/259 props; cage.hkt/Chamber/Wargames in bf01 list;
  2K22 cage_items.json decoded. Paired pin/submission tables: no standalone 2K table
  held — pairing lives in CAM/clips + ADEFS (bf01/bf03-class, Oracle route) and AEW schema below.

### AEW Fight Forever donor (priority)
- Held locally before: 0 retail (owned Xbox, no readable install), CUE4Parse tooling only
  (commercial-fetch-dec26 pack, 3 files/11,810 B).
- Pulled this run (free, public): SpritePW/AEWFightForeverProject targeted headers in
  aew-headers/ (UE4.27 UProject, ELMovesSpringboard_Rope, ELMovesSpringboard,
  ELMovesLeveragePin, StSystemRefereeSubmission, StWeaponSingleMotion, ESSPickupType;
  sha256 in evidence/aew-fetch.json). Repo is 993,641 KB — not pulled whole (disk 71%).
  Code search counts: Rope 1736, Weapon 238, Pin 167, Springboard 48, Submission 32,
  RopeBreak 14, Cage 3, Carry 0, Ragdoll 0 (path:Source).
- Exact limit: headers are schema only (struct fields, no values). Values live in cooked
  DataTables/Blueprints inside AEW paks (UE4.27, FModel/UModel route, modding.wiki) —
  need readable own-copy PC paks; Xbox copy cannot be read here. Nexus custom UProject
  (mods/29) is the older 2023 version; SpritePW rebuilt project supersedes it.

### Cross-game donors exact state
- AEW: schema pulled above, values 0. SF6: local wh-charger-sf6 frames/registry only,
  no physics tables. T8/Tekken7: 41 registry entries + save/Ghidra work, no rope/pin tables.
  MK1: 0 (code-search hits are false positives). GTA: saves/catalogue/wardrobe GLBs,
  0 RAGE/Euphoria solver. Fire Pro: source docs in physics-playground-pwa, 0 data held.
  Wrestling Empire: 353 entries held/wired. UFC: 0 retail, design docs only.
  Gang Beasts/HFF: 19 GodWithin-Gang-HFF entries held. Toribash 110, Jolt 61 held.
- Older 2K recent-first: 2K26 catalogs+170 hkt+ragdollgroup held; 2K25/2K24/2K23: 0 data
  held (7/3/1 doc mentions only; bf01 2.8 GB/bf03 1.4 GB sizes known from listings,
  not pulled — no readable own copy here); 2K22: full Havok/rope/ragdoll decoded (above);
  2K20: CakeTools templates + Aurora workbench route, 0 physics data held; 2K19-22
  creation 24 entries held.

## ZERO / NOT FOUND (searched, exact)
bf01.cak/bf03.cak on VM 0; AuroraCakHelper.exe 0; oo2core_9_win64.dll 0; Wine 0;
rope stiffness/damping in data 0; AEW values/blueprint data 0; MK1/FirePro/UFC data 0;
2K23/24/25 physics data 0; Aurora all-source archive upstream currently 0 (disabled).

## Blocker + exact unlock (one step)
Oracle runners offline is the single gate. When oracle-ppp returns (start runner service
on bannon-oracle-vm / OCI reboot): dispatch existing oracle-bf01-true588-extract.yml
(release oracle-bf01-true588-2026-12-26, force_unarc=false) for 96 banks/588 motions;
expanded149 needs workflow-scope push of bf01-expanded150-dec26/packs/
oracle-bf01-expanded149-extract.yml to physics-playground-pwa first. Same Oracle session
should also cut the 42 bf01 entries (1.1 MB) + Input/ADEFS/CLIPS/state targets.
No local alternative exists: source fg-01.bin, helper, DLL, and Wine are all Oracle-only.

## Landing
Attach-ready pack only (Bannon-game main not touched — sparse-clone/anti-clobber risk
with other lanes moving; zip + hashes in this folder). Sign: Muse Fringe
