// clock.js: A CLOCK on the wall, its back to its +z: a turned case of walnut, a brass rim, a cream face with its twelve hours. (Its hands: clockhand.js; what they tell: hours.js.)
import { build, material } from "lib/mesh";
import { WORN, dark, brass } from "./stuff.js";
export { attributes, lods } from "lib/mesh";
export const schema = "bool";
export const shader = material(WORN);
// (its box: 0.55 m wide and high, 0.12 m deep. HOURS: each hour's letters. FACE: how far before the wall's side of its box the face lies)
const HOURS = ["XII", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI"], WIDE = { I: 0.013, V: 0.026, X: 0.026 }, TALL = 0.019;
export const mesh = (m, lod) => build(m, (g) => {
  g.scale(1 / 0.55, 1 / 0.55, 1 / 0.12); g.smooth(0.7); g.rotate(-Math.PI / 2, 0, 0);
  // (from here y is out of the wall, and z up)
  dark(g); g.lathe([[0.246, -0.06], [0.262, -0.05], [0.275, -0.02], [0.268, 0.012], [0.25, 0.03], [0.232, 0.028], [0.222, 0.012], [0.22, -0.02]], 56);
  brass(g); g.torus([0, 0.008, 0], [0, 1, 0], 0.22, 0.007, 56, 8); g.metalness(0);
  g.surface(null); g.roughness(0.85); g.color(0.95, 0.025, 88); g.lathe([[0.222, 0], [0, 0]], 56);
  g.color(0.2, 0.02, 50); g.flat(); for (const r of [0.2, 0.146]) g.torus([0, 0, 0], [0, 1, 0], r, 0.0012, 56, 4);
  // (a hand's breadth to the right, as one looks at it, is -x)
  HOURS.forEach((word, n) => {
    const a = (n * Math.PI) / 6, s = Math.sin(a), c = Math.cos(a), at = (t, o) => { const r = 0.173 + o; return [-(t * c + r * s), r * c - t * s]; };
    const stroke = (t0, o0, t1, o1, w) => { const P = []; for (const [t, o] of [[t0, o0], [t1, o1]]) for (const e of [-w / 2, w / 2]) { const [x, z] = at(t + e, o); P.push([x, -0.001, z], [x, 0.0022, z]); } g.hull(P); };
    let t = -[...word].reduce((n, l) => n + WIDE[l], 0) / 2;
    for (const l of word) { const w = WIDE[l], m = t + w / 2, h = w / 2 - 0.004; if (l === "I") stroke(m, -TALL, m, TALL, 0.006); else if (l === "V") { stroke(m - h, TALL, m, -TALL, 0.006); stroke(m + h, TALL, m, -TALL, 0.003); } else { stroke(m - h, TALL, m + h, -TALL, 0.006); stroke(m + h, TALL, m - h, -TALL, 0.003); } t += w; }
  });
}, WORN, undefined, lod);
