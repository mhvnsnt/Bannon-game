#!/usr/bin/env python3
"""Bake clips for the playable Bannon match (match.gd).

Extends prep_clips.py CLIPS (idle / collar-elbow tie-up motion 101 /
Iron Knuckle Punch /
Chokeslam 6, exact paired source, untouched) with locomotion and pin
candidates identified from the held clip bank (animit-clip-map.json):

  walk   5650ECD59002AE53 non-move motion 50, 59f, root travel 2.80 m
  run    5650EBD59002ACA0 non-move motion 50, 38f, root travel 2.77 m
  step   5650EED59002B1B9 non-move motion 50, 35f, root travel 0.48 m
  getup  894EAF0D30FA0421 non-move motion 70, 202f, hips 0.167 -> 0.906
         (role-map getup, exact; replaces the old blend-to-idle defect)
  cover_a 8026924645E7FEC7 non-move motion 153, 79f, pin_cover role
         (Lane B 803B134645F98304 measured toe y -0.518 in the Godot
         rig, shin through mat; same-motion clean cover wired instead,
         defect named. 803B1346/803B1446 both -0.518, 80268846 toe -0.065 but spine
         stretch 0.9687, 80269246 toe -0.035 stretch 0.9781 clean)
  cover_b 80268E4645E7F7FB non-move motion 153, 91f, lying_idle role
         (exact plain pin cover pair, replaces Rolling Pin 50522)
  ref_count 803B164645F9881D non-move motion 153, 91f, kneeling hold
  ref_slap  8026944645E8022D non-move motion 153, 26f, wrist travel
         0.65 m FK-measured, hips 0.44-0.54, toe -0.039: referee
         count slap candidate, eye-verified in proof render.
  crowd166 0142B860C4A67599 non-move motion 166, 486f, FK standing
           hips 1.03-1.08, wrists to 1.38, sep 0.03-0.59 (crowd sway)
  crowd151 D82A77B2A55244B4 non-move motion 151, 301f, FK standing
           hips 1.06-1.11, wrists to 1.19 (crowd sway/turn)
  pose17   44364113642719FE non-move motion 17, 150f, FK standing
           hips 1.00-1.06, wristL to 1.81 (arm-raise cheer/entrance pose)
           No decoded rigged crowd-bank clip is held (691 sentinel
           crowd clips bundles 41-55 unlinked, audience GLBs have no
           animations, Crowd Approval motions undecoded in bank map);
           these exact source clips are labelled by motion/hash only.
  rev_punch_a 8FF43441FDA532D6 / rev_punch_d 451E424AF0DAC82D
         Reversal - Venom Strike - Left, motion 41 exact pair,
         211f, gate pass, contact 0.054; A/D corrected in
         mendo-pull-manifest (recorded pair swapped).
  rev_grap_a FFD2E47A37C3D297 / rev_grap_d 07367460054423B8
         Kick Reversal - Holding Foot, motion 825 exact pair, 161f
         (longest paired branch), gate pass, contact 0.054, pelvis
         sep min 0.524; no A/D correction in mendo-pull-manifest
         (recorded A/D stand), not facing-quarantined/ambiguous.
         Wired as the grapple/throw reversal pair (replaces escape).
  combo_a A726CBDBA10D38A1 / combo_d 5BE437E493E69BD2
         Bionic Elbow 2, motion 50769 exact pair, 271f full branch,
         gate pass, contact 0.097, sep min 0.666; no A/D correction
         in mendo-pull-manifest. Strike combo slot (I key).
         Wristlock Arm Drag 5 measured forearm-torso 0.124
         self-collision FAIL and was reselected.
  finisher_a 207588BBFF7AB6B0 / finisher_d EAC96CD464BFB1E3
         Discus Clothesline Combo, motion 50487 exact pair, 494f
         full branch, gate pass, contact 0.068, sep min 0.537;
         A/D SWAPPED in mendo-pull-manifest, corrected pair wired.
         Finisher/signature before pin; measured clean as combo
         (forearm-torso 0.158, upperarm 0.151, cuff [0,0], spine
         fold 20.7). Pedigree/Tombstone/Powerbomb7/Vertical Suplex
         Powerbomb all measured cuff/self-collision/stretch FAIL
         and were reselected, gates unweakened.

Locomotion root x/z stripped (engine owns position/facing, same rule as
idle). Paired clips preserve roots verbatim.

Known gaps (no clip baked, never substituted):
  collar-and-elbow lockup: motion 101 pair 9C4A4C3F/FBE28037 from
    prep_clips CLIPS (collar lane; named collar motions have no decoded
    hashes held, so no invented name beyond tie-up/motion 101).
  referee count: candidate 803B1646 above, eye-verified in proof.
Usage: prep_match_clips.py <repo_root> <out.json>
"""
import gzip, json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from prep_clips import CLIPS, SKIP

