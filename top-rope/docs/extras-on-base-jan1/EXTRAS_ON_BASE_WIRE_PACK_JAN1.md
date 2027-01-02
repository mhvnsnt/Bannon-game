# Owner Extras Wire Pack — Retail Base Complete First, Extras On Top — Jan 1 2027

Sign: Muse Fringe

## Law (do not repeat, do not regress)
Complete good retail commercial base FIRST (WWE 2K26 controls/everything underneath,
Jan 1 owner clarification; Dec 14-15 base-first/base-exact law), owner extras ON TOP.
Never strip extras to plain 2K26, never hand-build substitutes for base, never let
extras overwrite a base input unless owner design says so (CONTROLS_SPEC composition
rule). Custom layer fires where base has no function. Apex joystick + all innovative
WWE-missing systems are extras, not replacements.

Sources: Bannon-game `docs/CONTROLS_SPEC.md` (canonical Dec 23, Cape lane S/W),
source spec `top-rope/workspace/spawn-thread/bsys/specs/CONTROLS_SPEC.md` (43,513 B,
C1-C16 owner words / R1-R10 repo / 2K26 verified guides / PROPOSAL labelled),
`docs/TOP_ROPE_DYNAMIC_IK_DIRECTION_DEC26.md`, Lane B controls/state hard search Jan 1,
memory topics bannon-top-rope-spawn-history. Copy of canonical spec in this zip.

## Ranked wire map: base system -> owner extra on top
Rank = wire order. HELD = in repo/build with evidence. PROPOSAL = not owner law / not held.
OPEN = owner word owed, do not implement binding without it.

