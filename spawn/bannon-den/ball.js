// ball.js: A BALL on the rug, of old red leather: kicked, it rolls. (its body is physics' own)
import { build, material } from "lib/mesh";
import { WORN, rnd } from "./stuff.js";
export { attributes, lods } from "lib/mesh";
export const schema = "bool";
export const shader = material(WORN);
export const mesh = (m, lod) => build(m, (g) => {
  g.smooth(0.9); g.roughness(0.55);
  // two halves, a seam of lighter stitch between, a patch where the laces are
  for (const s of [-1, 1]) { g.color(0.5 + 0.02 * s, 0.17, 28); g.save(); g.translate(0, 0, 0); g.sphere([0, 0, 0], 0.5, 28); g.restore(); }
  g.color(0.82, 0.05, 80); g.torus([0, 0, 0], [0, 1, 0], 0.5, 0.012, 48, 6); g.torus([0, 0, 0], [0, 0, 1], 0.5, 0.012, 48, 6); for (let k = 0; k < 9; k++) { const t = -0.5 + (k / 8); g.sphere([0.5, 0.02 + 0.06 * (k % 2 ? 1 : -1), 0.2 * t], 0.016, 8); }
}, WORN, undefined, lod);
