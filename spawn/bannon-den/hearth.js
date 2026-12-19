// hearth.js: THE HEARTH: hewn stone, an oak mantel, a plaster hood. Its fire is a thing of its own (fire, in things.yml). It faces its -z.
import { build, material } from "lib/mesh";
import { WORN, cream, dark, rock, iron, box, rnd } from "./stuff.js";
export { attributes, lods } from "lib/mesh";
export const schema = "bool";
export const shader = material(WORN);
// (its box: 2 m wide, 4.6 m high, 1.2 m deep; y from its foot. roof.js takes its plaster on up)
export const mesh = (m, lod) => build(m, (g) => {
  g.scale(1 / 2, 1 / 4.6, 1 / 1.2); g.translate(0, -2.3, 0); g.smooth(0.5);
  for (let k = 0; k < 4; k++) { rock(g, 0.1 * (rnd(k) - 0.4)); box(g, -1 + k * 0.5 + 0.006, 0, -0.6, -0.5 + k * 0.5 - 0.006, 0.16, 0.6, 0.03); }
  // (the pillars' core, and the lintel's: nothing is seen between two stones)
  rock(g, -0.3); for (const s of [-1, 1]) box(g, s * 0.46, 0.1, -0.36, s * 0.8, 1.2, 0.5, 0); box(g, -0.8, 1.2, -0.4, 0.8, 1.42, 0.5, 0);
  for (let c = 0; c < 5; c++) for (const s of [-1, 1]) { const z0 = -0.42, h = 0.2; for (let i = 0; i < 2; i++) { rock(g, 0.16 * (rnd(c * 7 + i * 3 + s) - 0.55)); const cut = c % 2 ? 0.16 : 0.26; const a = i ? 0.42 + cut : 0.42, b = i ? 0.84 : 0.42 + cut; box(g, s * a + s * 0.005, 0.16 + c * h + 0.005, z0 + 0.02 * rnd(c + i), s * b - s * 0.005, 0.16 + (c + 1) * h - 0.005, 0.55, 0.025); } }
  for (let k = 0; k < 3; k++) { rock(g, 0.12 * (rnd(k + 40) - 0.4)); box(g, -0.84 + k * 0.56 + 0.005, 1.165, -0.44, -0.28 + k * 0.56 - 0.005, 1.4, 0.55, 0.03); } for (let k = 0; k < 5; k++) { const a = Math.PI * (0.25 + k * 0.1), b = Math.PI * (0.35 + k * 0.1) - 0.02, q = (t, r) => [r * Math.cos(t), 0.62 + r * Math.sin(t)]; rock(g, 0.14 * (rnd(k + 60) - 0.4)); g.hull([a, b].flatMap((t) => [-0.45, 0.4].flatMap((z) => [[...q(t, 0.6), z], [...q(t, 0.84), z]]))); }
  g.surface("stone", 1.4); g.color(0.2, 0.01, 50); g.roughness(1); box(g, -0.5, 0.15, 0.3, 0.5, 1.2, 0.55, 0); box(g, -0.5, 0.15, -0.3, 0.5, 0.18, 0.5, 0);
  iron(g); for (const x of [-0.26, 0, 0.26]) box(g, x - 0.015, 0.24, -0.16, x + 0.015, 0.27, 0.2, 0.005); for (const z of [-0.16, 0.2]) box(g, -0.32, 0.22, z - 0.015, 0.32, 0.25, z + 0.015, 0.005); for (const s of [-1, 1]) { box(g, s * 0.3 - 0.02, 0.17, -0.2, s * 0.3 + 0.02, 0.46, -0.16, 0.008); g.sphere([s * 0.3, 0.49, -0.18], 0.035, 12); }
  dark(g, -0.2); for (const [x, y, a] of [[-0.12, 0.32, 0.1], [0.13, 0.33, -0.16], [0, 0.45, 0.3]]) { g.save(); g.translate(x, y, 0.02); g.rotate(0, a + 1.57, 0); g.cylinder([0, 0, -0.34], [0, 0, 0.34], 0.075, 0.065, 10); g.restore(); }
  dark(g, 0.02); box(g, -1, 1.4, -0.56, 1, 1.6, 0.58, 0.035);
  cream(g); g.hull([[-0.82, 1.6, -0.36], [0.82, 1.6, -0.36], [-0.82, 1.6, 0.55], [0.82, 1.6, 0.55], [-0.42, 3.1, -0.24], [0.42, 3.1, -0.24], [-0.42, 3.1, 0.6], [0.42, 3.1, 0.6]]);
}, WORN, undefined, lod);
