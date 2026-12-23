# Lane AU report — 145 re-audit + 2K18 pack decode

Changed 23/145 names (unnumbered-base flaw):

- OLDANIM_027: Chick Kick 1 (2K17) -> Chick Kick 2 (2K17) (Chick Kick)
- OLDANIM_029: Backbreaker Drop 1 (2K18) -> Backbreaker Drop 2 (2K18) (Backbreaker Drop)
- OLDANIM_041: Saving Grace 1 (pre-2K18) -> Saving Grace 2 (pre-2K18) (Saving Grace)
- OLDANIM_046: Stinkface 1 (2K15) -> Stinkface 2 (2K15) (2K26 Stinkface)
- OLDANIM_047: Drive-by Kick 1 (2K15) -> Drive-by Kick 2 (2K15) (2K26 'Reversal - MVP's Drive-By Kick' implies base 1)
- OLDANIM_048: Spike Piledriver 1 (2K15) -> Spike Piledriver 2 (2K15) (Spike Piledriver)
- OLDANIM_060: Five Star Frog Splash 1 (2K17) -> Five Star Frog Splash 2 (2K17) (Five Star Frog Splash)
- OLDANIM_062: Springboard Knee Strike 1 (2K18) -> Springboard Knee Strike 2 (2K18) (Springboard Knee Strike)
- OLDANIM_064: W.M.D 1 (2K15-18) -> W.M.D 2 (2K15-18) (W.M.D)
- OLDANIM_066: Body Punches & Uppercut 1 (2K18) -> Body Punches & Uppercut 2 (2K18) (Body Punches & Uppercut)
- OLDANIM_067: Half Hatch Knee Strikes 1 (2K18) -> Half Hatch Knee Strikes 2 (2K18) (Half Hatch Knee Strikes)
- OLDANIM_068: Headbutt to Shoulder 1 (2K18/2K15) -> Headbutt to Shoulder 2 (2K18/2K15) (Headbutt to Shoulder)
- OLDANIM_075: Blockbuster 1 (2K15) -> Blockbuster 2 (2K15) (2K26 Blockbuster)
- OLDANIM_095: Seated Clothesline 1 (2K16) -> Seated Clothesline 2 (2K16) (Seated Clothesline)
- OLDANIM_101: Gory Neckbreaker 1 (2K18) -> Gory Neckbreaker 2 (2K18) (Gory Neckbreaker)
- OLDANIM_107: Poison Mist 1-3 (2K18) -> Poison Mist 2-4 (2K18) (2K26 Poison Mist)
- OLDANIM_114: Whisper in the Wind 1 (2K18) -> Whisper in the Wind 2 (2K18) (Whisper in the Wind)
- OLDANIM_116: Clothesline from Hell 1 (2K15-18) -> Clothesline from Hell 2 (2K15-18) (2K26 Clothesline From Hell)
- OLDANIM_129: Spin Cycle 1 (2K16) -> Spin Cycle 2 (2K16) (Spin Cycle)
- OLDANIM_131: Atomic Drop/Big Boot Combo 1 (2K18) -> Atomic Drop/Big Boot Combo 2 (2K18) (Atomic Drop/Big Boot Combo)
- OLDANIM_133: Playmaker 1 (2K15 hidden) -> Playmaker 2 (2K15 hidden) (Playmaker)
- OLDANIM_135: Pumphandle Fallaway Slam 1 (2K15 hidden) -> Pumphandle Fallaway Slam 2 (2K15 hidden) (Pumphandle Fallaway Slam)
- OLDANIM_136: Dragon Whip 1 (2K15 hidden) -> Dragon Whip 2 (2K15 hidden) (2K26 'Dragon Whip Reversal' implies base 1)

AS-94 knock-on changed 3/94:

- MODPACK_030: Backbreaker Drop 2 (2K19 pack) -> Backbreaker Drop 3 (2K19 pack)
- MODPACK_058: Inverted Scoopslam 1 (2K20 DLC) -> Inverted Scoopslam 2 (2K20 DLC)
- MODPACK_061: Russian Legsweep 2 (2K20 DLC) -> Russian Legsweep 5 (2K20 DLC)

## Downloaded 2K18 pack decoded locally
- zip sha256 33345eca…e9e, 27 pac files, HSPC/SHDC containers
- createmode.pac: 4342 name->motion_id records (id u32 at name-48)
- NN_mpc banks: 5520 clip entries (NNxxxNNxxx_def), payload sha256 in registry
- NN_param ZLIB0: 33_param.pac 3564/3564, 37_param.pac 1878/1878, 40_param.pac 1628/1628, 42_param.pac 2544/2544, 45_param.pac 4864/4864, 50_param.pac 6896/6897, 51_param.pac 2170/2170, 55_param.pac 1720/1720, 56_param.pac 1734/1734, 58_param.pac 5442/5442, 59_param.pac 3072/3072, 60_param.pac 642/642, mot_param_patch_p30.pac 710/710, motion_param_pcdb.pac 6/6
- 145 old moves with clip held locally from pack: 94/145 (exact original-name match in createmode + clip id present in mpc bank)
- Pack binaries stay local only, not in public repo; registry = id/bank/hash metadata.
- Gate: 145+94 unique displays, 0 base+number collisions vs 2K26 (unnumbered=1).

— Muse Cape (lane AU)
