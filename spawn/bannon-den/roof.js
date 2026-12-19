// roof.js: THE ROOF FROM WITHIN: its boards, rafters and ridges, the trusses of the den and the wing, the chimney. (Its shingles: shingles.js.)
import { build, material } from "lib/mesh";
import { WORN, cream, dark, upright, rock, box, beam, rnd } from "./stuff.js";
import { E, P, W, OH, OG, GX, GW, U, UW, VL, VM, WALLS, BOARDS, CEILING, seat, along, clip, spot, reach, chord, slab } from "./plan.js";
export { attributes } from "lib/mesh";
export const lods = [900, 260];
export const schema = "bool";
export const shader = material(WORN);
export const mesh = (m, lod) => build(m, (g) => {
  seat(g); g.smooth(0.4);
  // THE BOARDS, along each plane
  BOARDS.forEach(([p, parts], n) => { for (const poly of parts) { if (poly.length < 3) continue; const [lo, hi] = reach(poly, p.d); for (let k = Math.floor(lo / 0.2); k * 0.2 < hi; k++) { dark(g, 0.09 * (rnd(k * 3 + n * 7) - 0.5) - 0.02); const a = k * 0.2, b = k * 0.2 + 0.2; slab(g, clip(poly, (x, z) => p.d(x, z) - a, (x, z) => b - p.d(x, z)), p, 0, 0.06); } } });
  // THE RAFTERS under them
  dark(g); for (const [p, parts] of CEILING) for (const poly of parts) { if (poly.length < 3) continue; const [lo, hi] = reach(poly, (x, z) => x * p.t[0] + z * p.t[1]); for (let t = Math.ceil((lo + 0.1) / 0.86) * 0.86; t < hi - 0.08; t += 0.86) { const c = chord(poly, p, t); if (!c || c[1] - c[0] < 0.25) continue; dark(g, 0.05 * (rnd(t * 7) - 0.5)); const a = spot(p, t, c[0] + 0.01), b = spot(p, t, c[1] - 0.05); beam(g, [a[0], E + P * (c[0] + 0.01) - 0.06, a[1]], [b[0], E + P * (c[1] - 0.05) - 0.06, b[1]], 0.1, 0.15); } }
  // ridges, hips and valleys: a timber where two planes meet
  dark(g, 0.02); const bar = (a, da, b, db, w = 0.16, h = 0.24) => beam(g, [a[0], E + P * da - h / 2 + 0.03, a[1]], [b[0], E + P * db - h / 2 + 0.03, b[1]], w, h);
  bar([-0.02, 3.45], 3.45, [5.99, 3.45], 3.45, 0.2, 0.3); bar([5.99, 3.45], 3.45, [6.9, 6.9], 0); bar([5.99, 3.45], 3.45, [8.535, 2.785], 2.785); bar(U(UW / 2, 0), UW / 2, U(UW / 2, VL), UW / 2, 0.18, 0.28); bar([GX, 6.9 - GW], GW, [GX, 6.9], GW, 0.18, 0.28); for (const s of [-1, 1]) bar([GX, 6.9 - GW], GW, [GX + s * GW * 0.92, 6.9 - GW * 0.08], GW * 0.08, 0.14, 0.2);
  // A TRUSS: its tie, its post, two rafters, two struts. from a to b on the floor; its height over its middle: up
  const truss = (a, b, up, drop = 0) => { const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2, l = Math.hypot(b[0] - a[0], b[1] - a[1]), q = (u, y) => [a[0] + (b[0] - a[0]) * u, y, a[1] + (b[1] - a[1]) * u]; dark(g, 0.03); beam(g, q(drop ? 0.045 : 0.03, E + 0.05 - drop), q(drop ? 0.955 : 0.97, E + 0.05 - drop), 0.24, 0.3, 0.03); upright(g); beam(g, [mx, E + 0.15, mz], [mx + 0.001, E + up - 0.16, mz], 0.2, 0.2); dark(g, 0.03); for (const s of [0, 1]) { const e = (u) => (s ? 1 - u : u); beam(g, q(e(0.02), E + P * 0.02 * l - 0.26), q(e(0.5), E + up - 0.28), 0.18, 0.22); beam(g, q(e(0.49), E + 0.3), q(e(0.27), E + P * 0.27 * l - 0.32), 0.14, 0.16); } };
  truss([1.8, 0], [1.8, 6.9], P * 3.45); truss([5.72, 0], [5.72, 6.9], P * 3.45); truss(U(0.2, 2.9), U(UW, 2.9), P * 2.82, 0.004); truss(U(0, 8.1), U(UW, 8.1), P * 2.82, 0.004);
  // the window's gable: a tie across it, and the plate on each side at its foot, under the boards, its post laid on the plaster
  dark(g, 0.04); box(g, GX - GW, E - 0.12, 6.66, GX + GW, E + 0.14, 6.9, 0.03); for (const [a, b] of [[-0.02, GX - GW + 0.02], [GX + GW - 0.02, 6.92]]) box(g, a, E - 0.12, 6.66, b, E - 0.01, 6.9, 0.03); upright(g); box(g, GX - 0.1, E + 0.12, 6.72, GX + 0.1, E + P * GW - 0.12, 6.93, 0.02);
  // (the rakes: a timber along the head of every gable's wall, within, where the boards come to it: the shared wall's, the east one's, the window's, those of the wing's ends and both sides of the wall between its rooms)
  dark(g, 0.02); const rake = (a, b, c, d, down = 0) => { bar(a, down, b, d, 0.12, 0.22); bar(b, d, c, down, 0.12, 0.22); };
  rake([10.5, 4.86], [8.47, 2.84], [5.72, 0.06], 2.76, 0.02); rake([0.05, 0], [0.05, 3.45], [0.05, 6.9], 3.45); rake([GX - GW + 0.16, 6.85], [GX, 6.85], [GX + GW - 0.16, 6.85], GW, 0.16); for (const v of [0.05, VM - 0.15, VM + 0.15, VL - 0.05]) rake(U(0, v), U(UW / 2, v), U(UW, v), UW / 2);
  // the plates along the den's walls' heads, and the posts in its corners
  dark(g, 0.02); for (const w of WALLS) if (["front", "east", "hip", "rearSide", "square", "nook", "shared"].includes(w.name)) along(g, w, () => { const i = w.L * 0.001; box(g, 0, E - 0.24 - i, -0.11 - i, w.L, E + 0.03 - i, 0.02, 0.02); if (w.name === "shared") box(g, 0, E - 0.24 - i, 0.18, w.L, E + 0.03 - i, 0.31 + i, 0.02); });
  upright(g); // (the wing's two take the ends of the shared wall, and of the plate on it)
  for (const [[x, z], t, r] of [[[0.1, 0.1], 0, 0.12], [[5.62, 0.16], 0.39, 0.12], [[10.3, 4.8], 0.14, 0.12], [[6.86, 6.74], 0.26, 0.12], [U(0.18, 0.82), Math.PI / 4, 0.16], [U(0.18, 7.75), Math.PI / 4, 0.16]]) { g.save(); g.translate(x, 0, z); g.rotate(0, t, 0); box(g, -r, 0, -r, r, E + 0.02, r, 0.025); g.restore(); }
  // OUTSIDE: the boards that close each gable and each eave
  const edge = (a, da, b, db, w = 0.09, h = 0.3) => beam(g, [a[0], E + P * da - 0.03, a[1]], [b[0], E + P * db - 0.03, b[1]], w, h);
  dark(g); for (const [a, da, b, db] of [[[-OG, -OH], -OH, [-OG, 3.46], 3.46], [[-OG, 6.9 + OH], -OH, [-OG, 3.44], 3.46], [[GX - GW - OH, 7.65], -OH, [GX, 7.65], GW], [[GX + GW + OH, 7.65], -OH, [GX, 7.65], GW], ...[-OG, VL + OG].flatMap((v) => [[U(v < 0 ? -0.25 : -OH, v), v < 0 ? -0.25 : -OH, U(UW / 2, v), UW / 2], [U(UW + OH, v), -OH, U(UW / 2, v), UW / 2]])]) edge(a, da, b, db);
  for (const [a, b] of [[[-OG, -OH], [4.3, -OH]], [[-OG, 6.9 + OH], [GX - GW - OH, 6.9 + OH]], [[7.058, 7.5], [10.4775, 5.576]], [[10.4775, 5.576], U(-OH, VL + OG)], [U(UW + OH, -OG), U(UW + OH, VL + OG)]]) edge(a, -OH, b, -OH, 0.06, 0.2);
  // THE CHIMNEY
  // (its plaster goes up from the hearth's hood to under the boards)
  cream(g); g.hull([[1.597, 5.897], [1.003, 5.303], [1.003, 6.491], [0.409, 5.897]].flatMap(([x, z]) => [[x, 3.02, z], [x, E + P * (6.9 - z) + 0.03, z]]));
  g.save(); g.translate(0.996, 0, 5.904); g.rotate(0, Math.PI / 4, 0); for (let c = 0; c < 8; c++) for (let h = 0; h < 4; h++) { rock(g, 0.14 * (rnd(c * 5 + h) - 0.6)); const q = h < 2 ? -1 : 1, a = h % 2 ? 1 : -1, sh = (c % 2 ? 0.09 : -0.09) * q; box(g, a < 0 ? -0.36 : sh + 0.003, E + 0.1 + c * 0.45, q < 0 ? -0.36 : 0.003, a < 0 ? sh - 0.003 : 0.36, E + 0.545 + c * 0.45, q < 0 ? -0.003 : 0.36, 0.035); } rock(g, 0.06); box(g, -0.46, E + 3.68, -0.46, 0.46, E + 3.86, 0.46, 0.05); g.cylinder([0, E + 3.84, 0], [0, E + 4.2, 0], 0.2, 0.16, 20); g.restore();
}, WORN, undefined, lod);
