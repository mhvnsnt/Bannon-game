// island.js: A LIT PLACE on the floor, this device's own, while the floor plays (floorgame.js): a round of light that says it has been reached.
import { build, material } from "lib/mesh";
export { attributes, lods } from "lib/mesh";
export const schema = "bool";
export const local = true;
export const shader = material();
export const mesh = (m, lod) => build(m, (g) => { g.scale(1 / 1.2, 1, 1 / 1.2); g.smooth(1); g.roughness(1); g.surface(null); const N = 24, R = 0.56; g.color(null); g.emissive(0.55, 0.16, 300, 0.22); for (let k = 0; k < N; k++) { const a = (k / N) * 6.2832, b = ((k + 1) / N) * 6.2832; g.tri([0, 0, 0], [R * Math.cos(a), 0, R * Math.sin(a)], [R * Math.cos(b), 0, R * Math.sin(b)]); g.quad([R * Math.cos(a), -0.04, R * Math.sin(a)], [R * Math.cos(b), -0.04, R * Math.sin(b)], [R * Math.cos(b), 0, R * Math.sin(b)], [R * Math.cos(a), 0, R * Math.sin(a)]); } }, undefined, undefined, lod);
