// shelf.js: A SHELF: a board on three brackets, its back to its +z. It is empty till they who live here put something on it.
import { build, material } from "lib/mesh";
import { WORN, dark, box, beam, rnd } from "./stuff.js";
export { attributes, lods } from "lib/mesh";
export const schema = "bool";
export const shader = material(WORN);
// (its box: 3.8 m wide, 0.5 m high, 0.4 m deep; the board's top is the box's top)
export const mesh = (m, lod) => build(m, (g) => {
  g.scale(1 / 3.8, 1 / 0.5, 1 / 0.4); g.translate(0, -0.25, 0); dark(g, 0.04); box(g, -1.9, 0.43, -0.18, 1.9, 0.5, 0.2, 0.015); for (const x of [-1.45, 0, 1.45]) { dark(g); box(g, x - 0.04, 0.02, 0.14, x + 0.04, 0.44, 0.2, 0.01); beam(g, [x, 0.455, -0.143], [x, 0.052, 0.172], 0.06, 0.07, 0.01); }
}, WORN, undefined, lod);
