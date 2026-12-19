// darkfloor.js: THE FLOOR gone dark while it plays, this device's own: a sheet of night just over the boards, under the islands.
import { build, material } from "lib/mesh";
export { attributes, lods } from "lib/mesh";
export const schema = "bool";
export const local = true;
export const shader = material();
export const mesh = (m, lod) => build(m, (g) => { g.surface(null); g.roughness(1); g.color(0.02, 0.02, 280); g.opacity(0.84); g.quad([-0.5, 0, -0.5], [-0.5, 0, 0.5], [0.5, 0, 0.5], [0.5, 0, -0.5]); }, undefined, undefined, lod);
