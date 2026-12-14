# JoltPhysics.js — version pin (L5b, CEILING-COMPLETION, 2026-11-17)

## Pinned version

| Field | Value |
|---|---|
| npm package | `jolt-physics` |
| Pinned version | **1.1.1** (npm `latest`, 2026-10-23) |
| npm tarball sha256 | `b62b378b1fd527a049fd8324da4e09079356477c9cd6975cfb40bf3d9386571c` |
| Vendored file | `vendor/jolt/jolt-physics.wasm-compat.js` (3,231,626 B) |
| Vendored file sha256 | `34b3660f914ea23d196ae0b7e0014bab08e2a241f4a6bb9c3701a3a8bed11635` |
| Licence | **MIT** — Copyright (c) 2022-2024 Jorrit Rouwe (`vendor/jolt/LICENSE`) |
| Jolt C++ wrapped | **5.6.0** (1.1.0 release notes; 1.1.1 "updated to latest" 2026-10-23 — no Jolt release between 5.6.0 on 2026-07-11 and 5.7.0 on 2026-11-14, so 5.6.0) |
| Upstream repo | https://github.com/jrouwe/JoltPhysics.js |
| C++ upstream | https://github.com/jrouwe/JoltPhysics (v5.7.0 released 2026-11-14 — NOT yet wrapped by any jolt-physics release as of 2026-11-17) |
| Type declarations | `vendor/jolt/jolt-physics.d.ts` (upstream `dist/types.d.ts`, sha256 `dc528aa47d9b62bdad5d0243c80573d0df981ab1b2c667c10cdd3fd5b4895ab7`) |

## Why the `wasm-compat` flavour

Single self-contained JS file (WASM base64-embedded, ~3.2 MB) — same
rationale as the vendored `rapier.mjs` (rapier3d-compat, WASM inlined):
no separate `.wasm` fetch to stage, no bundler config, loads with a plain
dynamic `import()`. The `wasm` flavour (970 KB JS + 2.0 MB separate
`.wasm`) and the `multithread` flavours (SharedArrayBuffer + COOP/COEP
headers — the PWA does not serve those) were not vendored.

## What Jolt is used for here

Rigid-body capsule contact only: the `ContactRigJolt` twin of
`lab/core/contact-rig.js` (`lab/core/contact-rig-jolt.js`) runs the
identical Adri arm↔torso harness against Rapier 0.21.0. Jolt contributes
the shared world, the broadphase/narrowphase and the event stream; the
analytic capsule gap and the BVH mesh depth measure the contact, exactly
as in the Rapier leg — the engine is the only variable.

## Jolt soft bodies — present in the binding, NOT tested in this lane

`jolt-physics` 1.1.1 exposes the full soft-body API in JS
(`SoftBodyCreationSettings`, `SoftBodySharedSettings`, vertex/face/edge/
rod/volume settings, `SoftBodyContactListener`). That is a real
migration factor (Rapier JS has no soft body in any stable release —
see `docs/build-a-bitch/realism-stack/wiring-jolt/verify/RAPIER-C22-RECHECK.md`),
but no Jolt soft body was built, stepped, or measured in this lane.
A Jolt-soft-body evaluation is a follow-up lane, not a claim made here.

## Upgrade rule

Re-pin only on a new `jolt-physics` npm release. Record the new tarball
sha256, the wrapped Jolt C++ version from that release's notes, and
re-run the head-to-head (`verify/run_head_to_head.py`) — the migration
verdict rests on measured numbers, and a new Jolt version is new numbers.
