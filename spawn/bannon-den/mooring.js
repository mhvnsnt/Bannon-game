// mooring.js: THE TWO ROPES the boat lies by: from its bow and its stern to the coils on the jetty's posts.
import { build, material } from "lib/mesh";
export { attributes, lods } from "lib/mesh";
export const schema = "bool";
export const requires = ["passable"];
export const shader = material();
// (its box: 2.4 m wide, 1.4 m high, 6.4 m long, about [5.2, 0.6, -39.3]: from here a place is the land's own. A rope: from a post to the boat, and how far it hangs)
export const mesh = (m, lod) => build(m, (g) => {
  g.scale(1 / 2.4, 1 / 1.4, 1 / 6.4); g.translate(-5.2, -0.6, 39.3); g.smooth(0.8); g.surface(null); g.color(0.6, 0.045, 78); g.roughness(1); g.metalness(0);
  for (const [a, b, hangs] of [[[4.25, 1.05, -42.04], [5.63, 0.54, -39.83], 0.22], [[4.27, 1.05, -36.52], [6.0, 0.43, -37.14], 0.18]]) g.tube(Array.from({ length: 15 }, (_, k) => { const u = k / 14; return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u - hangs * 4 * u * (1 - u), a[2] + (b[2] - a[2]) * u]; }), 0.017, 8);
}, undefined, undefined, lod);
