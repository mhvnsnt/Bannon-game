# Retargeted + 2K19 packs audit — 2026-12-15

Lane: Bannon 100% (owner lifted pause 2026-12-15). Method: GitHub API
read-only tree crawl of old `mhvnsnt/Bannon` (archive, untouched) and
`mhvnsnt/Bannon-game` main `ca4c48f`, plus plain-text grep of the shipped
`index.html` (9,535,932 B) and `BANNON_v150.src.html` (8,302,222 B) fetched
as text. No repo code was cloned, run, built or tested (execution-risk hold).

## Headline numbers (denominators stated)

| Tree | Files | Bytes | In Bannon-game | Wired in shipped HTML |
|---|---|---|---|---|
| old `assets/2k19-packs` | 1,220 | 2,045,941,219 (2.046 GB) | 0 files (dir absent) | 0 refs |
| old `assets/retargeted-2k26rig` | 219 | 406,004,364 (0.406 GB) | 0 files (dir absent) | 0 refs |
| old `assets/reference/wwe2k19` | 239 | 145,202,102 (0.145 GB) | 3 files / 11,581,472 B | arena presets only, partly 404 (below) |

Honest wired % for this lane: **0%** of 2k19-packs and retargeted material
is in the slim repo or referenced by the shipped game. The only live 2K19
reference material is 2 of 8 converted arena GLBs + `texmap.json`, and
3 of the 4 wired 2K19 arena presets point at GLBs that are not in
Bannon-game (they will 404 / fall back today).

## 1. `assets/2k19-packs` (old Bannon) — raw PAC containers, not game-ready

1,220 files: 1,172 `.pac` (1,179.6 MB), 36 archive chunks `.partNN`
(865.7 MB), 3 `.sha256`, 3 `.md`, 4 `.txt`, 2 `.bak`. Zero FBX/GLB/clips/JSON.
Unique PAC content: 985 distinct blob SHAs, 941.4 MB (the rest is duplication).

- `entrance-full/` — 924 files, 754.1 MB, **920 PACs**. Ported-entrance mod
  pack for WWE 2K19 itself (its `INSTRUCTIONS.txt`: copy `pac/` + `mods/`
  into the WWE2K19 folder, regenerate `chunk0.def`). Breakdown:
  `pac/evt` 475 files/483.2 MB (443 named entrance PACs e.g.
  `00136_JohnCena2k15ENT.pac`, plus `evt/effect` 280 files/5.6 MB and
  `evt/light`), `pac/particle` 57/146.9 MB, `pac/prop` 43/91.9 MB,
  `pac/gimmick` 54/7.8 MB, `pac/mov/ss_ramp` 8/3.9 MB (voice/speech),
  `pac/audio` 2/3.8 MB, `pac/menu` 2, `mods/SuperString` string_win.pac
  11.0 MB (~140 added entrance names).
- `entrance/` — 188 files, 237.7 MB, 186 PACs. Strict subset of
  entrance-full: all 184 first-crawl names overlap, 183 byte-identical.
  **Do not land both; entrance-full supersedes it.**
- `moves/` — 66 files, 188.4 MB, **66 PACs**, all under
  `moves-extracted/pac/`: `ingame/motion` 34 PACs/165.2 MB
  (`16_mpc`…`60_mpc` + matching `_param` — the move/animation banks),
  `ingame` root 8 param/script PACs, `audio` 20, `root` 4 createmode PACs.
- Root archive chunks (duplicates of the extracted trees, for transport):
  `entrance-orig.zip` 23 parts/567,318,331 B,
  `wwe2k19-entrance-pack.tar.gz` 8 parts/175.1 MB,
  `wwe2k19-moves-pack.tar.gz` 5 parts/123,317,410 B, each with
  `.PIECES.sha256` + `.REASSEMBLY.md`. **Landing these into Bannon-game
  would duplicate ~866 MB already represented by the extracted PACs.**

Systems fed: entrances (evt/particle/prop/gimmick/audio), moves/animation
banks (ingame/motion mpc+param), create-mode + string tables. Conversion
state: **raw Yuke's PAC containers — nothing here loads in a browser.**
Route (already proven in-repo, see reference tree): `pac_unpack.py`
(WrestleMINUS HSPC/SHDC/ZLIB/OODL/BPE port; recorded result: moves pack
66 PACs -> 217,901 files, entrance pack 920 PACs -> 22,069 files, 0 errors)
-> YOBJ models via `yobj_to_gltf.py` v2 -> GLB; motion `.bin` via YANM
decode (`yanm_to_gltf.py`; partial: Part A rotations, root motion + knee
decode open per `glb/README.md`). Blender is not on PATH on this VM;
FBX->GLB is not the route here (no FBX in either tree).

## 2. `assets/retargeted-2k26rig` (old Bannon) — finished GLBs, chunked

219 files: 194 chunks (401.1 MB) + 15 render PNGs (4.9 MB) + 5 reports +
5 reassembly notes. Five Bannon bodies already retargeted onto the 2K26
universal rig (175 joints, A-pose bind, rest-pose delta <= 5.5e-6 m,
pose-tested; per-model `*_report.json`):

| Model | Chunks | GLB bytes | Mapped/derived bones | Defects |
|---|---|---|---|---|
| cain_elias | 45 | 92,437,688 | 49/126 | 1 thumb (derived) |
| cornerstone | 52 | 108,638,156 | 56/119 | 0 |
| kinpo | 41 | 85,261,812 | 49/126 | 0 |
| michiko | 51 | 106,005,444 | 46/129 | 10 finger (derived) |
| titan | 5 | 8,737,872 | 52/123 | 0 |

