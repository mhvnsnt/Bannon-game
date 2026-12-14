# WMXIX CAW parts — catalog only (the parts themselves are still on the ISO)

## Files

| File | What it is |
|---|---|
| `files.tsv` | Full per-file catalog: 2,690 rows (`path`, `size`, `bytes`, `type`). Copy of `teardown/wmxix/caw-parts/files.tsv`. |
| `CATALOG.md` | Human-readable summary: counts by extension, content signature, and top-level dir. Copy of `teardown/wmxix/caw-parts/CATALOG.md`. |
| `mat-legends-caw.json` | Western Heart's wiring index for the same catalog (by extension + by category). Copy of `customization/mat-legends-caw.json`. The by-category counts are the quickest way to see what the library holds. |

## What the library holds (from the catalog)

- **2,690 files, 54.3 MB total** (streamed from the ISO 2026-10-13).
  1,470 `.tex` part textures, 1,200 `.ymg` part meshes, 8 `.ycg`, plus
  artist working files (2 `.tga`, 2 `.psd`, 2 `.tpl`, 1 `.tm2`, 1 `.tpg`,
  1 `.txt`).
- **Layout:** `edit_data/MODEL/{Man,Woman}/{Category}/{style}_{variant}/{l0,r0}.ymg`
  — 10 categories: Elbow, Face, Gears, Gloves, Hair, Knee, Lower_Body,
  Shoes, Upper_Body, Wrist. Style counts (Man): Face 77, Hair 76, Gears
  140, Upper_Body 62, Lower_Body 25, Shoes 22, Gloves 12, Knee 6, Elbow 5,
  Wrist 4. Woman similar (Face 76, Hair 77, Lower_Body 23, Shoes 28).
  Textures live in `edit_data/TEX/64gara/` (1,469 files). `edit_data/COL/`
  holds 8 `.ycg` (2 × 2,356 B skeleton-size + 6 small palette/override
  files, content not decoded).
- **Formats:** part meshes are YOBJ (v00030001 ×754, v00040001 ×175,
  v00040002 ×32, v00040003 ×31, + small counts of other versions) — the
  same YOBJ family as the wrestler models. 202 files are DUMY placeholders
  (no geometry). Part textures are GameCube TPL / `.tex` — decodable with
  the proven `decode_tpl.py`.
- **One part was actually decoded:** the elbow CAW part
  (`objs/elbow_me0_000_l0.obj`, 148 verts, 113 tris) renders coherent —
  the rigid-part YOBJ decode is proven. The other 1,199 part meshes were
  cataloged, not extracted.

## What Bannon's creation suite can use today

**The catalog, not the parts.** Bannon's creation suite
(`src/components/wwe2k/BodyPartsScreen.tsx`, `UpperBodyScreen.tsx`,
`LowerBodyScreen.tsx`, `docs/CREATION_SUITE.md`) works with GLB models and
DNA payloads. The XIX CAW parts are YOBJ meshes on the ISO — they cannot
drop into the suite until they are extracted to OBJ/GLB. What the catalog
gives the suite today:

- A **part taxonomy** (10 categories × Man/Woman × styles) to mirror in
  the creation-suite part browser — the category structure is directly
  reusable.
- A **count/scope reference** for a future extraction lane (1,200 meshes
  + 1,470 textures is the size of the job).
- The **style-id scheme** (`m{C}0_{NNN}`, C = category letter) as the
  dictionary a created-wrestler save's part ids index into.

## Blocked

- **Part extraction needs the ISO.** The ISO (1.46 GB) is not on this VM
  and not on Mars's TeraBox — it lives in another agent's local working
  copy. The extraction path is proven (`extract_wrestlers.py` pattern +
  `decode_tpl.py`), but it cannot run here.
- **The created-wrestler SAVE layout is blocked** on a real Dolphin
  `.gci` memory-card dump (create a CAW with known values → export the
  save → diff against the part-id tables). Without it, field order,
  string encoding, and stats layout cannot be determined from the ISO
  alone. See `teardown/wwe-wrestlemania-xix/docs/CAW-EDIT-DATA-WMXIX.md`.
- **No part is wired into Bannon's suite by this lane.** The WH index
  (`mat-legends-caw.json`) is explicit that its own game consumer does not
  read the catalog yet either — part-level consumption is future creation
  suite work in both games.
