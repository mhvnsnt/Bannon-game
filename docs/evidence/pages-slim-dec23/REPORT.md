# BANNON slim GitHub Pages deploy (lane BL)

- Problem: Pages from `main/(root)` errored — repo tree ~5.0GB (assets ~2.63GB, top-rope ~1.95GB, docs ~271MB); builds cancelled/errored, site 404.
- Slim route: orphan `gh-pages` branch with only playable `index.html` (~10.7MB, exact blob reused from main, SHA-verified) + `.nojekyll` + README. **Total <1GB (approx 11MB).**
- Real assets: playable's built-in CDN refs — `raw.githubusercontent.com/mhvnsnt/Bannon-game/main/` (previewer arena/ring/crowd/referee/rigs, registries) and `mhvnsnt/Bannon/main/` (models/clips/audio fallback), vendor three.js CDN fallbacks. No procedural fallback added; no hand-tooled copy.
- Rebuild/redeploy: `python3 tools/pages/build_slim_pages.py --deploy` (gate: `python3 tools/pages/build_slim_pages.py`).
- Play: https://mhvnsnt.github.io/Bannon-game/ and `?moveset=1`, `?wire=1`, `?loops=1`.
- Headed proof: parent device-browser lane captures headed (subagent cannot operate live browser); verify real arena/crowd/referee + `BANNON_MOVESET_PREVIEW.assets` all true / failures empty, `BANNON_WIRE_ALL.counts()`.

— Muse Cape (lane BL)
