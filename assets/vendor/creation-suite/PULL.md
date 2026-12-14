# PULL — @mhvnsnt/creation-suite (western-heart) vendored into Bannon

**Source:** `mhvnsnt/western-heart`, branch `main` @
`9c3461db41ff00decc216391ef35fcd8c7e57280` (2026-11-21T22:47Z),
`packages/creation-suite/`.
**Method:** GitHub raw API, every file verified by size + git blob SHA.
**Status:** vendored verbatim (no edits). This is the package's own
recommended pull path (its DESIGN.md: "vendor-copy `src/` under
`vendor/creation-suite/` with the commit SHA recorded").

## Contents (42 files, 0.6 MB)

- `src/` (20 files): `dna.js` (DNA v2 recipe + v1 migration),
  `regions.js` (body regions + physics tuning), `body.js` (procedural
  morphs + bone scale), `secondary.js` (spring-bone secondary physics),
  `attire.js` (attire slots + sockets), `morphs.js` (MPFB/anatomy dial
  registries), `facemorphs.js` (GNM face params + presets),
  `slotmap.js` (Tekken-spine classification + readiness),
  `catalogs.js`, `parts.js`, `layering.js`, `menu.js`, `rigpose.js`,
  `rigswap.js`, `t7layout.js`, `t7material.js`,
  `wwe2k22-caw-slots.js` (49 KB CAW slot map), `movelist-editor.js`
  (65 KB WWE-style moveset editor) + its canon-wiring test, `index.js`.
- `test/` (7 files): `node --test` suite (not run in Bannon — see below).
- `ui/` + `ui2/` (12 files, code only): suite UIs + closet panel +
  viewer. Proof screenshots skipped (WH's own proof images).
- `package.json` (`@mhvnsnt/creation-suite` 0.1.0, ESM,
  peer `three >=0.160`), `README.md`, `closet-registry.json`.

## The ESM / r128 seam (read before importing)

The live Bannon game runs **three r128 UMD** via script tags
(`BANNON_v150.html`); this package is **ESM with peer three >=0.160**
and does `import * as THREE from 'three'`. There is no importmap and no
ESM three build in the game, so this package **cannot be imported
directly by the live game today**. It is vendored for:

1. **Reference** — the source of truth for the ported runtime core.
2. **Future ESM use** — when/if the game moves to ESM three, import it
   from here instead of re-pulling.

The working runtime is the plain-script port in
`tools/bricks-2k26/BANNON_WH_CREATION.html`, which adapts
`regions.js` + `body.js` + `dna.js` (sliders) + `attire.js` (attach)
to ES5-style script against the global r128 THREE (no
`fromBufferAttribute`/`getComponent` — added in r131). Every ported
table in that brick cites its WH source file.

## What is NOT wired from this package

- `movelist-editor.js` — targets WH's moveset schema; Bannon's
  358-slot schema + `moveset_priority.json` is the target contract.
  Re-pointing belongs to the moves lanes (F/G), not this pull.
- `secondary.js` (generated spring-bone jiggle rig) — the physics
  lanes (C1/C2/E) own secondary motion; the brick does not build
  spring rigs, to avoid double-driving bones with their work.
- `menu.js` / `ui/` / `ui2/` — WH menu flows; Bannon's EDIT screens
  (arcade side) own the UI and call the CUSTOMIZE engine + this
  brick's direct API.
- Tests were **not run** in Bannon (they import the ESM package +
  three; running them needs the ESM seam resolved). WH runs them
  with `node --test test/`.

## Reconciliation note

This package was built FROM Bannon's own DNA schema (`docs/DNA_SCHEMA.md`
+ `bannon_customizer.js` are its stated base; DNA v2 is a strict
superset and `migrate()` reads v1 saves). It is partly a re-import of
Bannon's own design, evolved. The reconciliation — what WH added vs
what Bannon already had — is in `docs/CUSTOMIZATION-RECONCILIATION.md`.
Do not duplicate Bannon's DNA system from this package; the brick maps
WH sliders onto Bannon keys (`BANNON_KEY`) instead.
