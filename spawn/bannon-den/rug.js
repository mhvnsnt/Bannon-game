// rug.js: A RUG: an oval of wool, ring within ring, with a braided rim.
import { build, material } from "lib/mesh";
import { rnd } from "./stuff.js";
export { attributes, lods } from "lib/mesh";
export const schema = "bool";
export const shader = material();
export const mesh = (m, lod) => build(m, (g) => {
  g.scale(1 / 2, 25, 1 / 2); g.smooth(0.9); g.roughness(1);
  // (its backing: between two rings no floor is seen)
  g.color(0.66, 0.03, 70); g.lathe([[0.94, 0.0045], [0, 0.0045]], 72);
  for (let k = 0; k < 14; k++) { const a = k / 14 * 0.92, b = (k + 1) / 14 * 0.92, edge = k === 11; g.color(edge ? 0.5 : 0.7 + 0.02 * (rnd(k) - 0.5), edge ? 0.075 : 0.028, edge ? 34 : 76); g.lathe([[a, 0.006], [a + 0.006, 0.009], [b - 0.006, 0.009], [b, 0.006]].reverse(), 72); }
  for (let k = 0; k < 110; k++) { const t = (k / 110) * 6.2832; g.color(0.55 + 0.08 * (k % 2), 0.045, 52); g.save(); g.translate(0.94 * Math.cos(t), 0.004, 0.94 * Math.sin(t)); g.rotate(0, -t + 0.6, 0); g.sphere([0, 0, 0], [0.026, 0.013, 0.038], 8); g.restore(); }
}, undefined, undefined, lod);