| # | Retail base (complete first) | Owner extra ON TOP | Held vs proposal (exact) | Wire gate |
|---|---|---|---|---|
| 1 | 2K26 full input map: L move, LT run, B grab, X/A light/heavy+dir, whip/strong whip, RT+A/X/B/Y finisher/sig/submission/payback, Y reversal/block/dodge, X/A/B breakers, R pin/kickout, LB pickup/drag/release/tag, RB climb/carry/instant recovery, D-pad taunts, View target, L3 stance | Full Xbox **glass** layout on mobile (C1): every Xbox button on glass, transparent UI, hide/show button, pause A/B nav; owner 6-label set kept (◇DODGE/REV □LIGHT ✕HEAVY ★FINISHER △STRIKE+ ○GRAB, MOVE/APEX sticks, RB/RUN/MOD pills) | HELD: `BANNON_CONTROLS_GLASS.js` `?controls=xbox`, semantics gate 97/97 Dec 23. NOT held: decoded InputSettings mapping (guide-verified only; Lane B: OunceInputData bf01/bf03 catalogued, payload 0) | Screenshot vs layout + 97/97 gate; physical pad/device run owed |
| 2 | Locomotion idle/walk/**jog**/run/strafe, facing=velocity, distance matching | **Jog Mod**: jog as real gait band (not run-threshold miss), RUN pill/MOD chord selects jog/run/sprint bands; injured jog variant | HELD: real 2K26 idle/walk/jog/run/strafe core fix Dec 17; JOGGING/INJURED_JOG clips in repo tree. PROPOSAL: exact jog-band thresholds/tuning (no owner numbers held) | Walk/jog/run proof video, facing dot velocity=1, no skating |
| 3 | **Zone**/zoning: ring/apron/ringside/outside, rope/corner/barricade contexts, MotionAreaData (410 areas decoded) | Zone button (v150 touch set) + every-position/situation moves (C12): kneeling/sitting/corner/behind/grounded-corner, avalanche, opponent apron/outside | HELD: zoning edges 15/15, recovery/zoning ebb3ed4 (ring/apron/ringside/outside_cage, climb apron, through ropes, no float/teleport gates). PROPOSAL: zone-button final binding vs glass layout | Zone transition matrix, no teleport/float |
| 4 | Grapple: grab-then-X/A, collar-elbow tie-up, paired attacker/receiver, CharacterPositioner/Jase pairing | **Apex joystick** (R1, MDICKIE_QUEUE): persistent on-screen stick, flick=turn front/rear, lift grounded, avalanche-perch, tree-of-woe; IJKL keyboard; controller rides R-stick grapple/corner context | HELD: implemented verified in-harness (source spec R1), APEX LIFT stick shipped Dec 22-23. PROPOSAL: controller R-stick context rule. OPEN: other custom sticks (plural, only Apex documented) | Flick each function in-match, pairing/contact gate |
| 5 | Pin R-down / kick-out R-up timed zone / rope break B; submission wheel RT/LT+A | **Dynamic pin** (Dec 26 owner): pin any real-wrestling way, chosen angle/type, variation IK pins/slams, simulation physics, MDickie-style positions | HELD: pinfall + pin penetration 0 (ebf2022); Chimera Wave2 dynamic pins 0c7c478 = offsets, NOT full rig IK (plain). PROPOSAL: IK variation solver on source clips | Pin angle/type matrix, penetration 0, ref count |
| 6 | Reversal Y timed + icon, major/minor reversals, breakers; MajorReversalList/Lv catalogued bf01 (payload 0) | **Misdirection** (Dec 26): alter animation with misdirection, feint -> branch; reversal prompt over head (C2); 5-segment reversal (R4) | HELD: reversal prompt/semantics in glass gate. PROPOSAL: misdirection branch system (no held implementation). OPEN: 5-segment mapping vs 2K26 reversal+breakers | Feint/branch proof, reversal window telemetry |
| 7 | **Springboard**: lean LB+dir + X/A, corner/apron/inside/outside springboards+planchas, top/middle rope dives (C12) | Springboards from ALL positions + everything missing from WWE (Dec 26 owner), running animations complete | HELD: missing-clips pack e530f8d springboard 53/53 unique, running 257/257; Top Rope 29/178 title-matched, 149 substitutes labelled. GAP: 135 springboard records in CAM 8,139/true588 extraction; denominators springboard 143/161, top-rope 25/59, middle 90/98 | Per-position springboard video, substitutes never labelled exact |
| 8 | **Carry/drag**: RB+dir powerbomb/cradle/fireman/shoulder, slam A/env X/throw-over-ropes B, drag LB | Carry everywhere: Gorilla Press + 7 positions, hold RB interrupt into carry, walk holding, RT+X sig / RT finisher / A grapple branches, throw over cage only with force/height, Hulk throws super-max strength only | HELD: carry 7 positions b2c38bf gates PASS (overhead/powerbomb/fireman/cradle 50550/shoulder/tombstone/marching suplex), AI cage whip/carry toss. OWED: rendered AI cage/carry video, owner play-test | Carry branch matrix + video |
| 9 | **Cage**: Hell in a Cell/steel cage, Havok cage/Chamber/Wargames catalogued bf01 (42 needed entries) | Cage destruction: cumulative dent/bend/breakaway detach/hole/ejection, cage smash, re-entry through hole, cage whip | HELD: cage 53919ca real 2K26 chain-link, gate 19/19 telemetry; zoning outside_cage ebb3ed4. OWED: full-length cage movie, play-test | Cage dent->hole->eject video |
| 10 | **Weapons**: LB pickup, X/A attacks, B+dir throw, LB drop, ladder/table setup A; weapon denominator 158/212 | Weapon rack/deathmatch spots: glass, barb wire, thumbtacks, trashcan, steel steps/chair, surface-specific damage (C14), Ghoul meter from weapon spots (R3) | HELD: 23-weapon rack strike/throw/rope/corner 23/23 staged, pickup/drop 23/23 (Top Rope Dec 26); WWE-native extinguisher 0139/pipe 2559/crutch 4115/breakable glasses d9d3ee4. GAP: long lead pipe 2090 not held; native grip-IK table 0 | Per-weapon pickup/strike/throw/drop gate |
| 11 | **Glass** surfaces/props: breakable glasses, cup/mug/glass props | Glass as damage surface (C14 list) + glass break spots; scanned cup/mug/glass | HELD: WWE-native breakable glasses + Montez/Coffee cup, MOB Mug (d9d3ee4); Google Scanned cup/mug/glass bfeadd2. NOT WWE-labelled substitutes plain | Glass break + surface damage delta |
| 12 | Momentum/sig/finisher: RT chords, 5 sig + 5 finisher slots (C5), 3-stock super | Momentum from reversals+taunts (C6), sig fills finisher stock (C7), sig meter 50% faster (C8), taunts 4+1 LT fifth crowd/opponent/wake-up (C3) | HELD: semantics in glass gate 97/97 (momentum-from-reversals/taunts, sig rate/stock, taunts 4+1). PROPOSAL: taunt 4-per-direction selection (tap-cycle) | Meter math gate, taunt matrix |
| 13 | Stun meter, instant recovery RB, get-up | STUN yellow tap-shrink + LB rise (C9), DAZE purple longer/groggy (C10), **ground fighting** strikes/grapples from back (C11, WWE-missing innovation), exertion/muscle model (R7) | HELD: recovery ebb3ed4 knockdown 2.0-9.5s, stun/stamina/limb damage; glass semantics stun/daze/ground. GAP: dedicated stun/limb-clutch clips not baked. OPEN: taunts rest-or-cost | Downed fight + rise proof |
| 14 | Directional attacks/grapples light+heavy per direction (C4), combos, paybacks 19 | 358-slot moveset, 30 combos, combo scoring (R5), Shot Caller pre-match+live spots (R2), Ghoul 3+3 (R3), version swap one-live 2k26_base/puroresu_gapfill (inputs constraint) | HELD: version swap semantics Dec 23; Shot Caller/Ghoul native headers PR #123. OPEN: Shot Caller live binding, Ghoul binding (proposal RT+A in ghoul slot), mid-match swap, tap-vs-hold grapple CONFLICT (owner word owed) | Slot/version picker gate |
| 15 | Health/stamina/momentum pacing, match options (C13), blood/busted open (C15), anatomical hitboxes + Point-of-Attachment lift (C16), LIFTPHYS struggle mash (R6) | Real-paced defaults + slow/fast options, hidden Cut Value blood, limb health/limp, driver ragdoll into mat, Euphoria/Endorphin physics layer on top | HELD: limb damage ebb3ed4; LIFTPHYS resist formula in spec. PROPOSAL: Cut Value tuning, full anatomical volumes | Limb/blood/lift telemetry |
| 16 | Entrances/arena/camera/HUD: 2K arena default, HUD names/HP/momentum always, labeled buttons | God Within roam (R9) TALK/CHALLENGE/LEAVE, crowd/announcer invasion/interference, announcer Marks/Cody, six-sided arena, Create-A-Arena upgrade | HELD: entrances/arena/HUD in playable match; announcer canon Dec 22-23. PROPOSAL/OWED: six-sided to 2K level, invasion mechanic full wire | Entrance->match->rematch video |

