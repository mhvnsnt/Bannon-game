# Alt-sources conversion batch: Fire Pro theme music 1/3 — 2026-12-15

Source: old `mhvnsnt/Bannon` (read-only, #718)
`alt-sources/firepro/Fire.Pro.Wrestling.World.v2.15.2/game/dlc_assets/theme_music/`
(60 UnityFS AudioClip bundles, 163,032,986 B). Only file-given names.

Landed: first 20 bundles `bgen_006`–`bgen_025` converted to Ogg Vorbis
(q5) in `assets/audio/firepro/theme_music/` (18,018,562 B). Method:
UnityPy 1.25.4 extraction, FSB5 decoded with FMOD (fmod_toolkit, NOSOUND
output), FFmpeg encode, ffprobe codec-verified; durations 33.6–54.3 s
match source AudioClip lengths (registry.json in folder, per-file source
blob SHA/bytes/SHA-256/duration).

Remaining: 40 bundles (`bgen_026`–`bgen_050`, `scp_bgm059`–`scp_bgm073`)
in batches 2–3, same route. Board % moves only on in-game play proof.
