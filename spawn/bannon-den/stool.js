// stool.js: A STOOL by the fire.
import { build, material } from "lib/mesh";
import { WORN } from "./stuff.js";
export { attributes, lods } from "lib/mesh";
export const schema = "bool";
export const shader = material(WORN);
export const mesh = (m, lod) => build(m, (g) => {
  g.scale(2, 2, 2); g.smooth(0.7); g.surface("oak", 0.6); g.color(0.86, 0.06, 70); g.roughness(0.55); for (let k = 0; k < 4; k++) { const a = k * 1.571 + 0.785; g.cylinder([0.17 * Math.cos(a), -0.25, 0.17 * Math.sin(a)], [0.13 * Math.cos(a), 0.16, 0.13 * Math.sin(a)], 0.02, 0.028, 10); } g.torus([0, -0.06, 0], [0, 1, 0], 0.15, 0.014, 24, 8); g.lathe([[0, 0.13], [0.2, 0.13], [0.21, 0.17], [0, 0.17]], 32); g.surface("velvet", 0.5); g.color(0.5, 0.06, 150); g.roughness(1); g.lathe([[0, 0.165], [0.2, 0.165], [0.215, 0.2], [0.19, 0.235], [0.1, 0.25], [0, 0.252]], 32);
}, WORN, undefined, lod);
