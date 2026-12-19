// wallblock.js: A WALL TO THE FEET, of the house's plan (plan.js; things.yml), never drawn: the house is one thing, and until its shape is made it stops nobody; a wall has no room in its box for a person, so it is met as its box from the first frame.
import { build, material } from "lib/mesh";
import { WORN } from "./stuff.js";
export { attributes } from "lib/mesh";
export const lods = [8192];
export const schema = "bool";
export const shader = material(WORN) + "fn keep(c: VertexOutput) -> bool { return false; }\nfn castShadow(c: VertexOutput) -> bool { return false; }";
export function mesh(m, lod) { if (lod > 1) return; build(m, (g) => { g.color(0.7, 0.01, 250); g.box([-0.5, -0.5, -0.5], [0.5, 0.5, 0.5]); }); }
