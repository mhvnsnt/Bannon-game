# PULL — western-heart creation suite into Bannon

**Pulled:** 2026-11-21/22 by pull-in lane A (Phase 2).
**Source:** `mhvnsnt/western-heart`, branch `main` @
`9c3461db41ff00decc216391ef35fcd8c7e57280` (2026-11-21T22:47Z).
**Method:** GitHub raw API only (the repo is 24.8 GB — never cloned).
Every file below was verified against the tree API by size + git blob SHA
before landing (see `fetch-manifest.json` in the lane workdir).
**Wiring:** `tools/bricks-2k26/BANNON_WH_CREATION.html` registers
face/body/parts/hair providers with `window.BANNON_CUSTOMIZE` when the
engine exists, and no-ops honestly when it doesn't.
**Reconciliation:** `docs/CUSTOMIZATION-RECONCILIATION.md`.

## What landed (1,962 pulled files, 109.7 MB)

| Area | Files | Size | Contents |
|---|---|---|---|
| `assets/vendor/creation-suite/` | 42 | 0.6 MB | The shared ESM package, verbatim: `src/` (20 files — DNA v2, procedural morphs, attire slots, 2K22 CAW slot map, movelist editor), `test/` (7), `ui/` + `ui2/` code (12), `package.json`, `README.md`, `closet-registry.json`. See its own `PULL.md`. |
| `assets/creation/western-heart/templates/` | 15 | 17.7 MB | 9 WWE-style template bodies (3 Heavyweight / 3 Cruiserweight / 3 Women's) as GLBs (~2 MB each) + `body-templates.json`, `morph-sliders.json` (84 sliders: 32 body + 52 face, baked as 168 `<id>+` / `<id>-` morph targets), `face-presets.json`, `face-parts.json`, `skin-tones.json` (12 tones), `README.md`. |
| `assets/creation/western-heart/` catalogs + docs | 81 | 18.0 MB | `PARTS-REGISTRY.json`, `parts/PARTS-INDEX.json`, `parts-converted/CATALOG.json`, `creation-suite-ui/data/parts-catalog.json` (7,744 entries), `create-fighter/data/PARTS-INDEX.json` (8,002), per-game catalogs (no-mercy, wmxix, defjam, tekken7, tekken5/6), `PARTS-STATUS-2026-11-02.md`, `HAIR-WIRING-STATUS-2026-11-08.md`, `PARTS-CLOTHING-SYSTEM-SPEC.md`, `CUSTOMIZATION-JSON-SCHEMA.md`, `wwe2k-caw/` research docs, `creation-suite-ui/` code (index/js/css). |
| `assets/creation/western-heart/parts/` geometry | 1,808 | 73.3 MB | Parts WITH geometry: No Mercy (303 GLBs + 303 converted GLBs + 303 OBJs + 379 textures), Tekken 7 hair (62 GLBs + 33 textures) + skull mask, AshLane (40 GLBs), hair (CC0/toon/Quaternius), eyes (3 GLBs), accessories (8 GLBs), superhero (4), headwear (1), eye-library PNGs, DOA catalog entries. 734 GLBs total in this package. |
| `assets/creation/western-heart/tools/` | 3 | — | `convert_no_mercy_parts.py`, `build_no_mercy_catalog.py`, `gen_registry.py` — the converters that produced the pulled data (provenance). |

Plus, authored by this lane (not WH files):
`geometry-status.json` (fresh per-part readiness count + the 1,531-entry
provider index — see below), `tools/bricks-2k26/BANNON_WH_CREATION.html`
(providers brick), `tools/bricks-2k26/BANNON_CUSTOMIZER_DELEGATE.html`
(old-suite delegation), `docs/CUSTOMIZATION-RECONCILIATION.md`,
`assets/vendor/creation-suite/PULL.md`.

## Fresh geometry count (supersedes the 2026-11-02 audit)

The 2026-11-02 audit said 66.5% of parts were geometry-pending. That is
stale: Tekken 7 hair (33 items, 62 GLBs) and more landed after it. This
pull re-counts every catalog at the source SHA with WH's own
`slotmap.js` rules (`geometry-status.json`, built by
`build_geometry_status.py` in the lane workdir):

- **Suite catalog** (`parts-catalog.json`, the UI's catalog): 7,744 entries —
  ready-mesh 1,840 (23.8%), ready-texture 3,268 (42.2%), blocked 2,636 (34.0%).
- **Create-fighter index**: 8,002 entries — ready-mesh 1,857, ready-texture
  1,484, blocked 1,583, record-only 3,078.
- **Def Jam**: 1,201 preview-only (POINTS topology — not wearable mesh) +
  1,423 blocked, 0 pulled. The conversion pass is still owed.
- **WMXIX**: 0 ready-mesh, 1,477 ready-texture, 1,213 blocked (YMG decode owed).
- **No Mercy**: 303 ready-mesh + 379 ready-texture, 0 blocked — all pulled.
- **Tekken 7**: 34/34 ready-mesh, all pulled (62 hair GLBs + 2 face-hair
  GLBs + skull mask).
- **Provider index**: **1,537 entries with geometry in this repo**
  (773 mesh + 764 texture). This counts catalog entries, not distinct
  physical parts — the same part appears under different ids in different
  catalogs. By source: No Mercy 1,364, Tekken 7 100, AshLane 40, CC0 hair 11,
  rest small. By slot: full_body 907, face 388, hair 77, unmapped 75
  (WH's rule: never dropped, never guessed into a slot).

Catalog totals overlap (the same part in several catalogs) — do not sum
them. The provider index is deduplicated by id and is the honest
"what can be equipped" list.

## What was NOT pulled (and why)

- **Def Jam geometry** (`parts-converted/defjam/`, 122 MB): POINTS
  primitives, not wearable mesh. Catalogs pulled; geometry stays pending
  until the mesh-topology conversion lands.
- **WMXIX geometry** (`parts/wmxix/`, 53 MB): YMG decode pending; catalogs
  pulled, geometry stays pending.
- **Masks / Megami sets** (199 MB): WH-character-specific (Megami, Mariposa
  monarch/default) — not general creation parts.
- **KayKit adventurers** (43.9 MB): generic fantasy assets, not wrestling.
- **Decal library** (WH canon character decals): WH-character-specific.
- **Proof screenshots/video** (`proof/` dirs, ~4.5 MB): WH's own proof
  images, not needed in Bannon.
- **Body-morphs / MPFB2 data**: owned by pull-in lane D (morph systems).
- **Moveset data** (`moveset-library-2k19.txt`, movelist re-point): owned by
  pull-in lanes F/G. The package's `movelist-editor.js` IS vendored
  verbatim but is NOT wired — it targets WH's schema, and Bannon's
  358-slot schema + `moveset_priority.json` is the target contract.
- **Creation-suite UI demo/proof** (`creation-suite-ui/demo/`,
  `proof-pass/`): WH-wired demo assets; the UI code itself is pulled.

## License facts (recorded only — licensing never blocks a pull)

- The creation-suite package is `UNLICENSED`, private, by the same owner
  (mhvnsnt) — an internal shared package designed for Bannon import.
- **Template GLBs are MB-Lab bakes — WH records them as AGPL-3.0
  (MB-Lab database).** The MPFB2/CC0 re-bake is the clean path (WH's own
  doc flags this; pull-in lane D owns morph data). Recorded as a fact,
  not a block, per Mars's 2026-11-21 order.
- WH `morphs.js` / `facemorphs.js` cite MPFB2 (CC0 data) and Google GNM
  (Apache-2.0) as their sources.
- T7 hair / No Mercy parts are game-extracted data, pulled under Mars's
  standing game-pull authorization (2026-11-19 decode order, 2026-11-21
  licensing order).

## Pending (not this lane)

- Def Jam mesh-topology conversion (1,201 POINTS entries) + WMXIX YMG
  decode (1,213 blocked) — the two conversion passes that unlock the
  pending two-thirds.
- Eyes: only 3 real eye meshes; eye socket offsets unwired (WH audit).
- Tattoos: 0 entries in either catalog file — an absent category.
  Scars: 0 true entries. Facial hair standalone: 0 entries.
  (`face-parts.json` `part_ref` values match 0 catalog ids — WH audit;
  re-pointing needs verification, not guessed mappings.)
- Movelist editor re-point to Bannon's 358-slot schema (lanes F/G).
- CUSTOMIZE engine v1.1.0 landing (customization lane) — the providers
  in this pull register the moment it exists; until then they no-op
  honestly and the direct API (`BANNON_WH_CREATION.*`) is the path.
- `parts`/`hair` provider consultation in the engine (v1.1.0 consults
  only face/body providers) — engine-side follow-up or EDIT-screen
  direct calls.
