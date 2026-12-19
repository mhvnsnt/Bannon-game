// radio/needle.js: THE DIAL'S NEEDLE, which each device moves along the glass (listen.js).
import { build, material } from "lib/mesh";
export { attributes, lods } from "lib/mesh";
export const schema = "bool";
export const local = true;
export const shader = material();
export const mesh = (m, lod) => build(m, (g) => { g.color(0.45, 0.2, 28); g.roughness(0.5); g.emissive(0.5, 0.2, 28, 0.6); g.box([-0.5, -0.5, -0.5], [0.5, 0.5, 0.5], 0); }, undefined, undefined, lod);
