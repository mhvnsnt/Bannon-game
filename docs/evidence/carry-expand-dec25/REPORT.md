# Carry expand: cradle + AI cage/carry + smash audio + creator labels (Dec 25)

Owner Dec 24 23:30 CST: expand carry system WWE way, Gorilla
Press into carry, any move/signature (RT+X)/finisher/grapple (A)
from carry position, hold RB interrupt into carry and walk,
more positions/animations/moves, all labelled in files/code/
moveset creator. Prior wave dd04c63 landed 6 positions; this
wave adds the missing WWE cradle, AI use, cage audio, labels v2.

Signed: Muse Fringe

## Cradle carry (7th position, exact source)
Fallaway Slam 3, WWE 2K26 motion 50550, verified pair in
animit-move-map. Attacker 88767B01C9DF607B (root grounded,
hips fall-back), defender 7E27B6E78D3E8008 (hips plateau
~108 cm frames 90-270, cradle hold), A/D measured by root
height. J_Opponent frame-0 (0.1, 0, -148.3) cm dock, shared
pair yaw (paired-animation dock, no +180 flip). carry_t 2.4 s.
Input: hold RB/G + down = cradle (WWE exact); tombstone moved
to Q. Hold wrist-contact median 0.148 m, min 0.104 m.

## AI cage / carry
Viper AI offence cycle when cage on: punch, grapple, cage
whip (Irish whip into panel, weakens it), carry, throw, carry.
AI carry rotates cradle/overhead/fireman/powerbomb/shoulder/
tombstone, walks holding, then tosses at the cage (detach/
eject physics) or slams when cage off. AI hold no longer
releases early (held includes AI attacker).

## Cage smash audio
Held WWE 2K26 hit_heavy_1.ogg wired as cage_smash, played on
every panel impact (dent/bend/detach), chant on detach.
Route proof: audio cage_smash t=4.73 at detach panel 10,
damage 1.185, ejected land x=6.71. CAGE GATE PASS.

## Moveset creator labels v2
carry_moveset.json schema bannon-carry-moveset-v2: creator
category Carry, per-position creator_label, slot, exact source
(motion + clip hashes + dock), branches grapple/signature
RT+X/finisher/toss/environmental, controls enter/change/walk/
escape, AI + audio notes. 7 positions labelled.

## Gates
CARRY GATE PASS all 7 positions lift/hold/walk/slam, contact
medians cradle 0.148, fireman 0.302, powerbomb 0.282,
shoulder 0.381, tombstone 0.206, marching 0.363, overhead
0.291 m. CAGE GATE PASS. Telemetry workspace
bannon-carry2-dec25-out (carry + cage route-check).

## Honest limits
AI carry/cage proven by code path + gates, not yet by a
rendered AI match video. Carry hold defender pose frozen at
source carry frame while walking. Owner play-test owed;
movement not called fixed.

Signed: Muse Fringe
