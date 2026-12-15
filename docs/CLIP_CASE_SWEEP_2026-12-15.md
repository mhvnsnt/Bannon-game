# Clip case sweep — 2026-12-15

Mixed-case clip filenames under `assets/moves/clips/` vs the case the shipped
loader actually requests. Base: `main` 29acc2c. Method: GitHub API tree
listing plus plain-text grep of the shipped `index.html` / `BANNON_v150.html`
and every `assets/moves/*.json` index. No repo code was cloned, run or built.

## How the loader requests clips (plain text, shipped html)

- `window.loadClipFor(name)` (both definitions in the shipped html):
  `key = base.toUpperCase().replace(/[^A-Z0-9]/g,'_')`, then fetches through
  `window.__clipJsonFetch(key, cdn)`.
- `fetchClipJson(clipName)` (retarget brick): `name = String(clipName).toUpperCase()`,
  then `__clipJsonFetch(name)`. The off-thread worker wrapper does the same
  uppercase normalization.
- `window.__clipJsonFetch(key, cdn)` fetches `assets/moves/clips/<key>.json.jgz`
  first, then `assets/moves/clips/<key>.json`, then the same `.json` path on
  the CDN base. The key is used exactly as passed, so every clip request that
  goes through the loader is for the ALL-UPPERCASE name. Paths are
  case-sensitive, so a clip that only exists under a mixed-case filename 404s.
- `clips_available.json` is loaded into an `AVAIL` set from both its `names`
  and its `keys`; `clipExists(c)` passes if `AVAIL[c]` or `AVAIL[KEYF(c)]`
  (uppercase-normalized) is present. The old manifest listed the mixed-case
  names in `names` and their uppercase forms in `keys`, so these clips passed
  the existence filter and then 404'd in the loader.

## Counts

- Files in `assets/moves/clips/`: 1,622 (1,619 `*.json.jgz` + 3 plain
  `MADE_PANTERA_*.json`), 1,619 distinct clip names.
- Mixed/lowercase clip names: 155.
  - `MADE_PANTERA_*`: 3 — would-404, already fixed before this sweep
    (byte-identical uppercase `.json.jgz` copies already on main; same blob
    SHA as the mixed-case originals, verified).
  - `T5DW_PANTERA_*`: 54 — would-404, fixed in this commit.
  - `T7_KING_*`: 96 — would-404, fixed in this commit.
  - `core`: 1 — exact-case OK. `BANNON_v150.html` fetches
    `assets/moves/clips/core.json.jgz` literally, exact case. (`index.html`
    fetches plain `core.json`, which does not exist in this repo, and falls
    back to the CDN copy; that is an extension/CDN issue, not a case issue,
    and is unchanged by this sweep.)
  - `index`: 1 — unrequested as a clip. No fetch of `clips/index.json.jgz`
    or `clips/index.json` exists in the shipped html (one comment mention
    only); it is a bundle/index file, not a loader clip.
- Would-404 fixed in this commit: 150. Exact-case OK: 1 (`core`).
  Unrequested: 1 (`index`). Already fixed earlier: 3 (`MADE_PANTERA_*`).

## Evidence the 150 are requested

All 150 appear exact-case as `"clip": "<name>"` entries in
`assets/moves/moveset_sources.json`, which the shipped html fetches
(`BANNON_MOVESET_SOURCES` brick: the active per-game moveset's clips enter the
variety pools). Pool picks go through `loadClipFor`, which uppercases, so the
request was for e.g. `T7_KING_BAK_TURASK_DVD.json.jgz` while the only file was
`T7_KING_Bak_turasK_DVD.json.jgz`. None of the 150 uppercase forms appeared
anywhere in the shipped html or the `assets/moves/*.json` indexes, and none
existed as files. The 3 `MADE_PANTERA_*` names additionally appear exact-case
in the shipped html, `fbx_move_map.json` and `roster_movesets.json`.

## What landed in this commit

- 150 byte-exact uppercase copies:
  `assets/moves/clips/<UPPERCASE>.json.jgz` for every `T5DW_PANTERA_*` (54)
  and `T7_KING_*` (96) mixed-case clip. Each copy's blob SHA equals its
  mixed-case original's blob SHA (raw bytes downloaded via the GitHub API,
  re-uploaded as blobs, SHA verified per file). Originals are untouched, so
  exact-case references and the mixed-case manifest names still resolve.
  Total added: 1,544,362 bytes of clip data (deduplicated by git where blobs
  repeat).
- `assets/moves/clips_available.json` regenerated in the same structure
  (`_note`, `generated`, `count`, `names`, `keys`; same indent-1 JSON
  formatting, verified byte-reproducible against the old file):
  - `names`: 2,268 = 1,769 distinct clip names actually in
    `assets/moves/clips/` after this commit (1,619 before + 150 uppercase
    copies) + the 499 `NM_*` names preserved from the previous manifest.
    The `NM_*` names have no file under `assets/moves/clips/` in this repo
    (there is no `assets/moves/no-mercy/clips/` here); the old `_note` says
    the loader resolves them elsewhere, and the only other route in the
    shipped fetcher is the CDN plain-`.json` fallback. Dropping them would
    have changed `clipExists` behaviour for NM moves, so they are preserved
    verbatim and flagged here instead.
  - Net vs old manifest: +155 names (150 new uppercase copies, 3
    `MADE_PANTERA_*` uppercase, `AKI_BACK_ELBOW`, `AKI_SPINNING_ELBOW`),
    0 removed. `count` 2,113 -> 2,268, `generated` -> 2026-12-15.
  - `keys`: loader-normalized (uppercase, non-alphanumeric to `_`),
    deduplicated, sorted: 2,115 (+2 vs old, 0 removed). The old `keys` had
    the K26 block appended unsorted at the end; the regenerated list is fully
    sorted, same set plus the 2 new AKI keys.
- This doc.

## Remaining 404 risk (honest)

- Case: none known left in `assets/moves/clips/`. Every mixed-case clip now
  either has a byte-identical uppercase copy (153: 150 here + 3 MADE_PANTERA
  earlier), is fetched exact-case (`core`), or is not fetched as a clip
  (`index`). A clip added later under a mixed-case name without an uppercase
  copy would reintroduce the bug; the loader uppercases unconditionally.
- Not case, unchanged by this sweep: clip names with no file at all (the
  phantom equip names the manifest exists to filter), the 499 `NM_*` names
  with no file in this repo (CDN fallback only, unverified here), and
  `index.html`'s plain `core.json` fetch (no such file in this repo; CDN
  fallback). `BANNON_v150.html` already fetches `core.json.jgz` first.