MATCH_CLIPS = dict(CLIPS)
MATCH_CLIPS.update({
    "walk": ("5650ECD59002AE53", None,
             "2K26 non-move motion 50 walk/jog cycle 5650ECD5", "strip"),
    "run": ("5650EBD59002ACA0", None,
            "2K26 non-move motion 50 run cycle 5650EBD5", "strip"),
    "step": ("5650EED59002B1B9", None,
             "2K26 non-move motion 50 step cycle 5650EED5", "strip"),
    "getup": ("894EAF0D30FA0421", None,
              "2K26 getup motion70 894EAF0D", "preserve"),
    "cover_a": ("8026924645E7FEC7", None,
                "2K26 pin cover attacker motion153 80269246", "preserve"),
    "cover_b": ("80268E4645E7F7FB", None,
                "2K26 pin cover defender motion153 80268E46", "preserve"),
    "ref_count": ("803B164645F9881D", None,
                  "2K26 referee kneeling hold motion153 803B1646",
                  "preserve"),
    "ref_slap": ("8026944645E8022D", None,
                 "2K26 referee count slap candidate motion153 80269446",
                 "preserve"),
    "crowd166": ("0142B860C4A67599", None,
                 "2K26 standing motion166 0142B860 crowd sway FK-measured",
                 "strip"),
    "crowd151": ("D82A77B2A55244B4", None,
                 "2K26 standing motion151 D82A77B2 crowd sway FK-measured",
                 "strip"),
    "pose17": ("44364113642719FE", None,
               "2K26 standing motion17 44364113 arm-raise pose FK-measured",
               "strip"),
    "rev_punch_a": ("8FF43441FDA532D6", None,
                    "Reversal - Venom Strike deliverer 8FF43441",
                    "preserve"),
    "rev_punch_d": ("451E424AF0DAC82D", None,
                    "Reversal - Venom Strike receiver 451E424A",
                    "preserve"),
    "rev_grap_a": ("FFD2E47A37C3D297", None,
                   "Kick Reversal - Holding Foot deliverer FFD2E47A motion825",
                   "preserve"),
    "rev_grap_d": ("07367460054423B8", None,
                   "Kick Reversal - Holding Foot receiver 07367460 motion825",
                   "preserve"),
    "combo_a": ("A726CBDBA10D38A1", None,
                "Bionic Elbow 2 attacker A726CBDB motion50769", "preserve"),
    "combo_d": ("5BE437E493E69BD2", None,
                "Bionic Elbow 2 defender 5BE437E4 motion50769", "preserve"),
    "finisher_a": ("207588BBFF7AB6B0", None,
                   "Discus Clothesline Combo finisher attacker 207588BB motion50487 A/D-corrected", "preserve"),
    "finisher_d": ("EAC96CD464BFB1E3", None,
                   "Discus Clothesline Combo finisher defender EAC96CD4 motion50487 A/D-corrected", "preserve"),
    # Gorilla Press Slam 2, motion 50880, exact J_Opponent pair,
    # registry gate pass, contact 0.184, 467f. Registry clip_a/
    # clip_d are A/D-swapped for this pair, measured: F8CD1490
    # root y -237 cm (applied +2.37 m, defender overhead hold),
    # 425D2887 root grounded (attacker). Press_a is the attacker.
    # Defender placement: attacker J_Opponent frame0 t cm
    # (-15.3984, 0, -127.0859) yaw 180, applied in match.gd.
    "press_a": ("425D2887F815C381", None,
                "Gorilla Press Slam 2 attacker 425D2887 motion50880 A/D-measured", "preserve"),
    "press_d": ("F8CD1490EC5FE1B2", None,
                "Gorilla Press Slam 2 defender overhead F8CD1490 motion50880 A/D-measured", "preserve"),
    # Carry positions (owner Dec 24 carry system, exact source
    # pairs, registry gate pass, A/D measured by root height:
    # grounded clip = attacker, elevated root = defender).
    "fire_a": ("71EFD44308715D97", None,
               "Fireman's Carry Roundhouse Kick attacker motion50774", "preserve"),
    "fire_d": ("BDA5102B40E56EC4", None,
               "Fireman's Carry Roundhouse Kick defender motion50774", "preserve"),
    "pb_a": ("CECFE9A9B3F2DAD5", None,
             "Powerbomb 4 attacker motion50871", "preserve"),
    "pb_d": ("6D8435B2091331A6", None,
             "Powerbomb 4 defender motion50871", "preserve"),
    "samoa_a": ("C1FC03FE0CF123B2", None,
                "Samoan Drop 5 attacker motion50856", "preserve"),
    "samoa_d": ("0B8C17F518A70581", None,
                "Samoan Drop 5 defender motion50856", "preserve"),
    "tomb_a": ("A356D13F097B876A", None,
               "Tombstone Piledriver 3 attacker motion50676", "preserve"),
    "tomb_d": ("EE2CC5361645F579", None,
               "Tombstone Piledriver 3 defender motion50676", "preserve"),
    "march_a": ("862B4FFAF1446B4B", None,
                "Marching Suplex attacker motion50864", "preserve"),
    "march_d": ("7BDC8BE0B4A38AD8", None,
                "Marching Suplex defender motion50864", "preserve"),
    # Cradle carry: Fallaway Slam 3 motion 50550 verified pair,
    # A/D measured: 88767B01 root grounded/hips fall-back =
    # attacker, 7E27B6E7 hips plateau ~108cm f90-270 = defender
    # cradle hold. J_Opponent frame0 (0.1, 0, -148.3) cm.
    "cradle_a": ("88767B01C9DF607B", None,
                 "Fallaway Slam 3 cradle attacker motion50550", "preserve"),
    "cradle_d": ("7E27B6E78D3E8008", None,
                 "Fallaway Slam 3 cradle defender motion50550", "preserve"),
    # Ring-entry / apron animations (owner Dec 25: actual
    # getting-onto-apron, entering-ring, through-ropes clips,
    # not walk glides). Exact held 2K26 clips, file-given names:
    # step_thru 4821 Reach - Step-Thru from Apron -> Ring
    # 82899131 157f root in-place; slide_in 716 Ring-In: Sliding
    # 4B79EA6B 167f root rises floor->mat +2.87m travel;
    # slide_out 717 Running Ring Out - Slide 3C88827B 102f
    # root drops mat->floor; corner_in 167 Reposition - Corner
    # Out -> In 1ED2159C 210f 64-bone; rope_climb 154 Quick
    # Rear Rope Climb ACD3D075 130f; apron_climb motion 156
    # A89B5720 326f diagonal rise/travel (unnamed in bank,
    # labelled motion/hash only, eye-check in proof);
    # apron_down motion 168 BA1901DE 105f ends floor -1.33;
    # reach_forearm 4820 / reach_head 4729 apron reach variants.
    # Root stripped all axes: engine owns zone position, clip
    # pose (duck/step/slide/climb limbs) is exact source.
    "step_thru": ("82899131D75F9A6F", None,
                  "Reach - Step-Thru from Apron to Ring motion4821", "foldy"),
    "slide_in": ("4B79EA6B99C4CE23", None,
                 "Ring-In Sliding motion716", "foldy"),
    "slide_out": ("3C88827B0CC0104F", None,
                  "Running Ring Out Slide motion717", "foldy"),
    "corner_in": ("1ED2159CC21BBD81", None,
                  "Reposition Corner Out to In motion167", "foldy"),
    "rope_climb": ("ACD3D07531176494", None,
                   "Quick Rear Rope Climb motion154", "foldy"),
    "apron_climb": ("4EC04FD5852FBE90", None,
                    "2K26 motion710 climb onto apron candidate 4EC04FD5", "foldy"),
    "apron_down": ("BA1901DEBFD9F088", None,
                   "2K26 motion168 apron down candidate BA1901DE", "foldy"),
    "reach_forearm": ("376A007626226B90", None,
                      "Reach Forearm from Apron to Ring motion4820", "foldy"),
    "roll_out": ("C0B492C17F5BCB7C", None,
                 "2K26 motion692 roll out under ropes candidate C0B492C1", "foldy"),
    "reach_head": ("4315BC99DB6017BA", None,
                   "Reach Both Hands for Head vs Apron Face In motion4729", "foldy"),
})


