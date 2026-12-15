# Alt-sources conversion batch: Toribash — 2026-12-15

Source: old `mhvnsnt/Bannon` (read-only archive, issue #718)
`alt-sources/toribash/Toribash-5.76/app/data/`, fetched blob by blob via
GitHub API and verified against the catalogue git blob SHAs
(`docs/ALT_SOURCES_CATALOGUE_2026-12-15.md`: toribash 6,609 files / 0.397 GB).
Only file-given names; no arena/roster/move-index files touched.

Landed in this batch (registry with per-file source path, blob SHA, bytes,
SHA-256: `assets/models/props/toribash/registry.json`):

- 27 `.obj` props converted to GLB with trimesh 5.2.5 into
  `assets/models/props/toribash/` (2,196,072 bytes total). Every GLB was
  reload-verified with trimesh (vertices and faces > 0; e.g. `tori.glb`
  6,984 verts / 12,296 faces, `snowman.glb` 5,178 / 6,704). No `.mtl`
  files exist in the archive tree, so these GLBs are geometry-only; that
  is stated plainly, materials/textures are not claimed.
- 82 `.wav` impact/pain/grip sounds landed byte-exact into
  `assets/audio/toribash/` (incl. `female/` subfolder), 7,869,738 bytes,
  each header-verified (channels/rate/frames/duration in registry).

Board count: alt-sources converted+wired entries 0 -> 109 files from this
source (of 6,609 toribash files; `.tga` 4,662, `.tbm` 1,274, `.rpl` 109,
`.lua` 111 remain for later batches). Percentages move only on in-game
play proof, which is still owed; this batch is loader-verified, not
play-proven.
