# Top Rope menus/UI pack — Lane 6, Jan 1 2027

Owner v1082 verdict (Jan 1 2027): menus really bad, terminal-script bare AI,
no art/UI/flair/overlays/cursor light-ups. Keep the main menu starting
in-match action (his intention). Menus transparent, action visible behind,
words readable, layout like WWE 2K26, human substance from decomps:
WWE 2K26, Def Jam, Backyard Wrestling, Japanese wrestling games, wired and
reskinned to his universe (Bannon / Marsnetwork).

This pack is attach-ready for Savi. It is the wiring + layout layer on top of
pre-done source structure. It contains **no retail-derived bytes** and **no
hand-drawn substitute art**: every art slot is a named slot that extracted
source textures / his renders drop into (see `03_LAYOUT_SPEC.md` §Art slots).
Until a slot is filled it stays transparent — never a flat procedural shape.

## Files
- `01_HELD_AUDIT.md` — what we actually hold, counted, zeros plain.
- `02_PREDONE_SOURCES.md` — pre-done tools/decomps/recomps, pinned by HEAD.
- `03_LAYOUT_SPEC.md` — the menu system spec (transparent over live match).
- `04_SAVI_WIRING_CHECKLIST.md` — attach steps + proof gate.
- `menu_spec.json` — machine-readable screens/tiles/states/transitions.
- `menu_module.js` + `menu.css` — drop-in overlay module (mouse/keyboard/
  gamepad, cursor hover/focus/press light-up states, transitions).
- `fetch_predone.py` — verifies pinned upstream HEADs; pulls small docs only.
- `tests/gate.cjs` — spec/module gate (node, no deps).
- `MANIFEST.json` — sha256 + sizes for every file above.

## Laws applied
Pre-done first, no scratch/hand-tool substitutes; all-2K26 base with his
stuff on top; retail bytes never in the public repo; additive landing, zero
deletions. Disk was 64% at build time — no bulk clones, pins + small docs.

— Muse Fringe
