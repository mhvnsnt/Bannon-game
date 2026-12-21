# Full-library wiring lane — 2026-12-21

Base: origin/main `2bddc25` (Tekken lane). Additive only, zero deletions.
Method: exact census from the origin/main git tree (19,067 blobs) plus landed
text indexes. File-given names only. No clip internals decoded, no retarget
guessed, no faked clips. Playable rule: Godot match playable only where an
exact pair AND a file-proven bone map to the Bannon rig exist in landed
records; otherwise registry-wired with `playable=false` and the blocker named.

Wired this lane: `assets/data/full-library-wiring/registry.json` (all banks),
`pairs-vpw2.json` (176 exact VPW2 P1/P2 pairs with paths/bytes/blob SHAs),
`pairs-aki-nomercy.json` (25 AKI exact receiver pairs, 18 singles, NM batch
236 paired / 24 single bases), `audio-toribash.json` (82 wav + 27 prop GLB).

## Per-bank census (tree paths / key counts / status)

| Bank | Paths | Key counts | Status |
|---|---:|---|---|
| WWE 2K26 | 6,669 | clips-animit 5,801 files, pairs-animit 216 files | already wired into match (exact pairs) |
| TEKKEN 7 | 136 | 2,787 moves decoded, 0 errors | registry wired; playable BLOCKED, no T7->Bannon bone map |
| VPW2 | 393 | 352 clips = 176/176 exact P1/P2 pairs, 3 model GLB, 31 face-paint PNG | pairs manifest wired; Godot playable BLOCKED, no landed bone-map proof, match does not reference VPW2 |
| WWF No Mercy / AKI | 1,613 | AKI 68 clip files (25 exact pairs + 18 singles), NM batch 499 entries / 260 bases (236 paired, 24 single), already-wired 46, verified-map 112 ids | registry wired; Godot playable BLOCKED (see defects) |
| Toribash | 111 | 82 wav, 27 prop GLB | audio/prop manifest wired; no joint-drive clips held |
| Gang Beasts | 2 | census JSON only | BLOCKED, parameters not in tree, ESTIMATE labels stand |
| Human Fall Flat | 2 | catalogue + debugshortcuts | BLOCKED, physics not extracted |
| Overgrowth | 3 | anim-code zip + READMEs | held, not wired, clips unverified |
| Def Jam | 6 | 676 WAZA tokens (91 code / 585 word, 80 library match) | index only; tokens are not move names, no clips |
| WMXIX | 22 | registry 1,905 clips (1,900 ok, 5 stub), 870 motions, 0 assigned names, skeleton 70 bones | registry held; playable BLOCKED, no clip files / retarget proof |
| WWE 2K23 | 5 | 3 GLB under assets/models/2k23/ | models held, not wired, rig unproven in text |
| WWE 2K19 / 2K22 / 2K25 / 2K24 | 235 / 27 / 2 / 1 | — | census only this lane |
| Wrestling Empire | 1,435 | 393 known move ids (Dec 21) | already wired tables |
| Fire Pro | 129 | — | census only this lane |

## Defects named, not hidden

- `clips_available.json` count 2,692 vs 2,193 clip files in tree: the 499
  NM_* names have no file under `assets/moves/clips/` in this repo (its own
  note: CDN fallback only). Index/tree mismatch stands until NM clip files land.
- AKI 18 singles have no `__RECV` mate; NM batch 24 single bases have no mate.
  Neither paired by guessing.
- WMXIX 5 stub clips; 0/1,905 assigned move names.
- Tekken 7: 122 inline rows blocked, stages 0 held.
- Zero-byte check PASS: VPW2/AKI/T7 clips and Toribash wav all non-zero.

## Gate

Pair completeness VPW2 176/176, AKI receiver mates 25/25, additive-only,
zero deletions. Cleanliness/contact/facing/handcuff gate NOT RUN: no new
playable clip is wired this lane, so no playable claim is made and no proof
video is presented. That gate must pass, eye-checked, before any of these
banks is called playable in the Godot match. Existing match clips untouched
(Iron Knuckle Punch / Chokeslam / collar-elbow tie-up unchanged).

## Next exact steps (ranked)

1. Land NM clip files (499 names) into the repo or strike them from
   clips_available; then AKI/NM bone-map proof vs the match rig, gate, proof.
2. VPW2 bone-map proof for the 176 pairs (one pair first, gate, then batch).
3. Tekken 7 bone map (already the named blocker in its registry).
4. WMXIX clip files + move-name assignment from file evidence only.
