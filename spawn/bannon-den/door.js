// door.js: A DOOR of oak with a round head: planks in a frame, a small window of four panes with the light behind it, two long iron straps, a
// brass ring. It hangs on two pins at its left edge: its box's middle is their line, on the face of its frame on the side it opens to (its own +z). Shut, it lies within the frame against
// the frame's stop (house.js). wide: how far it opens, radians. shut: it does not open; held: it stands open, whoever is near (begin.js).
import { build, material } from "lib/mesh";
import { WORN, upright, dark, iron, brass, rnd } from "./stuff.js";
export { attributes, lods } from "lib/mesh";
export const schema = { open: "f32", swing: "f32", wide: "f32", shut: "bool", held: "bool" };
export const shader = material(WORN);
// (its box: 2.4 m wide about its pins, 2.3 m high, 0.4 m deep; its foot 1.13 m under the middle, its head springs at 0.7. DEEP: half of the leaf with its iron: its middle stands so far within the frame. A, B: its edges)
const DEEP = 0.066, A = 0.07, B = 1.13, FOOT = -1.128, SPRING = 0.7, head = (x) => SPRING + 0.335 * Math.sqrt(Math.max(0, 1 - ((x - 0.6) / 0.53) ** 2));
export const mesh = (m, lod) => build(m, (g) => {
  g.scale(1 / 2.4, 1 / 2.3, 1 / 0.4); g.translate(0, 0, -DEEP); g.smooth(0.5); const block = (x0, y0, z0, x1, y1, z1, b = 0.01) => g.box([x0, y0, z0], [x1, y1, z1], b);
  // the planks: five side by side, each cut to the arch; where the window is, above it and below it
  const plank = (x0, x1, y0, y1) => { const top = (x) => (y1 === null ? head(x) - 0.02 : y1), n = y1 === null ? 4 : 1, P = []; for (let k = 0; k <= n; k++) { const x = x0 + ((x1 - x0) * k) / n; for (const z of [-0.03, 0.03]) P.push([x, y0, z], [x, top(x), z]); } g.hull(P); };
  for (let k = 0; k < 5; k++) { const x0 = A + k * 0.212, x1 = A + (k + 1) * 0.212; upright(g, 0.07 * (rnd(k * 3 + 1) - 0.5) + 0.02); if (k >= 1 && k <= 3) { plank(x0, x1, FOOT, 0.2); plank(x0, x1, 0.62, null); } else plank(x0, x1, FOOT, null); }
  // the frame round it: one piece up a stile, over the arch and down the other, and two rails
  upright(g, -0.05); const line = [[A + 0.05, FOOT], [A + 0.05, -0.2], ...Array.from({ length: 25 }, (_, k) => { const t = Math.PI * (1 - k / 24); return [0.6 + 0.48 * Math.cos(t), SPRING + 0.285 * Math.sin(t)]; }), [B - 0.05, -0.2], [B - 0.05, FOOT]]; for (const s of [-1, 1]) g.tube(line.map(([x, y]) => [x, y, s * 0.0415]), [[-0.0135, -0.05], [0.0135, -0.05], [0.0135, 0.05], [-0.0135, 0.05], [-0.0135, -0.05]], 4);
  dark(g, -0.05); for (const y of [FOOT, -0.36]) for (const s of [-1, 1]) block(A + 0.09, y, s > 0 ? 0.028 : -0.052, B - 0.09, y + (y < -1 ? 0.19 : 0.13), s > 0 ? 0.052 : -0.028);
  // the window: its frame, its bars, and the light behind them
  dark(g, -0.08); for (const s of [-1, 1]) { const z0 = s > 0 ? 0.025 : -0.06, z1 = s > 0 ? 0.06 : -0.025; block(0.24, 0.16, z0, 0.96, 0.22, z1); block(0.24, 0.6, z0, 0.96, 0.66, z1); block(0.24, 0.16, z0, 0.3, 0.66, z1); block(0.9, 0.16, z0, 0.96, 0.66, z1); block(0.585, 0.2, z0, 0.615, 0.62, z1, 0.004); block(0.28, 0.395, z0, 0.92, 0.425, z1, 0.004); }
  g.surface(null); g.color(0.95, 0.08, 78); g.roughness(0.6); g.metalness(0); g.emissive(0.9, 0.1, 74, 0.9); block(0.28, 0.2, -0.012, 0.92, 0.62, 0.012, 0); g.emissive(null);
  // straps with a curl at their ends, those of the side it opens to rolled round its pins; a plate, a ring
  iron(g); for (const y of [-0.82, 0.02]) { g.cylinder([0, y - 0.055, DEEP], [0, y + 0.055, DEEP], 0.021, 0.021, 14); for (const e of [-1, 1]) g.sphere([0, y + e * 0.062, DEEP], 0.018, 10); for (const s of [-1, 1]) { block(s > 0 ? 0 : A + 0.004, y - 0.03, s > 0 ? 0.052 : -0.066, 0.8, y + 0.03, s > 0 ? 0.066 : -0.052, 0.004); for (const c of [-1, 1]) g.torus([0.82, y + c * 0.045, s * 0.059], [0, 0, 1], 0.042, 0.012, 16, 8); for (const x of [0.13, 0.36, 0.6]) g.sphere([x, y, s * 0.068], 0.016, 8); } }
  for (const s of [-1, 1]) { iron(g); block(1.035, -0.2, s > 0 ? 0.052 : -0.062, 1.122, 0.02, s > 0 ? 0.062 : -0.052, 0.006); brass(g); g.torus([1.078, -0.12, s * 0.09], [0, 0.3, 1], 0.05, 0.011, 20, 8); g.sphere([1.078, -0.07, s * 0.078], 0.02, 12); }
}, WORN, undefined, lod);
