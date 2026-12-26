# Cross-game ALL wiring audit — Dec 26 2026
Sign: Muse Fringe. Owner: make sure using ALL cross-game files.

## Audit (Bannon-game main bdd910ff, tree 22,764 blobs)
Registry entries wired via src/modules/BANNON_CROSSGAME_ALL.js loaded by index.html,
catalog JSON assets/data/crossgame-all-registry.json. Total 1,188 entries:
Endorphin-Euphoria 29, GodWithin-Gang-HFF 19, Physics-Jolt 61, WWE2K26-systems 33,
Tekken7 12, Toribash 110, WrestlingEmpire 353, WWE2K22-2K19-creation 24 (=641 crossgame),
Tekken7-juice-cup 29, anim26-bundles 238, WWE-native 136, WWE-props85 112,
missing-props 31, sentinel registry 1 (943 clips, provenance only, never CAM-bound).
Categories: sound 343, props 341, systems 299, creation 104, physics 79, modes 22.
Before: 78/1,188 basenames referenced directly in index.html (undercounts inlined
systems: godwithin/jolt/euphoria/mdickie modules already in the single-file game,
and pattern-loaded audio banks). Rest was reference-only in packs/repo.
Now: all 1,188 exposed to game code window.BANNON_CROSSGAME_ALL with bySource/byCategory,
find/list/playSound/propUrl. Additive only, zero deletions.
Exact remaining: catalog-wired is not per-file gameplay integration; Savi-side integration
count separate (v900 394/641). Per-file gameplay use in Bannon menus/modes/physics
still to deepen per category; CAM bound unchanged 7,098/14,999 Bannon defaults.
