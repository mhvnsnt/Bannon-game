# King drink animation — full source audit (Dec 26, 2026)

Owner order: get the full animation that comes with everything, stop hand-tooling pieces.

## Finding, file-proven
The "drink" clip Savi put on King is NOT a Tekken animation and has no prop in any source file.
- `drink.glb` (201,892 B, sha256 e25a285a9e728ef5edb70a2cb480b0775f090bc522584e2a876c9a73c9f19432)
  from mhvnsnt/western-heart `anims/show/cape-jones/drink.glb`: 165 nodes, 0 meshes,
  0 materials, 0 images, 1 skin, animation "drink" 480 channels = 160 joints x
  translation/rotation/scale. Body joints only. No bottle/can/cup mesh, no prop node, no prop track.
- `SOURCES.md` (same folder): drink = CMU Graphics Lab Motion Capture Database take 13_09,
  retargeted with tools/anim-retarget/retarget_rot.py onto cyborg-x rig (T7 Alisa SFM port, 160 joints).
  CMU index: subject 13 trial 9 = "drink soda" (13_07/13_08 = unscrew bottlecap, drink soda).
  The soda bottle was a real prop in the capture room; mocap files carry body joints only,
  so no prop mesh/track exists in the full source take either.
- Tekken 7 King bank (mhvnsnt/Bannon-game assets/data/tekken7/king_clipmap.json,
  motbin kinmot.json, arc kinrotsm.arc, 1,138 clips in bank, 2,787 moves):
  zero drink/juice/bottle moves or anims among 1,701 unique anim names.
  King item moves are Kg_Item2/Kg_Item2Lp/Kg_Item2E (kmkg_it_ne_bridge / bridge_keep / bridge_oki,
  rotsm clips 16/17/18) = championship-belt bridge, plus universal item anims
  (coyt_item_mid, item_kamae_heavy, ozjn_item_hari2 harisen, etc.). See king-item-rows.json.
  Tekken 7 King customization item moves per Tekken Wiki: Championship Belt, Ringside Chair.
  Universal Juice Bottle item move exists in Tekken 7 (u+1+4) but no juice/drink anim or
  bottle mesh is in the held King clipmap, western-heart tree, Bannon-game tree, or
  game-reverse-engineering tree (searched Dec 26).
- The BeerCan in King's hand in Top Rope v794 is WWE 2K19/2K26 prop
  2115_BeerCan_2115_0000_textured.glb added by agents. It is NOT Tekken and must not be
  labeled as the animation's own prop.

## What "full" means here
This pack is the complete held animation with everything that comes with it:
drink.glb (full clip), SOURCES.md (exact provenance), king-item-rows.json (Tekken King
item-move proof). There is no fuller Tekken King drink animation with prop to fetch:
the animation is CMU mocap, the prop never existed as a file.
Correct Savi direction: either keep drink clip with hand empty source-exact, or keep a
drink prop in hand labeled as added prop, never as source. No hand-tooled substitute made.
CMU credit: "The data used in this project was obtained from mocap.cs.cmu.edu. The database
was created with funding from NSF EIA-0196217."

— Muse Fringe
