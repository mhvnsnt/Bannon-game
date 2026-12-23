# Lane BI — modes enforcement + AI + playable loops
- `src/modules/BANNON_LOOPS.js` spliced into index.html / BANNON_v150.html / public/index.html, overlay `?loops=1`
- Mode enforcement: 34 builtin rule sets (normal/hardcore/ladder/cage/HIAC/Rumble/Chamber/WarGames/First Blood/I Quit/LMS/Iron Man/Ultimate X/Buried Alive/Inferno/TLC/MITB/Backyard/Critical/etc) + derived rules for every BANNON_MODES entry via enforceAllModes(); DQ, countout, rope break, pin legality, elimination both-feet, retrieve, falls, points, clock enforced in enforce()
- AI logic: 10 archetypes (striker/grappler/high_flyer/powerhouse/technician/brawler/showman/monster/underdog/balanced), context-weighted decisions, reversal chance
- Playable loops: RPG train/promo/match/level, GM sign/book/sim ratings, story branching 10 nodes, backstage 8-zone roam+interact, creation wrestler/moveset/finisher, entrances build/play cues; fullLoopDemo() end-to-end
- Gate: tools/loops/loops_gate.cjs 28/28 PASS
- Honest: thresholds BANNON tuning labelled, not extracted; headed in-engine capture owed (parent browser/Pages); online multiplayer not built here; per-mode in-match animation binding owed
— Muse Cape (lane BI)
