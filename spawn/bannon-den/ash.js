// ash.js: WHAT IS LEFT of what burned: a low grey heap with black ends of wood in it (fire.js lays it, smoking; Savi sweeps it up as she asks what to make first).
import { build, material } from "lib/mesh";
import { WORN, rnd, beam } from "./stuff.js";
export { attributes, lods } from "lib/mesh";
export const schema = "bool";
export const requires = ["passable"];
export const shader = material(WORN);
// (a box of 1, its heap on the floor of it)
export const mesh = (m, lod) => build(m, (g) => {
  g.smooth(0.5); g.surface("stone", 0.6); g.roughness(1); g.metalness(0); g.emissive(null);
  g.color(0.66, 0.008, 70); g.lathe([[0.48, -0.5], [0.44, -0.42], [0.34, -0.2], [0.2, 0.02], [0.08, 0.14], [0, 0.16]], 26);
  for (let k = 0; k < 16; k++) { const a = k * 2.4, r = 0.1 + 0.34 * rnd(k); g.color(0.54 + 0.32 * rnd(k * 3), 0.008, 70); g.sphere([r * Math.cos(a), 0.1 - 1.15 * r, r * Math.sin(a)], [0.05 + 0.06 * rnd(k * 5), 0.06 + 0.1 * rnd(k * 7), 0.05 + 0.05 * rnd(k * 11)], 10); }
  g.surface("oak", 0.5); g.color(0.13, 0.01, 50); for (let k = 0; k < 5; k++) { const a = k * 1.26 + rnd(k), r = 0.3 + 0.12 * rnd(k * 9); beam(g, [r * Math.cos(a), -0.4, r * Math.sin(a)], [0.06 * Math.cos(a + 2), 0.2 + 0.28 * rnd(k * 13), 0.06 * Math.sin(a + 2)], 0.03, 0.07, 0.008); }
  g.surface(null); g.emissive(0.66, 0.2, 42, 4); g.color(0.6, 0.2, 42); for (let k = 0; k < 18; k++) { const a = k * 2.1 + 1, r = 0.32 * rnd(k * 17); g.sphere([r * Math.cos(a), 0.13 - 1.1 * r, r * Math.sin(a)], [0.014, 0.04, 0.014], 6); }
}, WORN, undefined, lod);
