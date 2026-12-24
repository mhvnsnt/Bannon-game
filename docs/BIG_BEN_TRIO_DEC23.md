# "Big" Ben trio — owner canon Dec 23, 2026 — Muse Fringe

Owner words (verbatim, Dec 23 2026 CST):
- 21:31 "Not your name. Mine. Bannon. The BasTarD. (Rip Pac Benjamin, and Bronson Jermaine)"
- 21:33 "Now they get characters too, Brutus from Bannon game, Bannon from Bannon game, and then Pac, he needs a name, Ben. We call him Ben."
- 21:34 "His model should be there. Put him in. 'Big' Ben"
- 21:36 "Brutus and Bannon are in there already"
- 21:37 "Bring there models, the roh/next Pac with the Great Britain flag on his trunks and yellow accent he should have it. Bannon in his default clean source attire, and Brutus we get his model straight from a mod community, a more recent version"
- 21:38 "Now what you do pull Brutus model from Bannon game too" / "The tripo 3d glb that's shared between brutal fist and Bannon and fro bannons model"
- 21:39 "Get mod community recent model Brutus too, a more fit Bronson reed when he lost weight" / "And show me them all"
- 21:40 "Yes, run Bannon code in that clone anyway"

## Trio mapping
- **Brutus carries Bronson Jermaine** (Bronson Reed / Jermaine Haley, d. Nov 27 2026, aged 38).
- **Bannon is the owner, The BasTarD** (exact capitalization).
- **Ben carries Pac Benjamin** (PAC / Benjamin Satterley, AEW "The Bastard", d. Sep 27 2026, aged 40). Display name **"Big" Ben**, called **Ben**.
- RIP Pac Benjamin, and Bronson Jermaine.

## Models (eye-verified renders, proof/big-ben-trio-dec23/)
- Ben: `assets/models/2k26/kid_glide/kid_glide_neville_nxt.glb` (JOEMASHUPS WWE 2K26 mod, slot 957, gate 8/8, 4,692,976 B, sha256 74466c6d…). Front/side/back render eye-checked Dec 23: long dark hair, grey trunks, yellow side panel with Union Jack / Great Britain flag, yellow accent down boot. This IS the ROH/NXT Pac attire asked for; no replacement fetch needed.
- Bannon: `assets/models/BANNON.glb` clean-source Tripo (474,584 B, sha256 bc4c4af0…), byte-identical to Brutal-Fist `public/models/BANNON.glb`. Steel mask/jaw plate, blond dreads, black trunks/wristbands/knee pads/boots, clean silhouette. JSON default/ring1 now point here; engine default stays `assets/characters/bannon/bannon_2k26rig.glb` (same clean mesh/textures re-skinned on 175-joint 2K26 skeleton) so he still animates clean.
- Brutus Tripo: `assets/models/BRUTUS.glb` (625,560 B, sha256 6bf045c0…), byte-identical to Brutal-Fist `public/models/BRUTUS.glb`. Meshopt-compressed; proof rendered from `BRUTUS_repaired.glb` (same mesh/UVs): large tattooed heavyweight, long dark hair/beard, red trunks, black belt/wristbands/knee pads/boots, clean. JSON default/ring1 = Tripo shared, ring2 = repaired; engine default stays repaired 2K26 rig, Tripo + Bronson mod in CHAR_ALT_MODELS.
- Brutus Bronson mod (held): `assets/models/2k26/mars/mars_bronson_reed.glb` (4,268,472 B, sha256 24212a3d…), WWE 2K24 Jebuscrisps mod "Big Bronson Reed", 1.972 m, 175-joint rig. Render eye-checked: HEAVY era (teal/black/white singlet, black entrance coat). Wired as Brutus alternate honestly labeled "Bronson Reed mod (held, heavy era)" — NOT the fit version.

## OWED — fit Bronson Reed (not in, do not claim)
No downloadable fit-era (post-weight-loss, ~270 lb Sep 2026 return) model file found Dec 23. Fit version exists as Community Creations only: "Bronson Reed '26" Island + Non-Island by OGGamingPS#03838 (WWE 2K26 CC), SlamSurvivorzzz slim/updated Bronson (2K25 CC, Sep 2026). Prem Textures Bronson 2026 = texture pack, not a model. Pro Wrestling Mods "Bronson Reed KOTR" (DWdwebb199, Mar 17 2025) is pre-weight-loss. Held 2K26 stock Bronson (charId 1110) not extracted. Next: pull via game/CC route or extract stock, render-verify leaner physique, wire as Brutus fit version alongside Tripo (both kept, "too"). Never hand-slim the heavy model and call it the mod.

## Wiring
- `BANNON_v150.src.html` + `BANNON_v150.html` + `index.html`: `_addChar('BIG_BEN',…)` (label "Ben · The Man That Gravity Forgot", highFlyer standard moveset — no held Pac-specific moveset/entrance found, labeled honestly), `CHAR_MODEL_DEFAULTS.BIG_BEN` = Neville NXT GLB, HUD name `"BIG" BEN · NXT Neville GB Flag`; `CHAR_ALT_MODELS.BRUTUS` += Tripo shared + Bronson mod (held, heavy era).
- `src/data/model_sources.json`: 842 → 843 characters (original 9 → 10); BIG_BEN added after BRUTUS; Bannon/Brutus defaults + trio/RIP bios.
- `roster.json`: 59 → 60; `src/data/roster.json`: 844 → 845; `big_ben` after `brutus` in both.
- Shipped/selectable roster count not re-measured this lane (stale 76 from Dec 15 not reused).

## Proof (eye-checked, names on every panel)
- proof/big-ben-trio-dec23/brutus.png, brutus-bronson-reed-mod.png, bannon.png, big-ben-ben.png (front/side/back each)
- proof/big-ben-trio-dec23/trio-lineup-all-models.png (all four together, named)
- proof/big-ben-trio-dec23/big-ben-select-inring.png (render composite — no browser on VM; select/HUD wiring is in code, live in-game capture still owed)

## Build state (honest)
`node scripts/build_web.cjs --check` is RED on main before this change: 21 src/modules/*.js on disk absent from src/modules/manifest.json. Same edits applied to src + shipped + index so both ends carry BIG_BEN; build gate itself not fixed here (other lane's modules, order is a decision). index.html/BANNON_v150.html parity also pre-broken (IK_GRIP splice). Zero file deletions in this commit. — Muse Fringe
