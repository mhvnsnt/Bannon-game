// window.js: THE GREAT WINDOW: its frame and its bars. (Its glass: glass.js.)
import { build, material } from "lib/mesh";
import { WORN, dark, upright, box } from "./stuff.js";
import { WINDOW, arch } from "./plan.js";
export { attributes, lods } from "lib/mesh";
export const schema = "bool";
export const shader = material(WORN);
// (its box: 5 m wide, 4 m high, 0.8 m deep, about the middle of the opening, 1.95 m over the floor)
export const mesh = (m, lod) => build(m, (g) => {
  const { x0: p, x1: q, sill, spring, rise } = WINDOW, r = (q - p) / 2, x0 = -r, x1 = r; g.scale(1 / 5, 1 / 4, 1 / 0.8); g.translate(0, -1.95, 0); g.smooth(0.6); dark(g);
  // (the frame: one piece, up one side, over the arch and down the other)
  const line = [[x0, sill, 0], [x0, (sill + spring) / 2, 0], ...arch(x0, x1, spring, rise, 40).reverse().map(([x, y]) => [x, y, 0]), [x1, (sill + spring) / 2, 0], [x1, sill, 0]]; g.tube(line, [[-0.2, -0.09], [0.2, -0.09], [0.2, 0.09], [-0.2, 0.09], [-0.2, -0.09]], 4);
  box(g, x0 - 0.26, sill - 0.13, -0.26, x1 + 0.26, sill + 0.02, 0.28, 0.03);
  const top = (x) => spring + rise * Math.sqrt(Math.max(0, 1 - (x / r) ** 2));
  upright(g); for (const u of [-0.62, 0, 0.62]) { const x = r * u; box(g, x - 0.035, sill, -0.06, x + 0.035, top(x), 0.06, 0.012); } dark(g); box(g, x0, spring + 0.02, -0.05, x1, spring + 0.09, 0.05, 0.012);
}, WORN, undefined, lod);
