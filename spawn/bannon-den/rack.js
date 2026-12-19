// rack.js: A RACK OF COATS inside the back door, by which one changes who one is (stage.js): two posts, a rail, a shelf with two hats, five coats on it.
import { build, material } from "lib/mesh";
import { WORN, dark, upright, cloth, box, beam, rnd } from "./stuff.js";
export { attributes, lods } from "lib/mesh";
export const schema = "bool";
export const shader = material(WORN);
// (its box: 1.7 m wide, 2.2 m high, 0.6 m deep, about its middle; its front on +z)
const COATS = [[0.78, 0.12, 80], [0.9, 0.02, 84], [0.48, 0.09, 138], [0.55, 0.13, 32], [0.52, 0.08, 245]];
export const mesh = (m, lod) => build(m, (g) => {
  g.scale(1 / 1.7, 1 / 2.2, 1 / 0.6); g.smooth(0.5);
  upright(g); for (const s of [-1, 1]) { box(g, s * 0.78 - 0.045, -1.1, -0.06, s * 0.78 + 0.045, 0.8, 0.06, 0.02); box(g, s * 0.78 - 0.05, -1.1, -0.28, s * 0.78 + 0.05, -1.02, 0.28, 0.02); }
  dark(g); box(g, -0.84, 0.78, -0.26, 0.84, 0.84, 0.24, 0.015); g.smooth(0.8); g.cylinder([-0.76, 0.62, 0], [0.76, 0.62, 0], 0.022, 0.022, 12);
  COATS.forEach(([l, c, h], k) => {
    const x = -0.56 + k * 0.28, lean = 0.02 * (rnd(k * 5) - 0.5), long = 1.02 + 0.16 * rnd(k * 3);
    cloth(g, 0); g.color(l, c, h); g.smooth(0.6);
    g.hull([[-0.05, 0.5, -0.2], [0.05, 0.5, -0.2], [-0.05, 0.5, 0.2], [0.05, 0.5, 0.2], [-0.09, 0.1, -0.2], [0.09, 0.1, -0.2], [-0.09, 0.1, 0.2], [0.09, 0.1, 0.2], [-0.11, 0.5 - long, -0.23], [0.11, 0.5 - long, -0.23], [-0.11, 0.5 - long, 0.23], [0.11, 0.5 - long, 0.23]].map(([a, b, d]) => [x + a + lean * (0.5 - b) * 4, b, d]));
    for (const s of [-1, 1]) beam(g, [x, 0.47, s * 0.17], [x + 0.02, -0.12, s * 0.26], 0.12, 0.12, 0.05);
    g.color(l * 0.8, c, h); beam(g, [x, 0.505, 0.1], [x, 0.505, -0.1], 0.12, 0.06, 0.025);
    dark(g); g.tube([[x, 0.5, 0], [x, 0.58, 0.01], [x, 0.63, 0]], 0.008, 6);
  });
  for (const [x, l, c, h, r] of [[-0.38, 0.86, 0.06, 84, 0.2], [0.3, 0.45, 0.05, 48, 0.19]]) { cloth(g, 0); g.color(l, c, h); g.smooth(0.8); g.cylinder([x, 0.84, 0], [x, 0.86, 0], r + 0.1, r + 0.09, 28); g.cylinder([x, 0.86, 0], [x, 1.02, 0], r * 0.62, r * 0.5, 24); g.color(l * 0.55, c + 0.06, 30); g.cylinder([x, 0.865, 0], [x, 0.9, 0], r * 0.635, r * 0.625, 24); }
}, WORN, undefined, lod);
