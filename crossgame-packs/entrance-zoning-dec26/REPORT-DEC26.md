# WWE2K26 entrance / zoning / apron / ropes / dive-contact packs — Dec 26 2026
Sign: Muse Fringe. For Top Rope Savi attach. Private, zero deletions.

Owner verdict (Dec 26 15:23 CST): entrances clip/phase through ropes, no apron
zoning step-up animation, no through-ropes ring-entry animation in entrance
(match does it); swanton-style dive connected with no contact. Pull everything
from WWE 2K26 already decoded/extracted/decrypted, stop hand-tooling gaps.

## Verified held material packed (all extracted, 0 missing)
- 01 entrance/prematch/zoning: 146/146 decoded prematch sentinel clips
  (prematch.clips + ring_announcer.clips, anim26_54_base; sentinel 65535
  provenance-only, never CAM-bind, never name), zoning_anim_refs/wiring,
  entrance timelines/registry/names/assignments, prematch set pieces,
  2K26 physics constants.
- 02 apron-entry: 71/71 unique decoded clips (292 CAM record rows): apron,
  step-thru apron->ring, rope climbs (Normal/Quick/Slow/Rear/Five Star/Giant/
  IYO SKY), roll/slide in-out.
- 03 rope-corner (2 parts): 358/358 unique decoded clips (3,735 CAM rows).
- 04 dive (2 parts): 301/301 unique decoded clips (733 CAM rows: swanton,
  diving, splash, moonsault, springboard, tope, plancha, top/middle rope)
  + held contact tables (k26-contact-timing, opponent tracks, role-map,
  contact_all/deep/dynamics) for paired receiver contact.
- 05 zoning edges (2 parts): 89/89 decoded .json.jgz variant clips for all
  15 zoning_anim_wiring edges. Caveat: several edge clips are named moves
  (apron_to_floor = Apron Guillotine Drop, floor_to_apron = Apron DDT 1),
  not pure locomotion; pack 02 is the entrance/apron locomotion source.

## Wiring direction for Savi
Entrance: floor -> apron step-up -> step-thru ropes into ring, timed to
entrance timelines; no phasing/clipping through apron or ropes, same zoning
as match. Dive: paired attacker/receiver clips + contact timing, visible
contact/reaction, no connect-without-contact. Reskin Chimera, core unchanged.

## Exact remaining gaps
- CAM 8,139 unresolved records / 5,246 motions still need source-bank
  extraction (true588 bf01 96 .clips Oracle route); packs cover indexed
  decoded clips only.
- No native grip-IK/attachment table held.
- Pure locomotion floor->apron step-up take not separately named in CAM
  indexes; closest held are pack 02 apron/climb/step-thru clips + prematch.
