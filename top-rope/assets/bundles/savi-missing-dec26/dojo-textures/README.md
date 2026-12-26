# Mishima Dojo 241 texture pixels — fetch result Dec 26, 2026

Matched exact: **0/241**. No invented textures.

## Proof searched
- Assignment map: Bannon-game main b3eefa9f top-rope/assets/bundles/savi-missing-dec26/dojo-uv/, 241 unique //textures/... paths (240 .tga + Sky.png), list in textures-241.txt.
- Held mhvnsnt/game-reverse-engineering teardown/tekken7-steam/pakchunk1/decrypted/TekkenGame/Content/Stage/: stg01,02,03,04,05,06,08,10,11,12,13sty,14,15,16,17,18,19,20,21,81,Common. No stg00/stg00sty. Every Shader/Texture folder listed paginated (stg01 208, stg03 107, stg04 311, stg06 539, stg10 169, stg12 133, others smaller): 0 exact stem matches vs 241. Near names are not matches (s3rocket != s3rock, s3snowtile05 != s3snowtile01).
- stg13sty (undamaged dojo) held only Shader/Material_Instance moon glow uassets, no textures.
- pakchunk0/textures = Character + UI_common only. GitHub code search user:mhvnsnt T7_T_ENV_s0atc01 / s0wal01 = 0.
- Web: no public T7_T_ENV_s0* texture files. AyakaMods StudioNEO Mishima Dojo port exists but download is login-gated (8 downloads). TekkenMods guides confirm stg00 = Mishima Dojo, textures at Stage/stg00/Shader/Texture, UModel export from own Steam install.

## Exact route to 241/241
Owner owns TEKKEN 7 on Steam (vil3m, app 389730). DepotDownloader selective pak pull needs Steam password + Guard approve tap (cached token not present in this profile, password prompt Dec 26). Then UModel/FModel export Stage/stg00/Shader/Texture T7_T_ENV_s0* to TGA/PNG, rename exact to textures-241.txt names, pack <10MB, Savi slots already wired UV 616/616.
Rock_*/Sky/T_MasterTexture names are port-author extras, same export folder may not contain them; check blend author textures folder route for those 14.

— Muse Fringe
