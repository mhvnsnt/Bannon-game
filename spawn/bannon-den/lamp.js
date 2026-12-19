// lamp.js: THE LAMP over the rug: black enamel, gold within, one warm bulb. Its light is a thing of its own.
import { build, material } from "lib/mesh";
import { WORN } from "./stuff.js";
export { attributes, lods } from "lib/mesh";
export const schema = "bool";
export const shader = material(WORN) + `fn castShadow(c: VertexOutput) -> bool { return false; }`;
// (its box: 1.2 m wide, 1.6 m high; it hangs from its top)
export const mesh = (m, lod) => build(m, (g) => {
  g.scale(1 / 1.2, 1 / 1.6, 1 / 1.2); g.smooth(0.8); g.surface(null); g.color(0.3, 0.012, 260); g.roughness(0.2); g.metalness(0); g.cylinder([0, -0.3, 0], [0, 0.8, 0], 0.012, 0.012, 8); g.lathe([[0.55, -0.62], [0.53, -0.58], [0.4, -0.42], [0.2, -0.34], [0.1, -0.3], [0.07, -0.2], [0, -0.19]], 48); g.color(0.8, 0.13, 72); g.roughness(0.4); g.emissive(0.8, 0.13, 70, 0.5); g.lathe([[0, -0.36], [0.19, -0.37], [0.38, -0.45], [0.53, -0.61], [0.55, -0.62]], 48); g.emissive(0.95, 0.09, 75, 9); g.sphere([0, -0.52, 0], 0.085, 20); g.emissive(null);
}, WORN, undefined, lod);
