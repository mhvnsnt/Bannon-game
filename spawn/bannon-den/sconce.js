// sconce.js: A LAMP ON A WALL, its back to its +z.
import { build, material } from "lib/mesh";
import { WORN } from "./stuff.js";
export { attributes, lods } from "lib/mesh";
export const schema = "bool";
export const shader = material(WORN);
export const mesh = (m, lod) => build(m, (g) => {
  g.scale(2, 2, 2); g.smooth(0.8); g.surface(null); g.color(0.28, 0.02, 50); g.roughness(0.4); g.metalness(0.6); g.cylinder([0, -0.06, 0.25], [0, -0.06, 0.22], 0.07, 0.07, 20); g.tube([[0, -0.06, 0.22], [0, -0.1, 0.12], [0, -0.04, 0.06], [0, 0.02, 0.06]], 0.014, 10); g.metalness(0); g.color(0.95, 0.05, 78); g.roughness(0.9); g.emissive(0.95, 0.07, 76, 1.6); g.save(); g.translate(0, 0, 0.06); g.lathe([[0.13, 0], [0.135, 0.005], [0.095, 0.225], [0.09, 0.22]], 28); g.restore(); g.emissive(null);
}, WORN, undefined, lod);
