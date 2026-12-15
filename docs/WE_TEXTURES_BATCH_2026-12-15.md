# Alt-sources conversion batch: Wrestling Empire textures — 2026-12-15

Source: old `mhvnsnt/Bannon` (read-only, #718)
`alt-sources/wrestling-empire/Wrestling.Empire.v1.77/game/Wrestling Empire_Data/StreamingAssets/`
bundles `world` (8,691,834 B) and `sprites` (2,124,129 B), fetched by blob
SHA and verified. Extracted with UnityPy 1.25.4 (top-level Unity extractor),
Texture2D to PNG via Pillow, every PNG reload-verified. Only file-given names.

- `world`: 107 textures to `assets/images/wrestling-empire/world/`
  (20,806,584 B): canvas/mat/rope/apron/crowd/screen/sign/post/turnbuckle
  and Fed01-Fed08 texture sets.
- `sprites`: 132 textures to `assets/images/wrestling-empire/sprites/`
  (2,599,144 B): federation, label, button, controller-icon and meter art.
  (135 Texture2D objects in bundle; duplicate `Font Texture` names are
  suffixed in registry, count in registry is the landed count.)
- Registries with source bundle SHA, per-file bytes/SHA-256/dimensions:
  `registry.json` in each folder.

Next WE batches: `music` (93 AudioClips), `sound` (261 AudioClips),
`costumes` bundle (29,898,251 B, fetch retry owed after a stream error).
Board % moves only on in-game play proof, still owed.
