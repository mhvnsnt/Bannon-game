// plan.js: THE HOUSE'S PLAN, in metres of its own: x and z along the floor, y over it. Its den has five walls and no two rooms are square to
// each other. `at` lays it on the land. Each roof plane is a height that grows by P with every metre from its wall.
export const F = 6, E = 3.4, W = 0.3, P = 0.8, OH = 0.6, OG = 0.7, SC = 1.14, CX = 3.332, CZ = 3.566;
// SC: how much larger than its plan the house is built. at(x, z): that place of the plan on the land (the house is turned half round: its great window looks north over the water)
export const at = (x, z) => [CX - SC * x, CZ - SC * z];
const S = Math.SQRT1_2;
// THE WING stands turned by 45 degrees: u across it (0 to 5.75), v along it (0 to 10.35)
export const U = (u, v) => [5.134 + (u + v) * S, -0.616 + (v - u) * S], uOf = (x, z) => (x - z - 5.75) * S, vOf = (x, z) => (x + z - 4.518) * S, UW = 5.75, VL = 10.35, VM = 5.75;
// THE DEN: five corners
export const DEN = [[0, 0], [5.75, 0], [10.58, 4.83], [6.9, 6.9], [0, 6.9]];
const hip = (x, z) => (10.58 - x) * 0.4903 + (4.83 - z) * 0.8716;
// THE GREAT WINDOW in the den's far wall, and the gable over it
export const WINDOW = { x0: 1.85, x1: 5.75, sill: 0.5, spring: 1.9, rise: 1.26 }, GX = 3.8, GW = 2.55;
export function arch(x0, x1, spring, rise, n = 18) { const m = (x0 + x1) / 2, r = (x1 - x0) / 2; return Array.from({ length: n + 1 }, (_, k) => [m + r * Math.cos((Math.PI * k) / n), spring + rise * Math.sin((Math.PI * k) / n)]); }
// a plane of the roof: d, metres from its wall; g, the way it climbs
const plane = (d, gx, gz) => ({ d, g: [gx, gz], t: [-gz, gx] });
export const A = plane((x, z) => z, 0, 1), B = plane((x, z) => 6.9 - z, 0, -1), C = plane(hip, -0.4903, -0.8716), D = plane(uOf, S, -S), R = plane((x, z) => UW - uOf(x, z), -S, S), G1 = plane((x) => x - (GX - GW), 1, 0), G2 = plane((x) => GX + GW - x, -1, 0);
// clip(poly, f): what of a polygon lies where f is not under 0
export function clip(poly, ...fs) { for (const f of fs) { const out = []; for (let i = 0; i < poly.length; i++) { const a = poly[i], b = poly[(i + 1) % poly.length], p = f(a[0], a[1]), q = f(b[0], b[1]); if (p >= 0) out.push(a); if ((p > 0 && q < 0) || (p < 0 && q > 0)) { const t = p / (p - q); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } } poly = out; if (poly.length < 3) return []; } return poly; }
export const area = (p) => { let s = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; s += a[0] * b[1] - b[0] * a[1]; } return Math.abs(s) / 2; };
export const over = (p, q) => (x, z) => p.d(x, z) - q.d(x, z);
const rect = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], wing = (u0, v0, u1, v1) => [U(u0, v0), U(u1, v0), U(u1, v1), U(u0, v1)];
const denFoot = clip(rect(-OG, -OH, 16, 6.9 + OH), (x, z) => hip(x, z) + OH), wingFoot = wing(-OH, -OG, UW + OH, VL + OG), half = (x, z) => UW / 2 - uOf(x, z), other = (x, z) => uOf(x, z) - UW / 2;
const a0 = clip(denFoot, over(B, A), over(C, A), over(A, D)), b0 = clip(denFoot, over(A, B), over(C, B)), c0 = clip(denFoot, over(A, C), over(B, C), over(C, D)), d1 = clip(wingFoot, half, over(D, A)), d2 = clip(wingFoot, half, over(A, D), over(D, C));
const gable = (x0, x1) => rect(x0, 3, x1, 6.9 + W + 0.45), g1 = clip(gable(GX - GW - OH, GX), over(G1, B)), g2 = clip(gable(GX, GX + GW + OH), over(G2, B)), r0 = clip(wingFoot, other);
// THE ROOF as it is seen: each plane and the parts of it that lie over every other
export const ROOF = [[A, [clip(a0)]], [B, [clip(b0, over(B, G1)), clip(b0, over(G1, B), over(B, G2))]], [C, [c0]], [D, [d1, d2]], [R, [r0]], [G1, [g1]], [G2, [g2]]];
// THE BOARDS under it: the den's lie under every shingle of it, the wing's run on under them
const inDen = (x, z) => 0.1 - uOf(x, z), inWing = (x, z) => uOf(x, z) - 0.1;
export const BOARDS = [[A, ROOF[0][1]], [B, ROOF[1][1]], [C, [c0]], [D, [clip(wingFoot, half, inWing), clip(d1, inDen, (x, z) => -0.25 - z), clip(d2, inDen, (x, z) => -0.25 - hip(x, z))]], [R, [r0]], [G1, [g1]], [G2, [g2]]];
// THE CEILINGS, from within
const wingIn = wing(0.2, 0, UW, VL);
export const CEILING = [[A, [clip(DEN, over(B, A), over(C, A))]], [B, [clip(DEN, over(A, B), over(C, B), over(B, G1)), clip(DEN, over(A, B), over(C, B), over(G1, B), over(B, G2))]], [C, [clip(DEN, over(A, C), over(B, C))]], [G1, [clip(DEN, (x) => GX - x, over(G1, B))]], [G2, [clip(DEN, (x) => x - GX, over(G2, B))]], [D, [clip(wingIn, half)]], [R, [clip(wingIn, other)]]];
// roofAt: metres the den's ceiling stands over its wall's head; wingAt: the wing's
export const denAt = (x, z) => Math.min(z, 6.9 - z, hip(x, z)), wingAt = (x, z) => Math.min(uOf(x, z), UW - uOf(x, z));
// THE WALLS: each from a to b along its inner face, its outer side to the right as the plan is read (n); m0, m1: how far its outer face runs
// on past a and b; h(s, deep): the roof's height there over E; open: its doors and windows [from, to, sill, head, what, whether a door opens outward]
const wall = (name, a, b, m0, m1, h, open = [], more = {}) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), dx = (b[0] - a[0]) / L, dz = (b[1] - a[1]) / L; return { name, a, b, L, dx, dz, m0, m1, h, open, turn: Math.atan2(-dz, dx), place: (s, deep) => [a[0] + dx * s - dz * deep, a[1] + dz * s + dx * deep], out: true, cuts: [], thick: W, ...more }; };
const eave = (s, deep) => -deep, low = 0.0787;
export const WALLS = [
  wall("front", [5.75, 0], [0, 0], -0.724, W, eave, [[1.45, 2.65, 0, 1.86, "door", true], [3.15, 5.35, 0.85, 2.1, "arch"]]),
  wall("east", [0, 0], [0, 6.9], W, W, (s) => Math.min(s, 6.9 - s), [], { cuts: [3.45], gable: true }),
  wall("north", [0, 6.9], [6.9, 6.9], W, low, (s, deep) => Math.max(-deep, Math.min(s - GX + GW, GX + GW - s)), [[WINDOW.x0, WINDOW.x1, WINDOW.sill, WINDOW.spring, "great"]], { cuts: [GX - GW - W, GX - GW, GX, GX + GW, GX + GW + W] }),
  wall("hip", [6.9, 6.9], [10.58, 4.83], low, -0.226, eave, [[1.5, 2.7, 0, 1.86, "door"]]),
  wall("rearSide", [10.58, 4.83], U(0, VL), -0.226, W, eave, []),
  wall("rear", U(0, VL), U(UW, VL), W, W, (s) => Math.min(s, UW - s), [[0.86, 4.95, 0.86, 2.64, "window"]], { cuts: [UW / 2], gable: true }),
  wall("square", U(UW, VL), U(UW, 0), W, W, eave, [[1.7, 2.9, 0, 1.86, "door"], [VL - 4.14, VL - 0.86, 0.85, 2.65, "window"]]),
  wall("board", U(UW, 0), U(0, 0), W, W, (s) => Math.min(s, UW - s), [[0.8, 4.95, 0.82, 2.67, "window"]], { cuts: [UW / 2], gable: true }),
  wall("nook", U(0, 0), [5.75, 0], W, -0.724, eave, []),
  wall("shared", [10.58, 4.83], [5.75, 0], 0, 0, (s, deep) => Math.max(0, denAt(10.58 + (deep - s) * S, 4.83 - (deep + s) * S)), [[0.28, 1.66, 0, 1.95, "archway"], [2.93, 4.77, 0, 2.1, "archway"]], { cuts: [2.886], thick: 0.2, out: false }),
  wall("part", U(UW, VM - 0.1), U(0.2, VM - 0.1), 0, 0, (s) => Math.min(s, UW - s), [], { cuts: [UW / 2], thick: -0.2, out: false }),
];
// the box the house's meshes fill on the land: its middle, its size (house, roof, shingles: things.yml)
export const AT = [-6.2, 9.5, 2.2], SIZE = [22.4, 10.6, 16.6];
// seat(g): from here a builder's metres are the plan's
export function seat(g) { g.scale(1 / SIZE[0], 1 / SIZE[1], 1 / SIZE[2]); g.translate(CX - AT[0], F - AT[1], CZ - AT[2]); g.rotate(0, Math.PI, 0); g.scale(SC); }
// along(g, w, f): f draws in a wall's own frame: x along it, y up, z out through it
export function along(g, w, f) { g.save(); g.translate(w.a[0], 0, w.a[1]); g.rotate(0, w.turn, 0); f(); g.restore(); }
// spot(p, t, d): the place of a plane so far along it and so far up it. level(p, d): its height
export const spot = (p, t, d) => { const c = p.d(0, 0); return [t * p.t[0] + (d - c) * p.g[0], t * p.t[1] + (d - c) * p.g[1]]; }, reach = (poly, f) => { let lo = 1e9, hi = -1e9; for (const [x, z] of poly) { const v = f(x, z); if (v < lo) lo = v; if (v > hi) hi = v; } return [lo, hi]; };
// chord(poly, p, t): from how far up a plane to how far a line straight up it lies in a polygon
export function chord(poly, p, t) { let lo = 1e9, hi = -1e9; const f = ([x, z]) => x * p.t[0] + z * p.t[1] - t; for (let i = 0; i < poly.length; i++) { const a = poly[i], b = poly[(i + 1) % poly.length], m = f(a), n = f(b); if (m > 0 === n > 0) continue; const k = m / (m - n), d = p.d(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k); lo = Math.min(lo, d); hi = Math.max(hi, d); } return hi > lo ? [lo, hi] : null; }
// slab(g, poly, p, lo, hi): a piece of a plane, so far under it to so far over it
export const slab = (g, poly, p, lo, hi) => { if (poly.length > 2 && area(poly) > 0.0006) g.hull(poly.flatMap(([x, z]) => { const y = E + P * p.d(x, z); return [[x, y + lo, z], [x, y + hi, z]]; })); };