## Innovative WWE-missing set (extras, ranked inside above)
Ground fighting from back (#13), dynamic variation pins/slams (#5), misdirection
branches (#6), Apex position stick (#4), springboard every position (#7), carry
interrupt + branch-everywhere (#8), cage destruction/ejection (#9), surface/glass
damage (#10-11), stun/daze tap-rise (#13), Shot Caller/Ghoul/combo scoring (#14),
version-swap movesets (#14). Apex Legends joystick reference note: no Apex-Legends
material is held or owner-named in CONTROLS_SPEC; "Apex" in repo = Apex position
stick R1 only. Do not import tap-strafe/lurch as owner design — PROPOSAL only if
owner asks (web reference checked Jan 1, not wired).

## Base-completion blockers before extras count as done
Lane B: AttackData/CharAI_TopNode/MajorReversal/MirrorMoves/BranchMotionGroup
catalogued bf01/bf03, payloads 0 locally — extraction via Oracle fg-01 streaming /
AuroraCakHelper+oo2core route. CAM bound ~5,278/14,999 Top Rope; true588 bf01
extraction owed. Semantics dispatch held != in-match animation binding per semantic.
Owner play-test is the verdict for every row.

## Attach-ready
This pack + canonical CONTROLS_SPEC copy + manifest. Zero deletions. Retail-derived
payloads stay out of public repo; spec/manifest only land on Bannon-game main.

Sign: Muse Fringe
