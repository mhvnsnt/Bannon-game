// porch.js: THE BACK PORCH, at the garden's door: a floor of oak, four posts with knees, a rail on two sides, a low roof of shingles tucked under the eave. And on the
// lake's side a string of bulbs over the terrace. In the house's own plan (plan.js).
import { build, material } from "lib/mesh";
import { WORN, dark, upright, tile, rock, iron, box, beam, rnd } from "./stuff.js";
import { seat } from "./plan.js";
export { attributes } from "lib/mesh";
export const lods = [900, 260];
export const schema = "bool";
export const shader = material(WORN);
const X0 = 0.05, X1 = 4.62, Z = -2.75, roof = (z) => 2.36 + (z + 3.1) * 0.17;
export const mesh = (m, lod) => build(m, (g) => {
  seat(g); g.smooth(0.5);
  // the floor, its edge, the stone it lies on (and a bed under its boards: no light comes up between two)
  dark(g, -0.3); box(g, X0 - 0.08, -0.12, -2.88, X1, -0.06, -0.28, 0);
  for (let k = 0; k < 13; k++) { dark(g, 0.1 * (rnd(k * 7) - 0.5) + 0.06); box(g, X0 - 0.1, -0.09, -0.3 - (k + 1) * 0.2 + 0.004, X1 + 0.02, -0.02, -0.3 - k * 0.2 - 0.004, 0.01); } dark(g); box(g, X0 - 0.14, -0.2, Z - 0.22, X1 + 0.06, -0.03, Z - 0.12, 0.02); for (let k = 0; k < 9; k++) { rock(g, 0.14 * (rnd(k + 2) - 0.6)); box(g, X0 - 0.1 + k * 0.525, -0.9, Z - 0.1, X0 - 0.1 + k * 0.525 + 0.515, -0.1, Z + 0.3, 0.03); }
  rock(g, 0.02); box(g, 3.0, -0.5, Z - 0.85, 4.4, -0.07, Z - 0.2, 0.04);
  // the posts: a stone foot, a shaft cut in at its corners, a head, two knees to the beam
  const posts = [X0 + 0.12, 1.6, 2.92, X1 - 0.14]; for (const x of posts) { rock(g); box(g, x - 0.13, -0.05, Z - 0.13, x + 0.13, 0.22, Z + 0.13, 0.03); upright(g); box(g, x - 0.075, 0.2, Z - 0.075, x + 0.075, 2.3, Z + 0.075, 0.03); dark(g); box(g, x - 0.12, 2.2, Z - 0.12, x + 0.12, 2.28, Z + 0.12, 0.02); for (const s of [-1, 1]) if ((s < 0 ? x > 0.5 : x < 4)) { const P = Array.from({ length: 7 }, (_, k) => { const t = (k / 6) * 1.5708; return [x + s * (0.06 + 0.42 * (1 - Math.cos(t))), 1.82 + 0.44 * Math.sin(t), Z]; }); g.tube(P, [[-0.045, -0.04], [0.045, -0.04], [0.045, 0.04], [-0.045, 0.04], [-0.045, -0.04]], 4); } }
  dark(g); box(g, X0 - 0.05, 2.27, Z - 0.09, X1 + 0.02, 2.43, Z + 0.09, 0.025); for (const x of [X0 + 0.12, X1 - 0.14]) box(g, x - 0.07, 2.29, Z, x + 0.07, 2.42, -0.15, 0.02);
  // the rail: to the left of the way in, and along the west side
  const rail = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(l / 0.16); dark(g, 0.03); beam(g, [a[0], 0.86, a[1]], [b[0], 0.86, b[1]], 0.09, 0.07, 0.02); beam(g, [a[0], 0.16, a[1]], [b[0], 0.16, b[1]], 0.06, 0.06, 0.015); upright(g, 0.02); for (let k = 1; k < n; k++) { const u = k / n, x = a[0] + (b[0] - a[0]) * u, z = a[1] + (b[1] - a[1]) * u; g.save(); g.translate(x, 0.18, z); g.lathe([[0, 0], [0.018, 0], [0.018, 0.1], [0.032, 0.2], [0.02, 0.34], [0.016, 0.5], [0.022, 0.66], [0, 0.66]], 8); g.restore(); } };
  rail([posts[0], Z], [posts[1], Z]); rail([posts[1], Z], [posts[2], Z]); rail([posts[0], Z], [posts[0], -0.27]);
  // the roof: boards, rafters, shingles in rows, a fascia
  for (let k = 0; k < 15; k++) { dark(g, 0.07 * (rnd(k * 5) - 0.5)); const z0 = -3.1 + k * 0.188, z1 = z0 + 0.188; g.hull([X0 - 0.22, X1 + 0.12].flatMap((x) => [[x, roof(z0), z0], [x, roof(z0) + 0.045, z0], [x, roof(z1), z1], [x, roof(z1) + 0.045, z1]])); }
  dark(g); for (let k = 0; k < 9; k++) { const x = X0 + 0.1 + k * 0.535; beam(g, [x, roof(-3.05) - 0.05, -3.05], [x, roof(-0.3) - 0.05, -0.3], 0.07, 0.1, 0.012); } box(g, X0 - 0.24, roof(-3.1) - 0.1, -3.15, X1 + 0.14, roof(-3.1) + 0.06, -3.09, 0.015);
  for (let r = 0; r < 12; r++) for (let x = X0 - 0.26 - 0.2 * (r % 2), k = 0; x < X1 + 0.16; k++) { const w = 0.3 + 0.2 * rnd(r * 13 + k * 5), a = Math.max(X0 - 0.26, x) + 0.005, b = Math.min(X1 + 0.16, x + w) - 0.005, z0 = -3.16 + r * 0.235, z1 = z0 + 0.31; x += w; if (b - a < 0.03) continue; tile(g, 0.14 * (rnd(r * 7 + k * 3) - 0.5)); const u = 0.065 + 0.02 * rnd(k + r); g.hull([a, b].flatMap((q) => [[q, roof(z0) + 0.045 + u, z0], [q, roof(z0) + 0.06, z0], [q, roof(z1) + 0.065, z1], [q, roof(z1) + 0.05, z1]])); }
  // THE TERRACE'S BULBS: two slim poles and a wire that hangs between the house and them, clear of the way to the front door
  iron(g); const poles = [[7.35, 9.9], [1.0, 9.9]]; for (const [x, z] of poles) { g.cylinder([x, -0.6, z], [x, 2.9, z], 0.035, 0.03, 10); g.sphere([x, 2.93, z], 0.05, 10); }
  const wire = (a, b, n) => { const at = (u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u - 0.34 * 4 * u * (1 - u), a[2] + (b[2] - a[2]) * u], P = Array.from({ length: 21 }, (_, k) => at(k / 20)); g.surface(null); g.color(0.18, 0.01, 60); g.roughness(0.9); g.metalness(0); g.emissive(null); g.tube(P, 0.009, 6); for (let k = 1; k < n; k++) { const p = at(k / n); g.color(0.2, 0.01, 60); g.emissive(null); g.cylinder([p[0], p[1] - 0.06, p[2]], [p[0], p[1], p[2]], 0.02, 0.02, 8); g.color(0.96, 0.09, 78); g.emissive(0.95, 0.1, 74, 5); g.sphere([p[0], p[1] - 0.1, p[2]], 0.045, 10); } g.emissive(null); };
  wire([7.02, 2.88, 7.5], [7.35, 2.9, 9.9], 4); wire([7.35, 2.9, 9.9], [1.0, 2.9, 9.9], 12); wire([1.0, 2.9, 9.9], [0.4, 3.0, 7.3], 5);
}, WORN, undefined, lod);
