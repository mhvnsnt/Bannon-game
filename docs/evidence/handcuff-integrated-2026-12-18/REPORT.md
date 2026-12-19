# Handcuff integration — five lanes + armfix-universal (2026-12-18/19)

Integration tip ec914114 + harness waits e99b445 + merge origin/main
bf52cf6 (arm60 additive 27857009 + re-dispatch d38991c, AGENT_COMMS union,
all fixes kept, deletions vs main: none). ANIMFIX v1.9.2 = endo 1.9 +
armfix-universal 1.8.3 ghost/writer-order + limb-guard uncuff.
Build --check UP TO DATE 145776 lines/38 modules; parity md5 identical
BANNON_v150.html=index.html=public/index.html; gate union self-test
35/35 PASS (re-run Dec 19).

## Lane numbers
- ARM a518790/2af8fc9: TNORM universal + 60Hz gate v2 (pelvis-plane
  handcuff/cross/twist/ghost, no % allowances, fail-closed). FK60
  handcuff idle 272/281->0, walk 5/60->0, jog 35/59->0, run 19/38->0,
  strafe 11/32->0, stance 45/138->0 both bodies; weight/chain audit
  wrong-side 0 (no L/R swap).
- ENDO 6a8ecec: registry 2,479 (paired 1,450 / singles 1,029),
  gate-pass 2,336, wireable-now 1,755, clip-missing 573, gate-fail 143;
  source-exact gate + exact pairing + physics variance stacked on
  Bannon models; procedural bodies/ring NOT imported.
- CROWD/MAT 8b8cb60: 550/550 dressed instances, mat tint 0.75->0.32,
  normal cap 0.15, NO-PROC PASS in lane proof.
- PERF 15ec2db: crowd dirty-bank uploads, static banks, tron 20Hz,
  alloc hoist; tier census byte-identical quality (SwiftShader fps not
  claimable, see perf-tiers SUMMARY).
- MESHOPT/RECOVER b1fce0e+355a236: stumble/down traps fixed (poise
  regen 8->26/s, collapse cap 1.8->1.45s, restNeed 1.3->1.0, LB-rise
  gate), opposite-limb weight-leak cap KING_TYRANT 22.5%/STAR 14.7%.

## Bank difference (exact, Dec 18)
Bannon clips-animit 5,801; move-bank 14,999 bound 1,039/14,999;
M-Endorphin registry 2,479, wireable 1,755; shared source clips 3,009;
M-Endorphin clips missing from Bannon 875; archive extraction 0/7,224
shared gap. Detail docs/ENDORPHIN_PULL_OVER_2026-12-18.md.

## Integrated proof — DEFECT NAMED, video owed
tools/harness/selfaudit_proof.cjs run 11 attempts Dec 19 (640x360 and
480x270/960x540, HEAP 384-768, BLOCK_AUDIENCE/BLOCK_TEXTURES leaner
routes, extended arena/no-proc waits e99b445). Run 4: NO-PROCEDURAL
GATE PASS [] at 316.3s, arenaReady true, then PAGE-CRASH/OOM at warmup
render. Other runs OOM (exit 4) or arena-parse starved under sibling
VM load (load avg 23-33, avail RAM <1.5GB; Blender/python siblings
3.5GB+). No integrated video/tile produced; NOT claimed. Lane proofs
stand (crowd 550/550, FK60 zeros, gate 35/35). Re-run on quieter VM:
OUT_DIR=proof-integrated ARENA_WAIT_MS=900000 NOPROC_WAIT_MS=900000
node tools/harness/selfaudit_proof.cjs, then tile eye-check arms/
crowd/mat/lockup/lift/throw/recover, copy to
~/workspace/bannon/bannon-handcuff-integrated-proof.mp4 (+tile).

## Ranked next
1. Integrated proof video+tile re-run (quiet VM), eye-check, owner verdict.
2. Wire 1,755 wireable registry entries into move bank (bound 1,039->).
3. Fetch 875 missing clips + 7,224 archive extraction (Oracle offline).
4. Helper/RBF pose-drive (H_Bicep/H_Delt/H_Pec zero tracks) retail way.
5. Realtime FPS on real device; roster-wide universal clean sweep.