Chunks are <=2 MiB because the Git Data API transport 413s above ~3.5 MB
escaped (per `cain_elias_REASSEMBLY.md`, which also pins the reassembled
SHA-256). Conversion state: **done — usable as-is once reassembled**
(`cat <model>_2k26rig.glb.part* > <model>_2k26rig.glb`). Caveats: 85-109 MB
per body is far above the shipped `assets/characters/<name>/<name>_attire01.glb`
the HTML loads today (the 5 names load from `assets/characters/`, 0 refs
to `_2k26rig`), so wiring needs a size/LOD pass (texture downscale /
Draco / meshopt) or on-demand loading, plus in-game pose proof. Titan
(8.7 MB) is the only one shippable at current size.

## 3. `assets/reference/wwe2k19` — converted subset, partly landed, partly 404

Old Bannon: 239 files/145.2 MB — 57 GLB (55.7 MB: 8 arena, 7 ch incl.
1 YANM-animated validation GLB, 42 entrance props), 103 texture files
(102 PNG + texmap.json, 11.3 MB), 6 YOBJ + 25 motion `.bin` + 1 `.onet`
(extracted ch10002/ch10102), 5 CNPC + 5 CNCT CAW parts, indexes
(`INDEX.csv` 1,673 rows; 597 DDS + 1,000 motion bins indexed-only).
Bannon-game holds exactly 3 of these, byte-identical blob SHAs:
`glb/arenas/arfloor00062.glb`, `glb/arenas/arstadium00029.glb`,
`textures/texmap.json`.

Shipped HTML wires 4 presets (`RAW_2K`, `SMACKDOWN_2K`, `WRESTLEMANIA_2K`,
`NXT_2K`) over 7 arena GLBs, but only 2 are in the repo. Missing (in old
Bannon, byte-exact landing candidates, 29.9 MB total):
`arstadium00022.glb` 7,893,124, `arstadium00011.glb` 1,508,824,
`arentrance00105.glb` 7,572,192, `arentrance00018.glb` 3,005,856,
`arceilinglight00007.glb` 9,874,120 (+ `arledapron05.glb` 58,116 and the
8 `*.stats.json`). Also missing: all 102 texture PNGs the texmap points
at (11.2 MB) — presets currently run on the PBR fallback. So today only
RAW_2K can fully load; the other three presets are wired-but-broken,
same failure shape as the Dec 15 arena-default 404.

HTML grep (both shipped files, identical counts): `2k19-packs` 0,
`retargeted-2k26rig` 0, `entrance-full` 0, `_2k26rig` 0,
`reference/wwe2k19` 3, `arfloor00062` 22, `arstadium00029` 17, real
`.pac` file refs 0 (2 comment mentions). `assets/asset-manifest.json`:
0 refs to either tree (its 114 `2k19` hits are `assets/models/2k19/*`
character GLBs, a different, already-landed set). GitHub code search
returned 0 with `incomplete_results: true` for both repos — not relied on;
the HTML/manifest grep above is the evidence.

## Landing plan

Binary subsets land byte-exact by blob SHA from old Bannon (arena lane
`ca4c48f` and audio lane proved the API route); this audit doc lands as
one API commit. Exact batches, all < 300 MB, in order:

1. **Fix wired-but-404 presets (~41 MB):** 5 missing arena GLBs +
   `arledapron05.glb` + 8 stats.json + arena README, and 102 texture
   PNGs, into the same `assets/reference/wwe2k19/` paths. Verify blob
   SHAs match old Bannon; boot-check all 4 presets, zero arena 404s.
2. **Converted reference GLBs (~14.3 MB):** `glb/props/` 42 GLBs
   (7.3 MB, entrance props) + `glb/ch/` 7 GLBs (7.0 MB) + `glb/README.md`.
   Wire props into entrances; ch GLBs are reference/validation only.
3. **Retargeted pilot (8.7 MB):** reassemble + land `titan_2k26rig.glb`
   whole, swap titan's load path behind a flag, video pose proof vs the
   current attire01. Then size-pass (Draco/meshopt + texture cap) the
   other four (85-109 MB each) before landing; do not land 401 MB of
   chunks into the slim repo.
4. **2K19 packs — convert, don't copy (941 MB unique PAC):** run
   `pac_unpack.py` on `moves` 66 PACs first (move banks feed gameplay),
   YANM-decode to clips, land clips + index only. Entrances second:
   evt PACs -> YANM clips + prop GLBs (42 already converted), particle/
   gimmick last. Never land `entrance/` (subset) or the 866 MB root
   archive chunks; old Bannon stays the archive of record.

## Ranked next steps

1. Land batch 1 (41 MB) — three shipped presets stop 404ing; smallest
   change, immediate playable proof.
2. Titan retargeted pilot + size pass — proves the 2K26-rig bodies in
   game before committing 401 MB.
3. Moves-pack YANM conversion lane — biggest gameplay unlock (34 motion
   banks), toolchain already proven, decode gaps named above.
4. Entrance evt conversion + props wiring (batch 2 first).
5. Reference remainder (YOBJ/bin/CNPC/indexes, ~80 MB) — land indexes
   and CAW parts; raw YOBJ/bin stay archived once GLB/clips exist.
