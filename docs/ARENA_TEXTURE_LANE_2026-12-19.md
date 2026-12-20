# Arena texture lane — 2026-12-19 (Bannon quality, owner 21:44 CST)

Audit driver: `arena2k26.glb` / `arena2k26_lod.glb` wired but untextured,
`texmapUrl:null`, flat `fallbackMaterial` dressing, canvas BANNON / 2K ARENA
screen. This lane hunted held real textures via the GitHub API only (no
clones), parsed GLB JSON chunks from scratch downloads, wired what is
proven, and inventories exactly what is missing. No texture mapping was
invented.

## What landed

1. `assets/models/2k26/arena/texmap.json` (new) + presets now point at it
   (`texmapUrl: DIR_2K26 + 'texmap.json'` in BANNON_ARENA_2K26
   `buildEntries`, was `null`).
2. Kit-duplicate hide: arena2k26's 14 `floor_` + 2 `tron_` meshes are
   hidden in 2K ring mode because the ring kit already places the same
   meshes TEXTURED (proof below). This removes the flat floor that sat
   0.217 m above and covered the textured kit floor, and the canvas
   BANNON / 2K ARENA screen that covered the kit titantron (which carries
   show photo art). Procedural ring mode keeps the arena copies.
3. `loadTex()` texDir fix: a texmap may carry `texDir`; before this, every
   per-preset texmapUrl still loaded its PNGs from the hardcoded 2K19
   textures dir, so a 2K26 texmap could never work. Default behaviour for
   the 2K19 texmap is unchanged. Arena textures now also get
   RepeatWrapping (arena UVs tile far outside 0..1; clamp smears).
4. `BANNON_ARENA_2K.status()` reports the preset's own texmap state +
   `texmapUrl` (was hardcoded to the 2K19 texmap).
5. `index.html` = `BANNON_v150.html` = `public/index.html` kept in sync
   (same blob, as before).

Proof: Node simulation of the real BANNON_ARENA_2K brick with stubbed
THREE/fetch — texmap fetched from the 2K26 path, 4/4 sampled floor/tron
meshes hidden with `__kitDuplicateHidden`, shell/hdr meshes still dressed
by fallback, `status().texmap=true`. Both edited bricks pass
`node --check`. No in-engine visual proof claimed (render routes were
contended, Gate7 record); visual verdict still owed.

## arena2k26 measured (both GLBs parsed)

- `arena2k26.glb` 14,067,680 B, 110 meshes / 110 prims / 110 nodes,
  153,332 tris, bounds 111.26 x 45.78 x 156.46 m.
  `arena2k26_lod.glb` 5,206,740 B, same 110 mesh names in the same order,
  60,493 tris.
- Materials: exactly 1, `2k26_default`, white, no baseColor/normal/
  emissive texture. Images: 0. Textures: 0. The original material
  assignment was stripped at assembly; it cannot be recovered from the
  GLB alone.
- UVs: TEXCOORD_0 on 110/110 prims, none degenerate. Ranges tile
  (global u -44.5..103.6, v -67.6..419.2) — these are real tiling
  material UVs waiting for their material textures, not placeholders.
- Mesh groups: `shell_` 64 meshes / 124,435 tris (81%), `hdr_` 20 /
  8,544, `curt_` 4 / 9,624, `wallL_` 3 / 4,740, `wallR_` 3 / 4,740,
  `floor_` 14 / 1,029, `tron_` 2 / 220.
- Fallback census today: 72 meshes flat `#232028` (124,830 tris), 15
  truss dark metal, 14 seat dark red, 7 canvas screen, 2 curtain. That
  flat shell is the PS1/PS2 look.

## Proven mapping: floor_ and tron_ (16 meshes)

Mesh-name overlap between arena2k26 (prefix stripped) and all 38 parsed
reference arena GLBs is exactly these 16, nothing else:

- `floor__ar_ground02/03/04/05/06/07/08/10/11/18/022`, `floor__Carpet02`,
  `floor_Stage`, `floor_Ramp_metal1` = `floor.glb` meshes
  `_ar_ground*`, `_Carpet02`, `Stage`, `Ramp_metal1`. Same vert counts,
  identical NORMAL and TEXCOORD_0 byte hashes; positions differ only by
  the +0.02 m assembly offset. Source materials: `2k26_ent_st01_color`
  (map `ent_st01_color`, normals `Wall_Painted_Blfc38feb8_nrm` /
  `ent_st01_nrm`) and `2k26_Diamond_Plate_color` (ramp).
