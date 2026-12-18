# Bannon — INFINITE Create-A-Wrestler (CAW slots / attire slots / layers)

Owner order 2026-11-22: way more creative-character CAW slots — at least 1,000,
really infinite. Attire slots infinite. Layers of images and clothing infinite.
Mix and match, do whatever, NO limitations of WWE 2K26 — surpass them, but get
everything from all the games and all the stuff mentioned 100%.

Status: workspace-only draft brick, headless-proven. Landing via GitHub connector
— see §6. Nothing is live in the playable build yet (append + deploy still owed).

## 1. Limits surpassed, per game

| Game / system | CAW slots | Image slots | Layers | Attires / superstar | Status |
|---|---|---|---|---|---|
| WWE 2K26 | 200 | 2,000 | 60 attire + 40 head/body | 2 | verified (2K Newsroom / Take-Two / Steam 2026) |
| WWE 2K25 | 100 | 1,000 | 60 total | 2 | verified (2K26 doubled from these) |
| WWE 2K24 | 100 | 1,000 | 60 | 2 | documented-only; public copy "hundreds" of parts |
| WWE 2K23/22/20/19/14, SvR | 100 | 1,000 | 60 | 2 | documented-only; 2K19 "thousands of parts" (whole Creation Suite) |
| Fire Pro Wrestling Returns | 500 | — | — | — | documented-only (survey: 327 roster + 500 CAW) |
| Virtual Pro Wrestling 2 | 16 | — | — | — | documented-only (survey: 98 wrestlers, 16 CAW) |
| Wrestling Empire | no published cap found | — | — | — | no-published-cap (not invented) |
| Casual Pro Wrestling | no published cap found | — | — | — | no-published-cap; CAW = body shape/colour, individually texturable attires, 30+ entrance themes |
| AEW Fight Forever | no published cap found | — | — | — | no-published-cap |
| Def Jam / WMXIX / TNA iMPACT | no published cap found | — | — | — | no-published-cap |

Bannon, every row: **Infinity (no cap)** — CAW slots, image slots, layers per
attire, attire slots per character. No published per-category part totals exist
for any 2K game; none are invented here. Per-category totals must come from
counting in-game or decoded parts tables.

## 2. What the new system allows

- **CAW slots: unlimited.** Dynamic list. Proven: 1,001 created, then 1,002
  past a lowered warning threshold — creation never refuses for count.
- **Attire slots per character: unlimited.** Proven: 1,001 attires on ONE
  character (ring / entrance / street / casual / championship / special /
  custom kinds). The old "2 per superstar" is gone.
- **Layers per attire: unlimited.** Proven: 250 layers on ONE attire
  (owner asked 100+). Ordered stack, later layers draw over earlier ones;
  reorder and remove keep z-order consistent.
- **Image / clothing layers: unlimited, by reference.** A layer stores a
  part id + image id + placement (x/y/scale/rotation/opacity/color) —
  never mesh/texture bytes. Images lazy-load by reference when an attire
  is opened. That is why "infinite" is honest: it is metadata, not art.
- **Mix-and-match across everything.** Proven: all 25 categories layered
  on one attire — hairstyle, beard, skin, face, eyes, eye color, eyebrows,
  eyelashes, teeth, tattoo, face paint, mask, top, bottom, shoes, gloves,
  hat, glasses, accessory, entrance-gear, belt, body-morph, skin-tone,
  image-layer, clothing-layer — each from any source character/model
  (Finn / Big Cass / Elias / Enzo in the proof). Nothing refuses for
  "wrong category" or "wrong character".
- **Hair rule kept from 2K26:** head/body is a separate stack on the
  character, not per attire — changing attire never changes hair.
- **Refusals (only the impossible ones):** empty part id; unnamed
  character; a part the resolver marks MISSING (refuses with the exact
  file/pack supply note, same contract as the CAS catalog lane);
  bad JSON / wrong-kind save data on load. An unresolvable part id with
  no resolver is accepted and flagged origin `unresolved` — never
  silently claimed as in-hand.

## 3. Superseded Bannon caps

The hair-growth brick and the CAS-parts brick both used a "practical cap
10,000 attire slots per character" as a memory bound. **That cap is retired
by this brick.** The only number left is a warning threshold (default
100,000) that reports estimated memory — it never refuses a creation.
`setWarningThreshold(n)` moves it; `setWarningThreshold(Infinity)` silences it.

## 4. Proof (headless)

File: `bannon-caw-infinite/bannon-caw-infinite.js`, tests
`bannon-caw-infinite/bannon-caw-infinite.test.cjs`.
`node --check` clean on both. **44 passed, 0 failed.**

- 1,000 CAW slots, then slot 1,001 (no 1,000 cap), then 1,002 past threshold.
- 1,000 attires on one character, then attire 1,001.
- 250 layers on one attire; z-order = stack order; 84 image references.
- All 25 categories on one attire, mixed across 4 source models.
- Head/body stack separate (2 layers, untouched by attire changes).
- MISSING part refuses with supply; resolved Bannon part layers; unresolved
  part flagged, not faked.
- Move/remove layer keeps z consistent; empty part id / unnamed character refuse.
- Save/load round-trip: 1,001 slots, 1,001 attires, 250 layers all survive.
- **Memory: 809,728 bytes of metadata for the whole proof vault**
  (1,001 slots / 1,001 attires / 278 layers / 84 image refs) — under 1 MB.
  Per-entry constants: CAW slot ~512 B, attire ~256 B, layer ~128 B,
  image reference ~64 B. Mesh/texture bytes are lazy-loaded and not counted.

## 5. What this brick does NOT do (coordinate, don't duplicate)

- **Part inventory lives elsewhere.** The every-part-swappable lane
  (`bannon-cas-swap`) and the full catalog lane (`bannon-cas-parts.js`)
  own the part list. This brick takes a part-resolver function or map, so
  any part they prove choosable is layerable here and any part they mark
  MISSING refuses here with the same supply note. No part list duplicated.
- **No render proof yet.** Layers are data + ordering only. Wiring into
  the render pipeline / character preview is a separate step.
- **No UI yet.** Creator picker UI that exposes 1,000+ slots and
  unlimited layers (search/filter/pagination — a flat list of 1,001
  attires is unusable) is owed by the creator UI lane.
- **No live play yet.** Nothing appended, nothing on the phone build.

## 6. Landing

[PR/branch to be filled in by the landing step — connector text-only,
binaries need a git-authed machine/VM.]

## 7. Still blocked, in plain words

- Parts tables not decoded: no per-category 2K26 part totals in hand, so
  the catalog is a seed (113 CAS parts named in decoded OrionRewards,
  14 named Street Fighter DLC parts, 10+10 Bannon-original hair/beard
  styles) — the infinite slots are real, the parts to fill them with are
  still being inventoried by the catalog/swap lanes.
- No render/preview wiring: layers exist as data; seeing 250 layers on a
  model in the game needs the render step.
- No creator UI for browsing 1,000+ slots/attires/layers.
- Append run + redeploy + phone census still owed before any of this is
  playable on the testable build.
