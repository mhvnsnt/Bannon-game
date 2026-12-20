# Bannon integrate lane B (2026-12-20)

Owner plain yes Dec 20 00:54 CST: run Bannon code in all three clones.
This clone: `~/workspace/bannon-integrate-dec20b`, narrow sparse
(tools/godot-proof + named clip files only), generated assets reused
read-only from sibling clones, local commit only, no push.

## Wired

- Getup exact: motion 70 `894EAF0D30FA0421` (202f), hips rise
  measured 0.847 m in both getups (Viper, then Bannon).
- Pin cover exact motion 153: defender `80268E4645E7F7FB` (Lane B)
  + attacker `8026924645E7FEC7`. Lane B attacker `803B134645F98304`
  measured toe y -0.518 in the Godot rig (shin through mat, also
  `803B144645F984B7` -0.518; `8026884645E7EDC9` toe -0.065 but spine
  stretch 0.9687). Wired cover: toe -0.035, stretch 0.9781. Defect
  named, not hidden. Rolling Pin substitute removed.
- Referee count candidate `803B164645F9881D` motion 153: rendered
  and eye-checked. Verdict: kneeling referee count posture beside
  the pin (hips median 0.609, head 1.17), static 91f hold, wrist
  travel 0.025 m — no slap motion in the clip; count numbers are
  HUD. Referee shin/toe dip below mat in this rig (toe -0.462,
  hidden by mat at broadcast angle) — named defect. No exact slap
  clip identified in the bank (named referee clips: Reach -
  Referee 4912 only, decoded).
- Viper attacker variant: same exact paired clips, roles swapped,
  shared-space pair mirrored (node x/yaw flipped) so entry blends
  never cross bodies; +0.28 attacker offset for rig rest-hips delta
  (pelvis sep was 0.04 m unmirrored). AI Viper strikes/grapples/
  chokeslams as attacker, pins down low-HP Bannon; demo shows
  Viper chokeslam -> Bannon down -> exact Bannon getup.
- Crowd 64 + referee_00_2019 + announcer table from visuals lane
  now load in the playable match (was hidden referee / HUD count).

## Flow / gate

Bell -> free -> punch -> free -> collar-elbow grapple -> free ->
Bannon chokeslam -> down -> getup -> free -> Viper chokeslam ->
down -> getup -> free -> Bannon chokeslam -> down -> pin cover ->
referee count 1-2-3 -> win -> rematch -> bell.

Match gate PASS, 1693 frames: stretch [0.9781, 1.0015],
jump 0.6134 m, rot 57.05 deg, toeY -0.0519, sepMin 0.2146,
cuffRuns [0,0], contact punch 0.1909 / grapple 0.1566 /
throw 0.0443, throwHipsMax 1.8268, getup rise [0.847, 0.847],
pin hips median 0.555, pin sep median 0.301, referee count hips
0.609, crowd in frame median 32. Thresholds unweakened; gate
extended for getup/pin/referee/crowd/Viper damage.

Proof: `~/workspace/bannon/bannon-integrate-b-proof.mp4`
(5 segment renders concatenated; full render OOM/quota risk).
Gate JSON: `~/workspace/bannon/integrate-b-gate.json`.

## Known defects

- Referee count clip is a static kneel hold, no slap; shin dip.
- Arena shell textures not held (94 flat, visuals lane gate).
- AI is simple by design; Viper offence cycle strike/grapple/throw.
