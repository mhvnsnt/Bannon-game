// dock.js: THE JETTY: boards on posts, rope on their heads. It starts from a sill of stone set in the bank and runs out along its -z.
import { build, material } from "lib/mesh";
import { WORN, dark, upright, rock, box, rnd } from "./stuff.js";
export { attributes, lods } from "lib/mesh";
export const schema = "bool";
export const shader = material(WORN);
// (its box: 3.4 m wide, 8 m high, 17 m long; its boards lie at 0.75 m over the water, two metres over its box's middle; its posts go down into the lake's floor)
export const mesh = (m, lod) => build(m, (g) => {
  g.scale(1 / 3.4, 1 / 8, 1 / 17); g.translate(0, 2, 0); g.smooth(0.6);
  for (let k = 0; k < 50; k++) { g.surface("oak", 1.2); g.color(0.74 + 0.12 * (rnd(k) - 0.5), 0.03, 70); g.roughness(0.85); g.metalness(0); const z = -8.4 + k * 0.3; box(g, -1.1 + 0.05 * (rnd(k * 3) - 0.5), 0.68, z + 0.008, 1.1 + 0.05 * (rnd(k * 5) - 0.5), 0.75, z + 0.292, 0.012); }
  for (const x of [-0.8, 0.8]) { dark(g); box(g, x - 0.08, 0.48, -8.3, x + 0.08, 0.68, 6.7, 0.02); }
  // (under each pair of posts' heads a timber from one to the other: the two long ones lie on it)
  for (let k = 0; k < 6; k++) { const z = -8.1 + k * 2.8; dark(g, -0.03); box(g, -1.27, 0.34, z - 0.09, 1.27, 0.49, z + 0.09, 0.02); }
  for (let k = 0; k < 6; k++) for (const s of [-1, 1]) { const z = -8.1 + k * 2.8; upright(g, -0.06); g.cylinder([s * 1.14, -5.8, z], [s * 1.14, 1.3 + 0.12 * rnd(k + s), z], 0.13, 0.115, 14); if (k % 2) continue; g.surface(null); for (let t = 0; t < 4; t++) { g.color(0.6 + 0.04 * (t % 2), 0.045, 78); g.torus([s * 1.14, 0.98 + t * 0.042, z], [0.03 * (t % 2), 1, 0.02], 0.128, 0.021, 20, 6); } }
  // the sill: three hewn stones across its foot, and a lower one before them
  for (let k = 0; k < 3; k++) { rock(g, 0.12 * (rnd(k + 3) - 0.6)); box(g, -1.32 + k * 0.88 + 0.01, -1.2, 6.55, -0.44 + k * 0.88 - 0.01, 0.74, 7.5, 0.04); } for (let k = 0; k < 2; k++) { rock(g, 0.12 * (rnd(k + 9) - 0.6)); box(g, -1.1 + k * 1.1 + 0.01, -1.2, 7.5, k * 1.1 - 0.01, 0.69, 8.3, 0.04); }
}, WORN, undefined, lod);
