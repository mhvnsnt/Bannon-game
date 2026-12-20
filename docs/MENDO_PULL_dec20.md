# M-Endorphin physics/moves -> Bannon (Dec 20, 2026)

Owner yes Dec 20: run Bannon code in all three clones incl.
`~/workspace/bannon-physics-dec20`; build M-Endorphin physics into Bannon,
gates/proof, no push to main until verified. Direction law: everything
M-Endorphin that fixes/corrects animations crosses to Bannon and stacks on
Bannon models; Bannon characters NEVER into M-Endorphin; M-Endorphin
procedural bodies/ring NEVER into Bannon. Source-exact first, physics
variants on top, never canned. Models stay clean every animation
(bind/source baseline gate in `BANNON_MENDO_VARIANTS.cleanGate`).

## Modules landed
- `src/modules/BANNON_MENDO_REGISTRY.js` — 2,479 registry (paired 1,450 /
  singles 1,029, gate pass 2,336 / fail 143), a/d overlay corrections,
  facing gate, quarantine, clip/guide resolution, wireable count.
- `src/modules/BANNON_MENDO_VARIANTS.js` — ground-hit branches (source
  first, CREATED labelled), velocity variants, kip-up resilient-only,
  earned yaw/slide, clean-model gate.
- `src/modules/BANNON_MENDO_REVERSALS.js` — interrupt windows
  approach/entry/lift/committed, roles from outcome (90 named, 83 gate-pass).
- `src/modules/BANNON_MENDO_TIRED.js` — tired selection; tired WITHOUT pin
  unless proven tired-pin branch (census 0 proven). Pedigree 2 444f->418f,
  SCM2 182f->315f (pelvis FAIL kept named).
- `src/modules/BANNON_MENDO_SURFACES.js` — mat/apron/floor/concrete/post/
  ropes/table/steps friction+restitution (ESTIMATES), geometric zoning,
  impact/footstep sound triggers (SYNTHESIS), earned yaw `r x J`.
- `assets/moves/2k26/mendo-pull-manifest.json` — every count, correction,
  quarantine key, pack hash. `assets/moves/2k26/endorphin-guides/mendo-missing/`
  — guide packs wiring the 875 missing hashes.
- Gate: `node proof/mendo-dec20/mendo_gate.cjs` · Proof:
  `proof/mendo-dec20/mendo_two_delivery_proof.mp4` + telemetry JSON.

## Counts before / after
- Registry hashes 3,884 = 3,009 present in clips-animit + 875 missing.
  Guide pack covers 875/875 missing (611 entries; facing-rebuilt version
  used where held; a/d-swapped entries corrected in-pack). Guides hold
  joint positions, clips-animit holds rotations — wiring guides directly
  is lossless; converting would fabricate rotations, so it is not done.
- Wireable gate-pass rows 1,755/2,479 -> 2,315/2,479 gate-verified
  (2,328 with clips/guides present, minus 13 facing-quarantined gate-pass
  rows; 143 gate-fail + 8 unknown stay quarantined, clip_missing 0).
- Move-bank bound_file 1,039/14,999 was Dec 17 stale. Recomputed Dec 20
  floor (stored bound OR known hash now in clips-animit tree of 5,801):
  1,542/14,999 (manifest `movebank_bound_file_recomputed_dec20`). Dec 19 anim26
  bundles are not in the move-bank known-hash lists, so this is a floor,
  not play proof. Extraction 0/7,224 archive motions remains a separate wave.
- a/d swapped 493/1,450 file-side (495 verdict incl. outcome): corrected
  via overlay; ambiguous/probable left unswapped, roles from outcome.
- Facing: recorded 544/1,450 fail -> 520 rebuilt + 24 quarantined;
  standing defender face>90 306/1,003 -> 65/983 (63 source side/behind
  evidence, 2 quarantined). Quarantine keys in manifest, gate-enforced.

## Estimates / ours (labelled, never file-given)
Surface mu/restitution, audio triggers, stamina/reversal thresholds and
velocity scaling are ours — no retail 2K26 values for these are held.
