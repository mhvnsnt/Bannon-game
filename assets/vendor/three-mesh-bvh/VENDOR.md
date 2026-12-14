# three-mesh-bvh — vendored 0.7.8

- Package: `three-mesh-bvh` 0.7.8 (npm, fetched 2026-11-16)
- Licence: MIT — see `LICENSE` in this directory (upstream: https://github.com/gkjohnson/three-mesh-bvh)
- Source tarball: https://registry.npmjs.org/three-mesh-bvh/-/three-mesh-bvh-0.7.8.tgz
  sha512 (dist): `sha512-BGEZTOIC14U0XIRw3tO4jY7IjP7n7v24n...` (full integrity in the npm registry record; file below is the built UMD only)
- File vendored: `build/index.umd.cjs` from the 0.7.8 tarball (199,582 bytes, sha256 204ec7a2107237d083d1b644a54167c0…), renamed `index.umd.cjs`. Global: `window.MeshBVHLib`.
- No dependencies. No build step. Classic `<script>` include, matching the PWA's UMD three r147.

## Why 0.7.8, not latest (0.9.18)

The PWA vendors three.js r147 (UMD). three-mesh-bvh's declared peer ranges:
0.7.8 needs three >= 0.151.0; 0.8.3 / 0.9.18 need three >= 0.159.0.
Verified headless against the vendored r147 on 2026-11-16:
- 0.9.18 FAILS at script load (`TypeError: Cannot read properties of undefined (reading 'prototype')`, empty `window.MeshBVHLib`) — OUT until three is upgraded.
- 0.7.8 LOADS and the used subset works on r147: MeshBVH build (106.5 ms / 3,200 tris), shapecast (3.2 ms), refit (3.5 ms), closestPointToPoint present. 0.7.8 has no SkinnedMeshBVH, so the skinned path is CPU snapshot + refit (lab/core/contact-bvh.js).
- r147 is below 0.7.8's declared floor (>= 0.151.0) — the used subset is empirically verified, and the clean fix is a three upgrade to >= r151 (then 0.7.8 is in-range; >= r159 opens 0.9.x).

## Rapier — NOT re-vendored here

`@dimforge/rapier3d-compat` 0.21.0 (Apache-2.0) is already vendored on main at `vendor/rapier/rapier.mjs` (4,340,292 bytes) + `vendor/rapier/LICENSE`, loaded by `lab/core/rapier-loader.js`. Latest on npm as of 2026-11-16 is also 0.21.0, so the vendored copy is current. Do not duplicate it.
