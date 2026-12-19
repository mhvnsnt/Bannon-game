// crate.js: A MOVING BOX of brown board, taped along its middle, its flaps not quite shut.
import { build, material } from "lib/mesh";
import { WORN, rnd } from "./stuff.js";
export { attributes, lods } from "lib/mesh";
export const schema = "bool";
export const shader = material(WORN);
// (a box of 1 about its middle)
export const mesh = (m, lod) => build(m, (g) => {
  g.smooth(0.3); g.surface(null); g.roughness(0.95); g.metalness(0); g.emissive(null);
  g.color(0.66, 0.075, 68); g.box([-0.5, -0.5, -0.5], [0.5, 0.44, 0.5], 0.012);
  g.color(0.71, 0.075, 70); for (const s of [-1, 1]) g.hull([[0.5 * s, 0.44, -0.5], [0.5 * s, 0.44, 0.5], [0.02 * s, 0.5, -0.49], [0.02 * s, 0.5, 0.49], [0.5 * s, 0.455, -0.5], [0.5 * s, 0.455, 0.5], [0.02 * s, 0.515, -0.49], [0.02 * s, 0.515, 0.49]]);
  g.surface(null); g.roughness(0.45); g.color(0.82, 0.05, 82); for (const s of [-1, 1]) { g.box([-0.07, 0.1, s * 0.5 - 0.006], [0.07, 0.46, s * 0.5 + 0.006], 0); g.box([-0.34, -0.3 + 0.02 * rnd(s + 3), s * 0.5 - 0.004], [-0.1, -0.12, s * 0.5 + 0.004], 0); }
  g.color(0.34, 0.06, 60); for (const s of [-1, 1]) for (let k = 0; k < 3; k++) g.box([-0.31, -0.27 + k * 0.045, s * 0.5 - 0.007], [-0.13 - 0.03 * k, -0.255 + k * 0.045, s * 0.5 + 0.007], 0);
}, WORN, undefined, lod);
