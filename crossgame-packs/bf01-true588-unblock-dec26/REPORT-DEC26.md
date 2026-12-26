# bf01 true588 unblock — Dec 26 2026 — Muse Fringe
Owner: get all partials/no-clips done, everything WWE2K26. Zero deletions, private.

## Exact state (verified Dec 26)
- Staged bf01 subset (96 banks pulled Dec 20) is NOT true588: 329 new clips all
  CaeAdvanced sentinel 65535, CAM-motion new = 0. True588 MotionArea banks were
  never staged.
- True588 workflow physics-playground-pwa oracle-bf01-true588-extract.yml run
  50662174720 FAILED Dec 20: Oracle root 290G 100%, 15M free, disk guard 8GB.
- Runner oracle-ppp OFFLINE Dec 26 (GitHub API). SSH egress from this VM blocked
  (proxy closed). fg-01.bin 61.9GB exists only on Oracle /data/2k; only parts
  000-073/626 elsewhere. GitHub-hosted/Kaggle/local extraction therefore has no
  source file to extract — not a tooling gap, a source-location gap.
- True588 list alone does NOT cover the 320 unresolved: only 28/263 unresolved
  motions are in it. Swanton 45141/45165/45156, springboard swanton 45518,
  running swanton 42113, ring-in 37500, corner springboard spear 45725
  (records 169 "Corner Springboard Spear 1" + 8441 "...2") are outside true588.

## Unblock built
- Union targets: 145 banks / 823 motions = true588 96/588 + 320 unresolved
  records (263 motions, 49 extra banks). targets145.tsv in pack.
- New workflow oracle-bf01-expanded145-extract.yml (physics-playground-pwa):
  CAK (~4.32GB) + output + Wine Temp in /dev/shm (7.9G tmpfs), bypassing full
  root disk; shm gate 6GB; no /data deletion; planner totalFiles=145,
  cak-verify ok:145, motion-ID verify 823/823, upload release
  oracle-bf01-expanded145-2026-12-26, CAK+shm wiped after.
- NOT dispatched Dec 26: GitHub token lacks workflow scope (PUT workflow 404),
  runner offline. Workflow file landed in Bannon-game pack; parent/other crew
  with workflow scope pushes it to physics-playground-pwa + dispatches, or
  runner returns and existing true588 runs after disk freed (covers 96/588
  only). When release lands: download 145 .clips, K26Decode+fast_convert
  locally (proven Dec 19-20), bundle anim26_57+, attach Savi, replace
  substitutes (corner spear crossbody first), CAM bound recompute.

## Still exact-open until release lands
320 unresolved records / exact swanton, ring-in, corner spear clips NOT yet
extracted. No substitutes packed as exact. Runner return is the single gate.
