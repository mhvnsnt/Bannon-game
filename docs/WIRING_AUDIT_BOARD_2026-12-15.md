# Bannon full wiring audit refresh + progress board — 2026-12-15

Plain words first: "wired" means the shipped game actually loads and uses the
material in play, with proof. Material sitting in the old repo, however good,
does not count until the game loads it. Percentages move only on proof.

Owner order (2026-12-15, pause lifted): keep working to 100% complete;
everything from commercial / industry-standard retail games (WWE 2K26/2K19,
Wrestling Empire, Tekken, GTA/FiveM standard) into the game and wired up.
Arena default fix landed first (main ca4c48f: real 2K26 arena2k26.glb
14,067,680 bytes + 18 audience lod1 GLBs, byte-exact from old Bannon).

Method and limits, stated plainly: GitHub API read-only listings of
mhvnsnt/Bannon-game (main ca4c48f) and old mhvnsnt/Bannon (archive,
101.7 GB, pushes rejected over the 100 GB quota, issue #718), plus the
Dec 13 audit (docs/REPO_SPLIT_LOG_2026-12-13.md, reference counts measured
in shipped code then), Dec 14 mocap doc, asset-manifest.json, and wiring
rounds headings. No repo code was cloned, run, built or tested for this
audit (execution-risk hold, owner approval not yet relayed), so there is no
new boot/video proof in this document. GitHub code search returned
incomplete/empty for the large shipped html even for known strings, so
reference counts below are the Dec 13 measured counts, not fresh search
counts. Other lanes are already on audio, retargeted/2k19 and mocap gaps:
this audit records those trees, it does not duplicate their landings.

## Progress board (denominators stated, % only on proof)

| System | Weight | % done | Denominator and proof behind the number |
|---|---:|---:|---|
| Bodies / models | 18 | 55% | 806 GLB paths referenced by shipped code: 719 models + 87 characters, 5.44 GB total. Manifest v2 (2026-12-15, Lane 3) verified side by side vs archive + Bannon-game git trees: 805/806 byte-exact in old Bannon, 1 (mdickie_legend_rigged) only in Bannon-game; 156/806 already in Bannon-game git (150 models + 6 characters; 153 byte-exact + 3 intentional phone-sized/rescaled variants sync must not clobber), 650/806 (5.05 GB) sync-from-source by blob SHA with size+SHA verification, clean-dir sample re-sync proven 6/6. The 12 Dec-14 BROKEN-in-sweep bodies were not missing files (all 12 verified byte-exact in both repos); Dec 15 re-measure 11/12 WORKS (107/108), then RYUJI_TATSU sunk fix (live sole wired into the rig2k ground snap) re-measured WORKS stand 1. CORRECTION Dec 15 17:11 owner rejection: RYUJI_TATSU is not a character in this game and SUICIDEMDICKIE/SUMMER_BUTTERFLYMAIME do not exist in code, so the 108 denominator was wrong; corrected measured-working roster characters 76/76 + candidate proposals 29/29 counted separately (docs/ROSTER_AUDIT_ARENA_VIDEO_GATE_2026-12-15.md). Bodies % stays 55% and overall 45%: this board denominator is the 806 referenced GLBs and delivery (156/806 in git), which did not change. Detail: docs/ROSTER_SWEEP_RETARGETED_2026-12-15.md, docs/RYUJI_TATSU_SUNK_FIX_2026-12-15.md. |
| Arena / shows | 10 | 65% | 18 show presets default to the real 2K26 arena in code; arena2k26.glb landed byte-exact Dec 15 (ca4c48f); audience set completed Dec 15 (Lane 3): crowd registry 32 bodies x textured+lod1-lod4 = 160 files, was 50/160 in Bannon-game, missing 110 (14 lod1 + 96 lod2-lod4, 4,726,908 bytes) landed byte-exact from old Bannon, now 160/160 (each tier 32/32). 7 show profiles in assets/shows. Dec 15 attach retry (docs/ARENA_ATTACH_RETRY_2026-12-15.md): lighter route (phone LOD + reduced crowd) reached ready:true attached, entrances+match video eye-checked, zero arena/audience/audio 404s (882 responses); blocker found = same-key setArenaPreset re-attach spiral (849 attaches unguarded) needing a guard fix. Still owed: default-settings (desktop GLB + 2k-real crowd) video proof on real GPU, and the rest of the arena/stage parts (old assets/stages, stages/stickup-entrance-arena) are not in Bannon-game. Procedural arena must never silently become default again. |
| Mocap / animation | 16 | 60% | Baked clips in Bannon-game (assets/moves/clips) are the shipped animation; Dec 14 lane wired core/bulk loading baked-first, core clips resident. Lane 2 Dec 15 (docs/MOCAP_BAKE_2026-12-15.md): bulk loader 53/102 names present in archive, 49 missing = exact Mixamo re-download list (docs/MIXAMO_49_DOWNLOAD_LIST.md, repo re-search 0/49); archive FBX baked 154/202 -> 196/202 (23 keys baked incl. BODY_BLOCK + JUMPING_UP, remaining 6 are character rigs with no animation track). Mixamo batch 1 Dec 15 (docs/MIXAMO_BATCH1_BAKE_2026-12-15.md): rows 1-13 downloaded, verified 65 mixamorig bones / 53 tracks identical to held set, browser-baked 13/13, stripped skeleton FBX (5,195,368 B total, re-bake byte-identical) + 13 .json.jgz landed in Bannon-game; bulk 53/102 -> 66/102 (53 archive + 13 local stripped), 36 missing (rows 14-49); 7 rows carry a variant-tile caveat flagged for owner swap; clips_available.json 2,368 names / 2,215 keys. Mixamo batch 2 Dec 15 (docs/MIXAMO_BATCH2_BAKE_2026-12-15.md): rows 15-31 downloaded (Pivot row 14 absent from downloads, still missing; plain Running already held in archive, only its duplicate Running (1) landed, held RUNNING clip untouched), verified 65 bones / 53 tracks identical, browser-baked 18/18, stripped skeleton FBX (6,262,253 B, re-bake byte-identical 17/17) + 17 .json.jgz landed; bulk 66/102 -> 83/102 (53 archive + 30 local stripped), 19 missing (Pivot + rows 32-49); 5 more variant-tile caveats flagged for owner swap; clips_available.json 2,385 names / 2,232 keys; DIVING_HEADBUTT_GABLE__RECV paired receiver still absent in both repos. Raw archive: 206 files, 1.68 GB, stays out of git by design, synced beside the game. Move-bank lane Dec 15 (docs/MOVE_BANK_INDEX_2026-12-15.md): all 14,999 CAMMoveData records indexed (8,526 named / 5,596 TBD / 877 empty, decoded from the file); bound file-present 252/14,999 records (77/8,168 motions), code-referenced 77 records, paired ATK+VIC 14 motions. Landed: clips-animit clips-manifest.json (240 entries; BANNON_CLIPS2K26 manifest path 404'd before), pairs-animit 6 pairs (pair-staging loader path was absent), 52-clip extraction pilot for 10 named motions, Chokeslam 2/4 repointed to paired 2K26 K26 clips. 7,224 file-known motions still need bank extraction. Pair-builder lane Dec 15 (docs/PAIR_BUILDER_2026-12-15.md): build_paired_move.py recovered/rebuilt (staging formula regression-exact vs Suplex 8/55256/55257), The Last Ride 1 (50596, 577f) + Rock Bottom 1 (50695, 421f) plain pairs landed in pairs-animit, paired ATK+VIC 14 -> 16 motions, hips-trajectory video in docs/evidence/pair-builder-2026-12-15/; in-game boot recording still owed. % unchanged: in-game play proof still owed. |
| Audio | 8 | 65% | Updated during this audit: audio lane landed commit 75c0631 (2026-12-15) — served html references 138 audio files, only 26 existed in Bannon-game, 117 files / 129,689,920 bytes landed byte-exact from old Bannon (111 referenced + 6 JukeboxManager tracks), leaving assets/audio/dbz.m4a referenced but in neither repo. Old archive total: 188 files, 0.51 GB. Play proof (entrance theme, bell, crowd, commentary actually sounding) still owed, hence 65% not higher. |
| Retargeted animation | 6 | 50% | 5/5 bodies landed + wired as CHAR_ALT_MODELS variants + viewer-posed proof Dec 15 Lane 4 (docs/LANE4_RETARGETED_2K19_2026-12-15.md): titan whole 8,737,872 B, cain_elias/cornerstone/kinpo/michiko meshopt 13.5-18.0 MB from 85-109 MB sources (SHA-256 verified vs archive reassembly notes, 175 joints, rig2k=true in game loader). 0/5 default-swapped, 0/5 in-match play-proven, hence 50%. |
| 2K19 packs | 6 | 20% | Batch 1 arena presets+102 textures, batch 2 42 props+7 ch GLBs landed; Lane 4 Dec 15: moves inventory 34 files/165,150,720 B (17 mpc+17 param), pilot bank 57_mpc unpacked (54 YANM clips) + 1 clip converted onto ch10002 with video proof, prop texture pilot 1/42 (0091 Shinai DDS embedded), ch textures 0/7 (texture names decoded from YOBJ, DDS files not held - pac/ch pull owed), entrances unconverted. Detail docs/LANE4_RETARGETED_2K19_2026-12-15.md. |
| Reference (2K arena/audience/ring subsets) | 5 | 40% | Dec 13: 20 code references, subsets wired for the Android build; Dec 15 audience lod1 set landed. Old top-level reference/ holds wh-physics only; most reference subsets still live only in old Bannon / WWE-2k-repo mirror. |
| Alt-sources (raw other-game material) | 8 | 5% | Old alt-sources: 27.52 GB, 32,576 files, 0 code references. Full catalogue landed Dec 15 (docs/ALT_SOURCES_CATALOGUE_2026-12-15.md: per-source counts/formats/ranked conversion order for firepro, gang-beasts, human-fall-flat, overgrowth, red-faction-guerrilla, toribash, trauma, wrestling-empire, wwe2k19, wwe2k22, plus lanes/arcade verdicts and docs/BACKUP_PLAN_2026-12-15.md). Pilot wired same lane: 16 vpw2 clips from arcade converted set gzipped into assets/moves/clips + registered in clips_available.json (2,268 to 2,284), loader-format proof passed; % stays 5% until boot/play proof and moveset equipping. This is the biggest raw pool for the owner's "everything from commercial games" order. |
| Arcade | 4 | 10% | Old arcade: 5.80 GB, 25,039 files, 16 top entries (index.html, games.json, emulatorjs, play pages), about 2 code references Dec 13, nothing in Bannon-game. Scope decision plus wiring still owed. |
| Lanes (lane work outputs) | 3 | 10% | Old lanes: 6.13 GB, 210 files, 0 references; top level now shows only mod-content-hunt/downloads. Each output still needs a wired / convertible / archive verdict. |
| Docs / records / backup | 4 | 35% | Bannon-game docs: 12 entries including split log, mocap wiring, wiring rounds, arena fix. Old docs: 701 top entries, 14.6 MB direct, and docs/lane-records 33.48 GB+ / 52,093+ files (tree truncated Dec 13). Drive/Terabox second backup still not done. Key docs are in the working repo; the bulk records are not backed up or indexed here. |
| Menus / HUD / creator | 6 | 50% | Shipped game file exists (BANNON_v150.html 9.54 MB, index.html 9.54 MB, roster.json, 7 show profiles, assets/creation 2,122 files / 0.13 GB with 52 references Dec 13, customizer parts in old Bannon across 8 slot folders). No fresh play proof in this audit (execution-risk hold), and creator/customizer completeness against the 2K26 standard is not yet proven slot by slot. |
| Physics | 6 | 35% | assets/physics was copied into Bannon-game Dec 13; old reference/wh-physics and physics material exist; ropes/mat/apron real-physics and self-collision proof are still owed. No fresh measurement in this audit. |

Overall: weighted sum = 45.0, so **45% wired-and-proven** toward the owner's
100% (weights in the table sum to 100). This is a wiring number, not a
material number: the material mostly exists in old Bannon; the game does
not load most of it yet. That gap is exactly what the owner named on
Dec 13 as why the game plays badly.

## Tree-by-tree refresh (old Bannon vs Bannon-game, Dec 15 API listings)

| Tree | Old Bannon (archive) | Bannon-game (working) | Loaded by shipped game? | Converted or raw | Next wiring step |
|---|---|---|---|---|---|
| assets/models | 161 top entries, 229 MB direct; 4.92 GB / 2,007 files total (Dec 13); year folders 2k19-2k26 plus anims, arena_props, crowd, dropins, env, face, koc2 | 45 top entries, 25.1 MB direct; 2k19, 2k23, 2k24, 2k25, 2k26 (74 entries), arena_props, crowd, env, koc2, mdickie_char, props, vpw2, wk1, wk2 | Yes, 2,607 refs (Dec 13); 806 referenced GLBs synced beside served game | Converted GLBs | Make delivery durable without the local cache (storage/CDN or repo subsets per roster pick); prove each roster body loads; roster count corrected Dec 15: 76/76 characters + 29/29 candidate proposals, 3 non-characters removed (see ROSTER_AUDIT doc) |
| assets/characters | 40 folders, 2.03 GB / 140 files | 6 folders (cain_elias, cody_callahan, cyborg_stick_up, kiko_tanaka, kray_z, titan) | Yes, 349 refs (Dec 13) | Converted GLBs | Same delivery route as models; per-character manifest so only picked roster downloads |
| assets/mocap + assets/moves | mocap 28 top entries, 22.8 MB direct, 206 files / 1.68 GB raw FBX | mocap 3 manifest JSONs only; baked clips under assets/moves (1,616 clips, 38.8 MB) | Partly, wired Dec 14 baked-first | Raw FBX in archive, baked clips shipped | Baked Dec 15 lane 2: 196/202 archive FBX (6 rigs remain, no animation track); Mixamo batch 1 rows 1-13 + batch 2 rows 15-31 baked+landed Dec 15, bulk 83/102, 19 missing incl. Pivot (docs/MIXAMO_BATCH1_BAKE_2026-12-15.md, docs/MIXAMO_BATCH2_BAKE_2026-12-15.md); clips_available.json regenerated 2,385 names |
| assets/audio | 46 top entries, 432 MB direct, 188 files / 0.51 GB; 2k26 + sfx/kenney | 4 top entries, 5.4 MB direct; 2k26 24 files / 2.3 MB | Partly, 6 refs (Dec 13) | Converted audio, mostly sitting | Audio manifest + streaming; prove entrance theme, bell, crowd bed and commentary clips play. Other lane on this |
| assets/retargeted-2k26rig | 205 top entries, 401 MB direct, 219 files / 0.41 GB | Absent | No, 0 refs | Converted, unwired | Point the clip loader at these, measure bone-follow like the strike pools, prove in video. Other lane on this |
| assets/2k19-packs | 1,220 files / 2.05 GB (folder listing returns empty via API; size from Dec 13 tree sum) | Absent as packs; models/2k19 folder exists | No, 0 refs | Raw/sitting packs | Inventory against roster needs, convert wanted pieces to GLB into assets/models/2k19, register them. Other lane on this |
| assets/reference + reference/ | reference/wh-physics; reference subsets in assets (20 refs Dec 13) | assets/reference present; audience lod1 landed Dec 15 under assets/reference/wwe2k26/glb/audience | Partly | Converted subsets | Copy/serve the exact wired subsets; zero arena/audience 404s in boot proof |
| assets/creation + assets/customizer + customization/ | customizer 8 slot folders (chains, facepaint, footwear, gloves, hair, hoods, masks, wristbands); customization/parts | creation copied Dec 13 (2,122 files / 0.13 GB, 52 refs) | Yes for creation; customizer unproven | Converted parts | Prove creator loads every slot; fill missing slots from 2k19-packs and alt-sources |
| assets/shows, ring, stages | shows 7 profiles; stages/wmxix; stages/stickup-entrance-arena | shows 7 profiles; ring 3 entries / 1.0 MB | Shows yes; stages no | Converted profiles/models | Wire stage/arena variants per show preset; video proof per preset family |
| assets/data, modes, matchtypes, moves JSON | data/show-arena; canon 18 entries (bios, characters, cosmology, godwithin) | data 32 entries / 9.1 MB (cpu_logic, ghoul, godwithin, prematch, wazacraft, we, wwe2k26-sdb); modes 7; matchtypes 2 | Yes, 110 moves refs (Dec 13) | Converted JSON | Wire canon bios/characters into roster/menus where referenced; prove mode/matchtype menus load |
| assets/mdickie_extracted, multisource, voice_references, voices | mdickie_extracted 3, multisource 3 / 0.5 MB, voice_references 29, voices 3 | Absent (mdickie_char models present) | Unproven | Extracted/raw | Inventory, then wire Wrestling Empire / MDickie material into bodies, moves and voices per owner order |
| alt-sources | 15 top entries, 27.52 GB / 32,576 files, 9 game source folders + manifest | Absent | No, 0 refs | Raw | Catalogue by system (bodies, animation, physics, arenas, audio); convert in ranked order below; registry entry per pack |
| arcade | 16 top entries, 5.80 GB / 25,039 files | Absent | About no, 2 refs | Mostly raw/sitting | Owner scope call, then wire wanted games/modes or archive with registry entry |
| lanes | 6.13 GB / 210 files; mod-content-hunt/downloads on top | Absent | No, 0 refs | Mixed outputs | Verdict per output: wired, convertible, or archive |
| docs + docs/lane-records | 701 top entries; lane-records 33.48 GB+ / 52,093+ | 12 doc entries, 0.4 MB direct | Docs, not game material | Records/evidence | Storage repo + Drive/Terabox backup with index here; nothing deleted |
| 2k26-raw | extracted/; 0.73 GB / 67 files (Dec 13) | Absent | No, 0 refs | Raw extraction | Decode to converted outputs with registry entry per pack |
| moveset-creator | 64 top entries, 0.59 GB / 15,498 files | Absent | No, 0 refs in game | Tool + data | Wire its output format into the assets/moves loader or keep as a tool with a registry entry |
| models/ (top level), renders, evidence, imports, archive, public, unreal | models/Models tripo3d (0.47 GB / 36); renders 1 entry; evidence 13 / 4.6 MB; imports 9 folders; archive/procedural-legacy; public 6 / 10.3 MB; unreal separate port | Absent except served html/manifest/roster at root | 0-6 refs each (Dec 13) | Mixed | One canonical model path; evidence/renders to storage with index; Unreal stays a separate port until its lane |
| Root game files | BANNON_v150.html 11.97 MB, src 8.48 MB, index.html 5.61 MB, 278 root entries incl. book texts and loose tools | BANNON_v150.html 9.54 MB, src 8.30 MB, index.html 9.54 MB, roster.json, manifest.json, 23 root entries | This is the shipped game | Built single-file game | Keep build check green once execution approval is relayed; boot 404s to zero |

## Ranked next wiring steps (impact first, sizes stated)

1. Arena boot/video proof + loud failure if arena load fails (arena fix
   already landed; proof is the missing half). Small, unblocks trust in
   every later visual claim.
2. Durable bodies delivery: manifest v2 + verified sync landed Dec 15
   (156/806 in git, 650 sync-from-source, sample re-sync proven; see
   docs/CHARACTERS_DURABLE_BODIES_AUDIENCE_2026-12-15.md). Still owed:
   roster_sweep re-measure + Dec 15 roster audit: 76/76 measured-working roster characters, 29/29 candidate proposals separate, RYUJI_TATSU + 2 code-absent names removed from the count,
   and a CDN/phone route decision if sync-on-device is not enough.
3. Audio play proof: 117 files landed Dec 15 (75c0631), 137 of 138 referenced files now present; prove entrance themes, bell, crowd, commentary actually play; source or drop dbz.m4a.
4. Retargeted animation: 0.41 GB / 219 converted clips, 0 refs. Highest
   animation payoff per byte because conversion is already done. (Lane running.)
5. Mocap gaps: bake done Dec 15 lane 2 (196/202, BODY_BLOCK + JUMPING_UP in);
   Mixamo batch 1 rows 1-13 baked+landed Dec 15 (bulk 66/102);
   Mixamo-download the remaining 36 bulk names (rows 14-49) -> bulk 102/102;
   DIVING_HEADBUTT_GABLE__RECV from 2K26 paired track; boot/video proof.
6. 2K19 packs: 2.05 GB / 1,220 files, 0 refs. Convert roster-wanted
   bodies/attires into assets/models/2k19 and register. (Lane running.)
7. Creator/customizer completeness: creation 2,122 files wired; customizer
   8 slot folders + customization/parts unproven. Slot-by-slot proof
   against the 2K26 creator standard, fill gaps from 2k19/alt-sources.
8. Alt-sources conversion programme: 27.52 GB / 32,576 raw files across
   Wrestling Empire, WWE 2K19/2K22, Fire Pro, Gang Beasts, Human Fall
   Flat, Overgrowth, Toribash, Trauma, Red Faction Guerrilla. Rank inside
   it: wrestling-empire + wwe2k19/wwe2k22 first (bodies/moves/arenas),
   then physics sources (toribash, gang-beasts, human-fall-flat,
   overgrowth) for the physics system, then the rest.
9. Physics proof: ropes/mat/apron and body self-collision measured, not
   claimed; pull the standard method from the physics sources above.
10. Arcade (5.80 GB) and lanes (6.13 GB) verdicts, then wire or archive
    with registry entries. Docs/lane-records (33.48 GB+) to storage +
    Drive/Terabox backup with an index; nothing deleted.

## What did not happen in this audit

No code cloned, run, built or tested (execution-risk hold). No large
binaries added anywhere. Old Bannon untouched. Audio/retargeted/2k19/mocap
landings not duplicated; those lanes own them.

## Expand D update — 2026-12-15 (counts move, % held pending play proof)

- VPW2 batch 4 landed: 96 paired clips / 48 moves
  (jumping_back_kneel_kick_f..push_leg alphabetical), VPW2
  160 -> 256/990 files, paired bases 80 -> 128/361, remaining
  734 files (233 paired bases + 268 unpaired).
  clips_available.json 2,577 names. Detail:
  docs/VPW2_BATCH4_2026-12-15.md. Alt-sources % unchanged
  until boot/play proof and moveset equipping.
- Prop textures: YOBJ sub-object param decode landed
  (param record name + type 0x000F0018 + texture-table index;
  controls 0090/0091 match landed embeds). The 6 multi-set
  props batch 3 left (2049, 2636 x2, 2818 x3) are textured
  per submesh: props 35/42 -> 41/42. Remaining 9012 (PAC
  ships no DDS; wants glasses/glasses_n from the Toni ch PAC)
  and ch textures 0/7. Detail:
  docs/PROP_TEXTURES_MULTISET_2026-12-15.md. 2K19 packs %
  unchanged until entrance wiring/play proof.
- pac/ch fetch attempted: code search across all 204 mhvnsnt
  repos 0 hits; entrance-full and alt-sources essential pack
  have no pac/ch; only modded (non-retail) ch10002 found
  posted, not substituted. Exact need: retail
  pac/ch/ch10002.pac + tx10002.pac + ch10102.pac from the
  owner's WWE 2K19 install/Steam depot, then one embed pass
  closes ch 0/7 and 9012. Detail in the prop doc above.
- Drive backup prep landed: hash manifests (path+size+git
  blob SHA per file) for lanes (210 files / 6.13 GB), arcade
  (25,039 / 5.80 GB) and alt-sources (32,576 / 27.52 GB) in
  docs/backup/, plus the lanes proof batch's in-tree
  MANIFEST.tsv/PIECES.sha256 fetched byte-exact and verified
  53/53 pieces in tree. Connector status rechecked: Drive
  not connected; one owner tap on the connect link starts
  the proof-batch upload. No backup claim until a receipt
  with passed hash check exists. Detail:
  docs/DRIVE_BACKUP_PREP_2026-12-15.md. Docs/records/backup
  % unchanged.
