# Repo Registry — the Bannon repo family

**This file is the single source of truth for where the project's files live.**
A future lane that needs a pack reads this file first. If a pack is not in
this registry, it does not exist as far as the project is concerned.

Approved by Mars, 2026-12-06: do it the industry way, and keep it organized
and connected so no repo gets lost or disconnected.

## The rule

- **Bannon** holds the game: code, engine, creator, docs, and the
  **converted/wired game data** (motions, move previews, staging, and the
  2K reference data already landed there).
- **WWE-2k-repo** holds the 2K reference data landed so far (it mirrors
  much of Bannon's reference data).
- **Every new big raw pack gets its own repo.** One repo per big raw pack,
  **none over 100 GB**. A pack that would push a repo past 100 GB goes in
  its own repo instead.
- **Do not move already-landed files** out of Bannon or WWE-2k-repo. This
  plan applies to new big packs going forward.
- The registry IS the connection. Every entry below lists its purpose, its
  contents, and the Bannon paths that reference it, so any repo can be found
  from this file alone.

Why: GitHub is built for code. It blocks any single file over 100 MB and a
single push over 2 GB, and says repos should stay under 5 GB. The big game
studios do not put a whole game in one git repo — they run Perforce for art
and assets (terabyte depots, built for binary files) and Git for code. Our
free version of that is: code and converted data in Bannon, each big raw
pack in its own repo, and this registry tying them together.

## The repos

| Repo | Purpose | Size (2026-12-06) | Main head |
|---|---|---|---|
| `mhvnsnt/Bannon` | The game: code + converted/wired data + 2K reference data landed so far | 99,987,956 KB (~95.4 GiB) | `b7671d10` |
| `mhvnsnt/WWE-2k-repo` | 2K reference data landed so far | 77,108,035 KB (~73.5 GiB) | `9bcb27b7` |
| `mhvnsnt/WWE-2k26-bf100-wave2` | bf100 wave-2 raw files (empty for now) | 0 (empty) | — |

Sizes are the GitHub API `size` field (KB), read 2026-12-06. Bannon is
already at the line (~95 GiB) — that is why no new big raw pack goes into
it. The wave-2 repo exists so wave 2 never has to.

## Bannon — `mhvnsnt/Bannon` (private)

- **Purpose:** the game itself. Code, engine, creator, docs, and the
  converted/wired game data.
- **Contents:** the full game source and web build (`BANNON_v150.html`,
  `moveset-creator/`, engine files), docs, tools, and the 2K reference
  data landed so far — bf100 wave 1 (`assets/reference/wwe2k26/bf100-wave1/`,
  18,876 files, 11.5 GB), bf01/bf03 remainder, bf52, bf56/bf57/bf90
  videos, the 1,027 move previews, the 4,394 converted motions, staging,
  and the MDickie teardown (including the Android APK sources).
- **Connects to main:** this IS main. The registry lives here at
  `docs/repo-registry.md`.

## WWE-2k-repo — `mhvnsnt/WWE-2k-repo` (private)

- **Purpose:** the 2K reference data landed so far, kept alongside Bannon.
- **Contents:** mirrors much of Bannon's reference data under the same
  paths (`assets/reference/wwe2k26/`), including bf100 wave 1, the bf01/bf03
  remainder, bf52, bf56/bf57/bf90 videos, and the 1,027 move previews.
- **Connects to main:** the two repos are twins for reference data — the
  same paths exist in both. Bannon paths that reference it:
  `assets/reference/wwe2k26/` (the whole reference tree). Anything landed
  in one is landed in the other; the landing lanes verify blob SHAs across
  both.

## WWE-2k26-bf100-wave2 — `mhvnsnt/WWE-2k26-bf100-wave2` (private)

- **Purpose:** the home for the bf100 wave-2 raw files. Created 2026-12-06
  under the repo-size plan; **empty for now** — wave-2 content is blocked
  on disk and lands later.
- **Contents (when landed):** the rest of bakedfile100 — CAS (44.75 GB),
  Arena (8.11 GB), UI (4.23 GB), MaterialLibrary (3.79 GB), Pedestrians,
  Logo, and the rest. About 90,420 files, ~63 GB expanded. (bf100 total:
  109,297 files, 74.4 GB expanded; wave 1 took 18,877 files / 11.5 GB.)
- **Connects to main:** this registry entry is the connection. Bannon
  paths that reference it: the wave-1 sibling prefix
  `assets/reference/wwe2k26/bf100-wave1/` (wave 1 of the same pack, in
  Bannon) and the bf100 manifest chunks
  (`bakedfile100-manifest-chunk{0..25}.tsv`, on the Oracle VM under
  `/data/2k/extracted/`), which cover both waves. The repo's own README
  points back here.
- **Status:** created, empty. Wave 2 is blocked on disk (VM 5.4 GB free;
  extraction needs ~63 GB) and on nothing else — it lands here, not in
  Bannon, when the disk frees up.

## Future pack repos (planned, not yet created)

Any new big raw pack gets its own repo under this same rule. Naming:
`WWE-2k26-<pack>` or `WWE-2k26-<pack>-<wave>`. Known pending packs:

| Pack | What it is | Size | Status |
|---|---|---|---|
| bf51 | DLC/extra layer CAK (12.89 GB) | 12.89 GB CAK | Torrent in progress |
| bf52 remainder | 2,151 entries not yet landed | 6.52 GB expanded | Blocked (source dead + no disk) |
| bf60 / bf61 / bf80 | Behind bf51, unreachable | Unknown | Blocked behind bf51 |
| bf58 | Patch 1.10, Steam-only | 940 MB | Steam-only, no non-Steam source |

When one of these lands, it gets its own repo (or, if it is small enough
to fit under the 100 GB line in an existing repo, it may go there — the
lane decides and records it here).

## How to add a new pack repo (for future lanes)

1. Create the repo under `mhvnsnt`, private, named
   `WWE-2k26-<pack>` or `WWE-2k26-<pack>-<wave>`.
2. Add a README that says what pack it holds and points back to this
   registry (`https://github.com/mhvnsnt/Bannon/blob/main/docs/repo-registry.md`).
3. Add an entry to this registry: purpose, contents, size, and the Bannon
   paths that reference it.
4. Land the pack's files in the new repo only — never in Bannon or
   WWE-2k-repo.
5. Update this registry with the final size and main head once the pack
   has landed.

## What never happens

- No repo goes over 100 GB. If a pack would push one past it, the pack
  gets its own repo.
- No big raw pack goes into Bannon or WWE-2k-repo from here on.
- No already-landed file is moved out of Bannon or WWE-2k-repo.
- No pack repo is created without a registry entry. A repo with no entry
  here is a lost repo — that is the failure this file exists to prevent.
