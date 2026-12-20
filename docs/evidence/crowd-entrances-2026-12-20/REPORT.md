# Crowd animation + entrances — 2026-12-20 lane C

Owner yes Dec 20 00:54 CST (run Bannon code in all three clones).
Follow-ups same morning: self/body collision every frame, handcuff/
twist/fold gate empty (09:18); crowd rainbow LIKED keep exactly, no
desaturation, entrance facing/orbit gate (09:20); mesh holes/tears,
arm crush/volume gate clean baseline, rainbow keep exactly (09:21).
Iron Knuckle Punch + Chokeslam untouched; collar-and-elbow tie-up
exact; HUD names/bars/labeled buttons stay; no text dumps.

## Crowd animation — honest method

No decoded rigged crowd-bank clip is held: the 691 crowd clips in
anim26 bundles 41-55 are sentinel-unlinked universal-format, the
textured audience GLBs carry no embedded animations, and the named
Crowd Approval motions (16505/16315/17303...) have no decoded clip
in animit-clip-map. So the crowd plays exact held 2K26 standing
source clips, FK-measured, labelled by motion/hash only, no
invented crowd name, phase/rate decorrelated per person:

- idle FE499E6930958024 motion 52 — 24 people
- crowd166 0142B860C4A67599 motion 166, 486f, hips 1.03-1.08,
  wrists to 1.38, wrist sep 0.03-0.59 — 24 people
- crowd151 D82A77B2A55244B4 motion 151, 301f, hips 1.06-1.11,
  wrists to 1.19 — 8 people
- pose17 44364113642719FE motion 17, 150f, wristL to 1.81
  (arm-raise cheer) — 8 people

Crowd clock runs 1.35x during entrances/pin/count/win. Rainbow
tint palette unchanged byte-for-byte (owner liked; verified zero
palette/shader diff). Proof route (clips.json) falls back to idle;
match route plays all four.

## Entrances

Both fighters, then bell: aisle walk exact walk 5650ECD59002AE53
motion 50 (root stripped, engine owns travel) from curtain to
ringside, arm-raise pose17 at ringside facing camera, walk to bell
spot. Nameplate lower-third (name + entrance line), titantron
Label3D name, held audio: Bannon `assets/audio/bannon_theme.m4a`
(derived ogg in runner), Viper `theme_2k26_02.ogg`, bell
`bell_1.ogg`, chant pop on win. Viper waits visible at curtain
during Bannon entrance; Bannon waits in ring during Viper entrance.
Entrance phase hooks only in match.gd; move logic untouched.

Drift fixes (only): entrance initial blend capture (was flying
from ring spots), Viper entrance start = his wait spot (1.1 m jump),
stale blend_lift cleared on free entry, node-yaw 240 deg/s cap
(180 deg snap was a 2.07 m joint jump / orbit flip).

## Gates (unweakened, additions only)

Match gate PASS 2204f: stretch [0.9779,1.0016], jump 0.6134 m,
rot 76.87 deg, toeY -0.0652 (entrance floor MAT_TOP_Y segment-
aware, same -0.09 tolerance), sepMin 0.1518, cuff [0,0], contact
punch 0.1909 / reversal 0.107 / grapple 0.1409 / throw 0.0443,
throwHipsMax 1.8268, pin count 3. `match-gate.json`.
Integrate gate PASS. `integrate-gate.json`.

Self/body collision every frame, gate empty: wrist/elbow-to-own-
torso min 0.1621 m (>0.14), elbow fold min 31.28 deg (>25), knee
min 41.47 deg (>35), torso twist max 48.53 deg (<60), handcuff
frames total 0, crowd wrist-torso min 0.2553 m (>0.10).
Entrance facing/orbit: facing/velocity median dot 0.961,
turn max 6.38 deg/frame (<12, own-axis turn, no orbit/spin).
Crowd motion: arms-up frame frac 0.865, wrist-y mean range 0.269.

Mesh integrity/volume (`mesh_integrity_gate.py`, new): PASS on
fighters/referee/15 audience variants — 0 degenerate tris, 0 NaN,
0 bad indices, 0 unweighted verts; signed volume ratio fighters
0.227/0.247, referee 0.232, audience 0.071-0.109 (T-pose bbox).
`mesh-integrity-gate.json`.

## Proof video

Segment render (full 2204f movie exceeds shared-VM render budget;
gates above are on the full deterministic telemetry):
`bannon-crowd-entrances-proof.mp4` 960x540, 193 frames (entrance0
complete + entrance1 start; render timed out at 900 s under shared
load, labelled partial), sha256
5975b1e8c0820ae956afb1976ff62098854cb46d086a71704f3840ead7ea05de.
Tile `proof-tile.jpg` eye-checked: rainbow crowd animated (arms
up/leaning, palette unchanged), Bannon aisle walk + nameplate +
labeled buttons + referee in ring; titantron label was clipped at
top in this render, shrunk/lowered after (pixel 0.004->0.0022,
y 3.4->2.85, not re-rendered).

## Defects named

1. No true crowd-bank clip held decoded (above); crowd clips are
   FK-measured standing source clips, not named crowd reactions.
2. Entrance final walk steps up from arena floor to mat through
   the ropes line (no climb clip wired; rope-climb motions 154/155
   held undecoded in scene).
3. Titantron name is a Label3D plate, not texture-mapped onto the
   tron mesh.
4. Announcer table still source-dark, no seated commentators.
