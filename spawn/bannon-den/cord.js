// cord.js: THE CORD a lamp hangs by, where the roof is high over it.
import { build, material } from "lib/mesh";
export { attributes, lods } from "lib/mesh";
export const schema = "bool";
export const requires = ["passable"];
export const shader = material() + `fn castShadow(c: VertexOutput) -> bool { return false; }`;
export const mesh = (m, lod) => build(m, (g) => { g.surface(null); g.color(0.1, 0.01, 260); g.roughness(0.6); g.metalness(0); g.cylinder([0, -0.5, 0], [0, 0.5, 0], 0.5, 0.5, 8); }, undefined, undefined, lod);
