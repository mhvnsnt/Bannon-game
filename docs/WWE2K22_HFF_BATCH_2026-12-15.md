# Alt-sources conversion batches: WWE 2K22 materials + Human Fall Flat partial — 2026-12-15

Sources: old `mhvnsnt/Bannon` (read-only, issue #718) `alt-sources/wwe2k22/`
(11,931 files / 5.701 GB) and `alt-sources/human-fall-flat/` (45 files /
2.280 GB). Only file-given names. Arena, roster and move-index files were
not touched (other lanes own those).

## WWE 2K22 (material layer + inventory)

- All 806 non-Arena `.mtls` material definitions (Props 325, Belts 308,
  Characters 173) fetched by blob SHA, `MTLs` magic verified, string
  tables parsed to `assets/data/wwe2k22/materials.json` (936,503 bytes):
  material names, shader parameters and texture references, all
  file-given strings, with source blob SHA/bytes/SHA-256 per file.
- `assets/data/wwe2k22/inventory.json`: 478 Props/Belts/Characters
  folders, 5,751 files, 1,882,328,262 bytes, per-folder extension counts.
  This is the map the `.mdl`/`.tex` conversion batches work from.
- Not claimed: `.mdl` geometry and `.tex` textures (TEX! header checked
  side by side on `nameplate_metal.tex`; conversion needs the 2K
  CakeView-class route, not a guessed decode). Those remain the next
  2K22 batches, now with their material layer wired.

## Human Fall Flat (partial tree)

- The extracted `partial/` tree is 21 small files; the game itself is a
  24-part split `.rar` (2,279,569,572 bytes) still to reassemble.
- All 17 `debugshortcuts` language files converted to structured JSON
  (8 sections each) at `assets/data/human-fall-flat/debugshortcuts.json`
  (131,494 bytes), with source path/blob SHA per language.
- Not claimed: physics/grab extraction. Next HFF batch: reassemble the
  24 parts (7-Zip), then AssetRipper/UnityPy extraction, coordinated
  with the M-Endorphin physics work.

Board counts: alt-sources entries converted+wired this lane so far:
Toribash 109 + WWE 2K22 materials 806 + HFF 17. Percentages move only on
in-game play proof, still owed.
