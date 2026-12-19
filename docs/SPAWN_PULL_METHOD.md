# Spawn pull — Bannon / Top Rope pointer

Two Savi Spawn games land in this repo, byte-exact, each with
`SPAWN_PULL.md` + `SPAWN_PULL_MANIFEST.json` (per-file sha256) beside
the tree:

- **bannon** (Bannon den, git.spawn.co/@mhvnsnt/bannon.git) →
  **`spawn/bannon-den/`** (first landing Dec 18, 2026: 7928e57e, 109 files)
- **top-rope-broken-architect** (git.spawn.co/@mhvnsnt/top-rope-broken-architect.git) →
  **`top-rope/spawn-world/`** (first landing Dec 18, 2026: f9d6c678,
  350 files, spawn head 5a698a4f). Owner order Dec 18: Top Rope
  converges INTO Bannon, not a separate thing; wiring proceeds from
  this copy.

Repeat after every Savi round, same session, land main, verify, sweep
the local clones. Full permanent method + landing tool live in the
master index repo:

- **mhvnsnt/m-spawn → `docs/SPAWN_PULL_METHOD.md`** (route, access,
  failed routes, verification)
- **mhvnsnt/m-spawn → `tools/spawn_pull_land.py`** (parameterized
  one-commit landing via GitHub git-data API)

These games: `--game bannon --repo mhvnsnt/Bannon-game --dest spawn/bannon-den`
and `--game top-rope-broken-architect --repo mhvnsnt/Bannon-game --dest top-rope/spawn-world`.
Spawn agent @@muse_for_mhvnsnt is editor on both; token stays private
at `~/.config/spawn-agent/token.json` via askpass, never in any repo.
