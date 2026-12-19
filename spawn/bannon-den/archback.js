// archback.js: THE BACK OF AN ARCH: it is built against a wall of its own stones, so what it holds is come to from before it alone. Until it holds anything it is a niche.
import { build, material } from "lib/mesh";
import { WORN, rock, moss, rnd } from "./stuff.js";
export { attributes, lods } from "lib/mesh";
export const schema = "bool";
export const shader = material(WORN);
// (its box: 2.5 m wide, 3.5 m high, 0.3 m deep; courses of stones, each course half a stone on from the one under it. H: a course's height: the lowest lies in the ground)
const H = 0.35, w = 0.625;
export const mesh = (m, lod) => build(m, (g) => {
  g.scale(1 / 2.5, 1 / 3.5, 1 / 0.3); g.translate(0, -1.75, 0); g.smooth(0.5);
  // (a wall behind the stones: nothing shows between them)
  rock(g, -0.3); g.box([-1.24, 0, -0.07], [1.24, 3.49, 0.07], 0);
  for (let r = 0; r < 10; r++) for (let k = -1; k < 4; k++) {
    const off = r % 2 ? w / 2 : 0, x0 = Math.max(-1.25, -1.25 + off + k * w), x1 = Math.min(1.25, -1.25 + off + (k + 1) * w); if (x1 - x0 < 0.08) continue;
    rock(g, 0.14 * (rnd(r * 7 + k * 3.1) - 0.5) - 0.08); const out = 0.03 * rnd(r * 5 + k + 9); g.box([x0 + 0.012, r * H + 0.012, -0.11 - out], [x1 - 0.012, (r + 1) * H - 0.012, 0.11 + out], 0.04);
  }
  // moss along its foot, before it and behind it
  for (let k = 0; k < 30; k++) { const r = 0.03 + 0.05 * rnd(k * 11); moss(g, [(rnd(k * 3.3) - 0.5) * 2.3, H - 0.05 + 0.03 * rnd(k), (k % 2 ? 1 : -1) * (0.11 + 0.03 * rnd(k * 1.7))], [r, 0.6 * r, 0.6 * r], rnd(k * 5)); }
}, WORN, undefined, lod);
