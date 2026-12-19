// lantern.js: A LANTERN on a tall post, by the path: the house's timber, an arm, an iron lamp whose four panes glow. (Its light: a thing of its own.)
import { build, material } from "lib/mesh";
import { WORN, dark, upright, rock, iron, box, beam } from "./stuff.js";
export { attributes, lods } from "lib/mesh";
export const schema = "bool";
export const shader = material(WORN);
// (its box: 1.6 m wide, 3.6 m high, 0.7 m deep; y from its foot; the lamp hangs on its +x side)
export const mesh = (m, lod) => build(m, (g) => {
  g.scale(1 / 1.6, 1 / 3.6, 1 / 0.7); g.translate(0, -1.8, 0); g.smooth(0.5); const x = -0.42;
  rock(g); g.hull([[-0.3, 0.16], [0.3, 0.16], [0.34, -0.2], [-0.34, -0.2]].flatMap(([a, y]) => [[x + a, y, -Math.abs(a)], [x + a, y, Math.abs(a)]]));
  upright(g); box(g, x - 0.1, 0.14, -0.1, x + 0.1, 3.42, 0.1, 0.025); g.hull([[-0.13, 3.4], [0.13, 3.4], [0, 3.6]].flatMap(([a, y]) => [[x + a, y, -Math.abs(a)], [x + a, y, Math.abs(a)]]));
  dark(g); box(g, x - 0.22, 3.0, -0.075, x + 1.02, 3.15, 0.075, 0.02); beam(g, [x + 0.08, 2.5, 0], [x + 0.56, 3.02, 0], 0.1, 0.11);
  iron(g); for (const y of [0.55, 2.86]) box(g, x - 0.115, y, -0.115, x + 0.115, y + 0.07, 0.115, 0.012);
  // (the lamp: a ring, a chain of two links, a cap, its cage, its floor)
  const c = x + 0.86; g.torus([c, 2.95, 0], [0, 0, 1], 0.05, 0.014, 16, 8); g.torus([c, 2.86, 0], [1, 0, 0], 0.05, 0.014, 16, 8);
  g.cylinder([c, 2.74, 0], [c, 2.81, 0], 0.07, 0.04, 12); g.hull([[-0.24, 2.6], [0.24, 2.6], [-0.07, 2.76], [0.07, 2.76]].flatMap(([a, y]) => [[c + a, y, -Math.abs(a)], [c + a, y, Math.abs(a)]])); box(g, c - 0.22, 2.02, -0.22, c + 0.22, 2.08, 0.22, 0.012); box(g, c - 0.1, 1.95, -0.1, c + 0.1, 2.03, 0.1, 0.02);
  for (const a of [-1, 1]) for (const b of [-1, 1]) beam(g, [c + a * 0.17, 2.05, b * 0.17], [c + a * 0.2, 2.62, b * 0.2], 0.028, 0.028, 0.004); for (const s of [-1, 1]) { box(g, c - 0.2, 2.33, s * 0.19 - 0.009, c + 0.2, 2.35, s * 0.19 + 0.009, 0); box(g, c + s * 0.19 - 0.009, 2.33, -0.2, c + s * 0.19 + 0.009, 2.35, 0.2, 0); }
  g.surface(null); g.color(0.95, 0.09, 78); g.roughness(0.9); g.metalness(0); g.emissive(0.9, 0.13, 70, 2.2); g.hull([[-0.15, 2.09], [0.15, 2.09], [0.18, 2.59], [-0.18, 2.59]].flatMap(([a, y]) => [[c + a, y, -Math.abs(a)], [c + a, y, Math.abs(a)]])); g.emissive(null);
}, WORN, undefined, lod);
