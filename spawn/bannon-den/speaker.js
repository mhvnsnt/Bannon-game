// speaker.js: A CABINET that stands out of doors and sounds what the radio in the house does (radio/speakers.js): walnut, a round of cloth behind frets, a brass rim. Its face looks along its -z.
import { build, material } from "lib/mesh";
import { WORN, dark, upright, cloth, box } from "./radio/paints.js";
export { attributes, lods } from "lib/mesh";
export const schema = "bool";
export const shader = material(WORN);
// (its box: 0.5 m wide, 0.8 m high, 0.36 m deep; y from its foot. Its wood ends at -0.15: the cloth stands nine millimetres before it, the frets before that)
export const mesh = (m, lod) => build(m, (g) => {
  g.scale(1 / 0.5, 1 / 0.8, 1 / 0.36); g.translate(0, -0.4, 0); g.smooth(0.6);
  dark(g, -0.1); for (const x of [-0.18, 0.18]) box(g, x - 0.04, 0, -0.15, x + 0.04, 0.06, 0.15, 0.014);
  upright(g, 0.02); box(g, -0.25, 0.05, -0.15, 0.25, 0.8, 0.17, 0.03);
  cloth(g); g.color(0.62, 0.07, 74); g.save(); g.translate(0, 0.46, -0.159); g.extrude(Array.from({ length: 32 }, (_, k) => [0.19 * Math.cos((k * Math.PI) / 16), 0.19 * Math.sin((k * Math.PI) / 16)]), 0.02, 0.002); g.restore();
  g.surface(null); g.color(0.78, 0.11, 82); g.roughness(0.3); g.metalness(0.9); g.torus([0, 0.46, -0.168], [0, 0, 1], 0.195, 0.013, 36, 8); g.metalness(0);
  dark(g, -0.02); for (const x of [-0.1, 0, 0.1]) { const h = Math.sqrt(0.19 ** 2 - x * x); g.tube([[x, 0.46 - h, -0.172], [x, 0.46 + h, -0.172]], 0.009, 8); }
}, WORN, undefined, lod);