- `tron_Titantron_Mesh`, `tron__movie_823_Titan` = `titantron.glb`
  meshes. Same vert counts and NORMAL hashes, positions +0.02 m in z;
  the movie mesh UV x is remapped (atlas crop), so its arena UVs are the
  ones to use with `Stage_Tron_01_color` if it is ever textured in place.
  Frame material `2k26_Metal_Painted_Black_color`.

The ring kit (BANNON_RING_2K) already loads `floor.glb` + `titantron.glb`
textured (embedded images) at kitGroup y=-1.067, while the arena group
sits at y=-0.85 — so the untextured arena duplicates rendered on top of
the textured originals. Hiding the duplicates (landed) is the correct
dressing; extracting the embedded images to texture the duplicates in
place would add ~5 MB of duplicate normal maps and keep the height error.

## Held textures inventory (Bannon-game tree, API)

- `assets/reference/wwe2k19/textures/` — 102 PNG + `texmap.json`
  (11.25 MB). texmap maps 8 2K19 arena GLBs mesh-by-mesh
  (arstadium00029: 207 entries, arstadium00022: 206, arstadium00011:
  116, arentrance00105: 73, arfloor00062: 63, arentrance00018: 61,
  arceilinglight00007: 45, arledapron05: 4; movie meshes are
  `procedural:screen`). These dress the 2K19 presets (RAW_2K etc.)
  already. They do NOT map to arena2k26 mesh names (2K19 names are
  `0000_sub00_yPBR` style) — no proven cross-mapping, none invented.
- `assets/reference/wwe2k19/glb/arenas/` — 8 arena GLBs, geometry only
  (POSITION+NORMAL+TEXCOORD_0, no embedded textures per its README);
  dressed by the texmap above.
- `assets/reference/wwe2k26/glb/arena/` — 44 GLBs, 56.18 MB. 38 parsed
  this lane (all except the 6 seated-desk people GLBs). Textured with
  embedded images: ring_mat, apron01, apron01_sd2024, led_apron,
  led_corner_post, corner_post, turnbuckle, turnbuckle_cover, rope,
  barricade_modern_led (T_BarricadeA1 / Straight_Barricade_B /
  Curved_Barricade_B), barricade_full_a/b (LED_Bulb_01 + emissive),
  floor, titantron, arena_chair (PChair01), stadium_chair (sta_chair),
  stairs, announcer table + cover/monitors, commentators chair,
  ringbell, desk light, entrance lift, light stand/rig/search lights,
  chain-link fence, belt pedestal, ca_curtain. Untextured:
  `modern_ceiling_lighting.glb` (13 meshes, single `2k26_default`,
  `_movie_835/836` screens, speakers, score boards — and it is not wired
  into index.html at all), `floor_mattress.glb` (flat dark material by
  design), `light_00.glb`, and the barricade LOD1/LOD2 (geometry-only by
  design; the kit shares LOD0 materials onto them by mesh name).
  Ring-kit parts among these are already placed textured by
  BANNON_RING_2K (ring_mat/apron/led_apron/posts/ropes/barricade/floor/
  mattress/titantron/stairs).
- `assets/images/shows/<show>/` — 17 shows x logo/apron/titantron
  (+ floor/wall for 6 flagships), 80 files, 4.03 MB. Per-show art,
  already wired to apron/tron surfaces by the reskin/assembly bricks.
  Not arena-shell material textures.
- `assets/ring/` — bannon_ring.glb + mat logo/fire PNGs. Ring, not shell.
- `assets/creation/` — creation parts/face-paint/morphs + 
  `wwe2k26-titantrons.json` (225 entrance titantron names, registry
  only, no arena textures).
- `top-rope/assets/bundles/` — anim26 (171), base2k (9), zoning, mdickie,
  overgrowth, roster zips. No arena texture bundle. top-rope arena files
  are spawn-world JS + 2K22 havok JSON, no textures.
- `assets/data/wwe2k26-arena-definitions.json` — 197 ArenaDefinitions
  with slot part-files (Stadium / Header / Curtain / Wall_L / Wall_R /
  Floor / Titantron / Ceiling_Lighting / Barricade / Fence / Skydome).
  This is the map for fetching the missing shell pieces (below).