def main(root, out):
    h2j = json.load(open(os.path.join(
        root, "assets/moves/2k26/clip-joint-hashes.json")))["hash_to_joint"]
    result = {}
    for name, (h, win, label, root_mode) in MATCH_CLIPS.items():
        p = os.path.join(root, "assets/moves/2k26/clips-animit", h + ".json.jgz")
        d = json.loads(gzip.decompress(open(p, "rb").read()))
        lo, hi = win if win else (0, d["frames"])
        # foldy: source root Y steps ~1m in one frame with hips
        # compensating; rig root bone does not carry it in the
        # proof skeleton, so fold root Y into hips (net pelvis
        # continuous, exact), engine fpos.y owns zone height.
        root_y = None
        if root_mode == "foldy":
            for b in d["bones"]:
                if h2j.get(b["hash"]) == "J_Root":
                    root_y = [-b["t"][fr][1] * 0.01
                              for fr in range(lo, hi)]
        tracks = {}
        for b in d["bones"]:
            jn = h2j.get(b["hash"])
            if not jn or jn.startswith(SKIP):
                continue
            qs, ts = [], []
            for fr in range(lo, hi):
                q = b["q"][fr]
                qs.append([round(q[1], 6), round(-q[2], 6),
                           round(-q[3], 6), round(q[0], 6)])
                t = b["t"][fr]
                off = [t[0] * 0.01, -t[1] * 0.01, -t[2] * 0.01]
                if jn == "J_Root" and root_mode == "strip":
                    off[0] = 0.0
                    off[2] = 0.0
                if jn == "J_Root" and root_mode == "stripall":
                    off = [0.0, 0.0, 0.0]
                if root_mode == "foldy" and jn == "J_Root":
                    off = [0.0, 0.0, 0.0]
                if root_mode == "foldy" and jn == "J_Hips" \
                        and root_y is not None:
                    off[1] += root_y[fr - lo]
                ts.append([round(v, 5) for v in off])
            tracks[jn] = {"q": qs, "t": ts}
        result[name] = {"hash": h, "label": label, "fps": d["fps"],
                        "frames": hi - lo, "window": [lo, hi],
                        "root_mode": root_mode, "tracks": tracks}
        print(f"{name}: {h} frames {lo}-{hi} tracks {len(tracks)} root={root_mode}")
    with open(out, "w") as f:
        json.dump(result, f, separators=(",", ":"))
    print(f"{out}: {os.path.getsize(out)} bytes")


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
