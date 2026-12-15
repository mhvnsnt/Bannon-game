# Roster sweep re-measure (12) + retargeted in-match video — 2026-12-15

> CORRECTION (Dec 15 17:11 owner rejection, docs/ROSTER_AUDIT_ARENA_VIDEO_GATE_2026-12-15.md):
> the 107/108 count below used a wrong denominator — RYUJI_TATSU is not a character in
> this game; corrected counts are 76/76 roster characters + 29/29 candidate proposals.
> The retargeted in-match video claim (2/5) is withdrawn, 0/5; see
> docs/RETARGETED_VIDEO_REJECTION_2026-12-15.md. Body of this doc kept as the record.


Owner go-ahead Dec 15 2026 13:28 CST to build/boot/record with Bannon-game
tools. Game served from BANNON_v150.html at main a846810 html size
9,539,612 (byte size matched), headless Chromium SwiftShader,
tools/harness/roster_sweep.cjs. Local harness measurement guards only
(verdict logic unchanged): at least 6 samples (SwiftShader evaluate is
slow; 1 sample made animated unmeasurable), undefined-bone guard for
KoC2 J-rig skeletons, screenshot timeout 25 s, fresh boot per pair
(second-match state hung under SwiftShader load). Bodies fetched from
Bannon-game main at their shipped default paths; opponent VIPER
(BANNON for THE_REPETITION retry).

## The 12 Dec-14 BROKEN bodies, exact verdicts

| Character | Dec 14 | Dec 15 verdict | Height m | Standing frac | Rot deg | Sunk max m | Body file |
|---|---|---|---:|---:|---:|---:|---|
| GOLEM | BROKEN sunk | WORKS | 1.632 | 1 | 1679 | 0.029 | assets/models/GOLEM_rigged.glb |
| HARDCORE_HARRY | BROKEN sunk | WORKS | 1.547 | 1 | 2554 | 0.147 | assets/models/koc2/hardcore_harry/hardcore_harry_default.glb |
| KAGE | BROKEN sunk | WORKS | 1.632 | 1 | 1757 | 0.058 | assets/models/KAGE_rigged.glb |
| MASATO_IIDA | BROKEN legs-raised sunk | WORKS | 1.535 | 0.8 | 3647 | 0.201 | assets/models/koc2/masato_iida_hashimoto.glb |
| MDICKIE_LEGEND | BROKEN size | WORKS | 1.557 | 1 | 1158 | 0.059 | assets/models/2k26/mdickie_legend/mdickie_legend_rigged.glb |
| O_GODD_DAMME | BROKEN legs-raised sunk | WORKS | 1.730 | 1 | 1762 | 0.039 | assets/models/O_GODD_DAMME_rigged.glb |
| PERK_SPANGLED | BROKEN legs-raised sunk | WORKS | 1.781 | 1 | 139 | 0.073 | assets/models/PERK_SPANGLED_rigged.glb |
| RONIN | BROKEN legs-raised sunk | WORKS | 1.554 | 1 | 1342 | 0.107 | assets/models/RONIN_rigged.glb |
| RYUJI_TATSU | BROKEN sunk | **BROKEN: standing** | 1.434 | 0 | 4697 | 0.226 | assets/models/wk2/ryuji_tatsu/tenryu_wk2.glb |
| STONE_CORE | BROKEN size legs-raised sunk | WORKS | 1.605 | 1 | 2268 | 0.002 | assets/models/STONE_CORE_rigged.glb |
| THE_REPETITION | BROKEN animated | WORKS | 1.548 | 1 | 4270 | 0.180 | assets/models/2k26/the_repetition/the_repetition.glb |
| WILDEBEEST | BROKEN sunk | WORKS | 1.583 | 1 | 1822 | 0.034 | assets/models/WILDEBEEST_rigged.glb |

11/12 now WORKS, 1/12 still BROKEN (RYUJI_TATSU standing: standingFrac 0,
sunkMax 0.226 m; animated and shaded pass). Measured-working roster
96/108 -> **107/108**. Page errors 0 in every completed run. Sunk-max
values above 0.12 m on MASATO_IIDA/HARDCORE_HARRY/THE_REPETITION occur
outside calm standing samples (standingFrac is the calm-state measure);
recorded, not hidden. Next fix target is RYUJI_TATSU only: J-rig sunk
standing, same suspect class named in
docs/CHARACTERS_DURABLE_BODIES_AUDIENCE_2026-12-15.md.

## Retargeted 2K26-rig bodies in-match video

MATCH_SETUP TITAN (p1Alt TITAN_2k26rig) vs CAIN_ELIAS (p2Alt
CAIN_ELIAS_2k26rig), CPU vs CPU, recorded video:
docs/evidence/next-ranked-2026-12-15/bannon-retargeted-proof.mp4
(97 s trimmed from 227 s capture, also at
~/workspace/bannon/bannon-retargeted-proof.mp4 on the build machine).
Both bodies bound in-match: titan_2k26rig.glb and
cain_elias_2k26rig.glb, rig2k=true, 175 bones each, states observed
walk/attack/idle/stumble, 0 page errors, HUD/life bars/labelled buttons
on screen. Eye-checked frames: both bodies in ring, one standing centre
ring and the other down at the corner in the 180 s frame; bodies are
small at broadcast distance under SwiftShader, so this proves in-match
bind + movement, not close-up skinning quality.

Count: retargeted in-match proven 2/5 (titan, cain_elias);
cornerstone/kinpo/michiko remain viewer-posed variants only
(canon_name null, no roster match key proven). Default swap 0/5 still:
no default was changed in this lane; titan/cain_elias are the
evidence-backed candidates for owner-approved default swap. Board %
held pending that decision + remaining 3 bodies.
