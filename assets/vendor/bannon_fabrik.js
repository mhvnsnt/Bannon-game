// bannon_fabrik.js — JS mirror of the native IK solvers (bannon_ik.h), for the
// Three.js web engine. Same math, same numbers: tools/harness/ik_parity.cjs proves
// the two agree (like lift_model_parity.cjs does for the lift model).
//
// The web engine already has three.js's CCDIKSolver (assets/vendor/CCDIKSolver.js,
// MIT) — CCD works but converges slowly on long chains and has no pole-vector
// support. FABRIK converges in a handful of iterations and the pole vector keeps
// elbows/knees bending the right way, which is what the move-study lanes' IK data
// (K1/K2/K3) needs at runtime: hands to grapple points, feet to the mat, heads to
// look targets. Use this for limbs; keep CCD for the chains it's already wired to.
//
// API: plain [x, y, z] arrays in, plain arrays out — no THREE dependency, so the
// parity harness can run it in bare node. The engine wraps it in THREE.Vector3s
// at the call site.
//
//   const { solveTwoBone, solveFabrik } = require('./bannon_fabrik.js');
//   // two-bone: shoulder -> elbow -> hand, target + pole
//   const r = solveTwoBone([0,0,0], [0,-1,0], [0,-2,0], [1,-1,0], [0,0,1]);
//   // r = { mid: [0.5,-0.5,0.7071], end: [1,-1,0], reached: true }
//   // FABRIK: chain of points + segment lengths, target + pole
//   const pts = [[0,0,0],[0,-1,0],[0,-2,0],[0,-3,0]];
//   const f = solveFabrik(pts, [1,1,1], [1.5,1,0], [0,0,1], 20, 1e-3);
//   // f = { iters: 4, endErr: 0.0007 } and pts holds the solved chain (in place)
'use strict';

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const len = (a) => Math.sqrt(dot(a, a));
const norm = (a) => { const l = len(a); return l > 1e-8 ? mul(a, 1 / l) : [0, 0, 0]; };
const clamp = (v, lo, hi) => v < lo ? lo : (v > hi ? hi : v);

function anyPerp(d) {
  const n = norm(d);
  const ax = Math.abs(n[0]), ay = Math.abs(n[1]), az = Math.abs(n[2]);
  const ref = (ax <= ay && ax <= az) ? [1, 0, 0] : (ay <= az) ? [0, 1, 0] : [0, 0, 1];
  return norm(cross(n, ref));
}

// Two-bone analytic IK. Mirrors solveTwoBone in bannon_ik.h exactly.
function solveTwoBone(root, midRest, endRest, target, pole) {
  const a = len(sub(midRest, root));
  const b = len(sub(endRest, midRest));
  if (a < 1e-6 || b < 1e-6) return { mid: midRest.slice(), end: endRest.slice(), reached: false };
  const toT = sub(target, root);
  const d = len(toT);
  const maxReach = a + b - 1e-4;
  const minReach = Math.abs(a - b) + 1e-4;
  const reached = (d <= maxReach && d >= minReach);
  const dc = d > maxReach ? maxReach : (d < minReach ? minReach : d);
  const dir = d < 1e-6 ? [0, -1, 0] : mul(toT, 1 / d);
  const aimTarget = add(root, mul(dir, dc));
  let polePerp = sub(pole, mul(dir, dot(pole, dir)));
  if (dot(polePerp, polePerp) < 1e-8) polePerp = anyPerp(dir);
  polePerp = norm(polePerp);
  const cosA = clamp((a * a + dc * dc - b * b) / (2 * a * dc), -1, 1);
  const sinA = Math.sqrt(1 - cosA * cosA);
  const mid = add(add(root, mul(dir, a * cosA)), mul(polePerp, a * sinA));
  return { mid, end: aimTarget, reached };
}

// FABRIK. Mirrors solveFabrik in bannon_ik.h exactly (pole snap first, then
// backward, then forward, per iteration). Solves pts in place.
function solveFabrik(pts, lengths, target, pole, maxIters, tol) {
  const nSegs = lengths.length;
  if (nSegs < 1) return { iters: 0, endErr: 0 };
  const root = pts[0].slice();
  let totalLen = 0;
  for (let i = 0; i < nSegs; i++) totalLen += lengths[i];
  if (len(sub(target, root)) >= totalLen) {
    const dir = norm(sub(target, root));
    for (let i = 0; i < nSegs; i++) pts[i + 1] = add(pts[i], mul(dir, lengths[i]));
    return { iters: 0, endErr: len(sub(pts[nSegs], target)) };
  }
  let endErr = 0, it = 0;
  for (; it < maxIters; it++) {
    if (pole) {
      const axisRaw = sub(pts[nSegs], pts[0]);
      const al = len(axisRaw);
      if (al > 1e-6) {
        const axis = mul(axisRaw, 1 / al);
        const ppRaw = sub(pole, mul(axis, dot(pole, axis)));
        if (dot(ppRaw, ppRaw) > 1e-8) {
          const pp = norm(ppRaw);
          for (let i = 1; i < nSegs; i++) {
            const rel = sub(pts[i], pts[0]);
            const along = dot(rel, axis);
            const off = sub(rel, mul(axis, along));
            const ol = len(off);
            if (ol < 1e-6) continue;
            const offDir = mul(off, 1 / ol);
            const c = clamp(dot(offDir, pp), -1, 1);
            const ang = Math.acos(c);
            if (ang < 1e-4) continue;
            const kRaw = cross(offDir, pp);
            if (dot(kRaw, kRaw) < 1e-10) continue;
            const k = norm(kRaw);
            const s = Math.sin(ang), cc = Math.cos(ang);
            const rot = add(add(mul(offDir, cc), mul(cross(k, offDir), s)),
                            mul(k, dot(k, offDir) * (1 - cc)));
            pts[i] = add(add(pts[0], mul(axis, along)), mul(rot, ol));
          }
        }
      }
    }
    pts[nSegs] = target.slice();
    for (let i = nSegs - 1; i >= 0; i--) {
      const d = sub(pts[i], pts[i + 1]);
      const l = len(d);
      pts[i] = l < 1e-8 ? pts[i + 1].slice() : add(pts[i + 1], mul(d, lengths[i] / l));
    }
    pts[0] = root.slice();
    for (let i = 0; i < nSegs; i++) {
      const d = sub(pts[i + 1], pts[i]);
      const l = len(d);
      pts[i + 1] = l < 1e-8 ? pts[i].slice() : add(pts[i], mul(d, lengths[i] / l));
    }
    endErr = len(sub(pts[nSegs], target));
    if (endErr <= tol) { it++; break; }
  }
  endErr = len(sub(pts[nSegs], target));
  return { iters: it, endErr };
}

module.exports = { solveTwoBone, solveFabrik };
