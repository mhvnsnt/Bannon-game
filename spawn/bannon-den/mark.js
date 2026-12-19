// mark.js: THE LIGHT OVER THE NEXT THING TO DO (next.js), this device's own: a small gold diamond that turns.
import { build, material } from "lib/mesh";
export { attributes, lods } from "lib/mesh";
export const schema = "bool";
export const local = true;
export const requires = ["passable"];
export const shader = material() + `fn castShadow(c: VertexOutput) -> bool { return false; }`;
export const mesh = (m, lod) => build(m, (g) => { g.flat(); g.surface(null); g.roughness(0.5); g.metalness(0); g.color(0.9, 0.15, 82); g.emissive(0.9, 0.15, 80, 2.4); g.hull([[0, 0.5, 0], [0, -0.5, 0], [0.32, 0, 0], [-0.32, 0, 0], [0, 0, 0.32], [0, 0, -0.32]]); }, undefined, undefined, lod);
