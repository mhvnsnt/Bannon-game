// clockhand.js: A HAND OF THE CLOCK, this device's own (hours.js lays it and turns it): a blade of black iron about its pin, as long each way as its box is.
import { build, material } from "lib/mesh";
export { attributes, lods } from "lib/mesh";
export const schema = "bool";
export const local = true;
export const requires = ["passable"];
export const shader = material();
export const mesh = (m, lod) => build(m, (g) => {
  g.surface(null); g.color(0.16, 0.015, 60); g.roughness(0.5); g.metalness(0); const z = [-0.5, 0.5];
  g.hull([[-0.16, -0.14], [0.16, -0.14], [-0.5, 0.3], [0.5, 0.3], [0, 0.5]].flatMap(([x, y]) => z.map((d) => [x, y, d])));
}, undefined, undefined, lod);