## Other repos checked (API trees, no clones)

- `mhvnsnt/Bannon-play` — same reference arena set plus 13 extra GLBs
  not in Bannon-game (announcer table variants, silver stairs,
  2910_bw_entrance, hollywood star door, desk_booker/wade seated, etc.).
  No arena2k26, no texmap, no shell textures.
- `mhvnsnt/Bannon` (archive, tree truncated at 50,676 entries) —
  `2k26-raw/extracted/2k26/arena-defs/` ArenaDefinition jsfb files +
  bakedfile02/50 CAKs. No extracted arena textures in the visible tree.
- `mhvnsnt/WWE-2k-repo` — raw CAK pieces + catalogs
  (`assets/reference/wwe2k26/*-catalog.json.gz`, bf01/bf03 jsfb dirs).
  No extracted arena texture set; this is a fetch source, not held
  textures.
- `mhvnsnt/off-the-top-rope`, `mhvnsnt/WWE-2k26-bf100-wave2` — docs only.

## Exactly missing (no held mapping, do not invent)

94 of 110 arena2k26 meshes, 152,083 of 153,332 tris (99.2%):

- `shell_` 64 meshes / 124,435 tris — stadium shell: seats
  (`shell__Sta_Seat*`, `shell__Vip_BoxSeat*`), hallways, exit signs,
  railings, fences, glass, rafters, upper level, polySurface* walls.
- `hdr_` 20 / 8,544 — stage header truss frames + `_movie_830_StageH`
  screens + ceiling ropes.
- `curt_` 4 / 9,624 — curtain + `_movie_830_Curtain` screen.
- `wallL_`/`wallR_` 6 / 9,480 — stage side walls + `_movie_830_StageR`.
- Plus `modern_ceiling_lighting.glb` textures (13 meshes) if/when it is
  wired in; it is currently unplaced.

The `_movie_830_*` names say header/curtain/walls came from one stage
set (movie 830); `shell_` is a Stadium slot part (FleetCenter_New family
per the floor provenance: floor.glb is FleetCenter RAW 2024). Their
source GLBs with materials were never landed — only the merged,
material-stripped arena2k26 assembly was.

## Ranked fetch list

1. Re-convert the source parts WITH materials, same route as the ring
   kit (bakedfile01.cak, mcd2glb + CAK .dds re-texture): Stadium
   (FleetCenter_New), Header, Curtain, Wall_L, Wall_R, Ceiling_Lighting
   part-files named in `assets/data/wwe2k26-arena-definitions.json`.
   Either land them as textured GLBs replacing the flat groups, or
   extract their .dds textures into
   `assets/models/2k26/arena/textures/` + texmap entries (drop-in ready:
   texDir honoured, RepeatWrapping on, both stems keyed). This is the
   only route that textures the shell correctly — UVs are already there.
2. WWE-2k-repo CAK catalogs (bf01/bf03/bakedfile100) to locate the exact
   Stadium/Header/Curtain/Wall jsfb + texture entries if bf01 alone does
   not carry them; Bannon archive `2k26-raw` arena-defs as cross-check.
3. Modding community arena packs (the .arenaprofile packs already in the
   repo — ERAS 26, WWE 2K26 FREE PACK byRev — ship ShowAssets; check for
   stadium/header texture sets) if the CAK route stalls. Verify any
   community texture against mesh UVs before mapping; name-only matches
   are not proof.
4. Interim visual lift that needs no fetch (separate lane, owner call):
   widen fallbackMaterial categories for shell mesh names (seat/exit/
   glass/hallway/railing) so the bowl stops reading as one flat colour
   while the real textures are fetched. This is dressing, not texture
   recovery, and must not be presented as the 2K26 materials.

## Drop-in contract for the fetch lane

Add files under `assets/models/2k26/arena/textures/`, add
`"<mesh>": {"map": "<file>", "normalMap": "<file>", "emissiveMap": "<file>"}`
under BOTH `arena2k26` and `arena2k26_lod` in
`assets/models/2k26/arena/texmap.json`. No code change needed.
`{"procedural": "screen"}` gives the Bannon canvas screen;
`{"hide": "..."}` hides a kit duplicate. Verify with
`BANNON_ARENA_2K.status()` (texmap true) and an in-engine capture.
