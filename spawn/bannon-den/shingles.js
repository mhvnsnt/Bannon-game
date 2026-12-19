// shingles.js: THE ROOF FROM OUTSIDE: shingles in rows over every plane of it, and a cap along every ridge and hip.
import { build, material } from "lib/mesh";
import { WORN, tile, beam, rnd } from "./stuff.js";
import { E, P, OG, GX, GW, U, UW, VL, ROOF, seat, clip, area, reach } from "./plan.js";
export { attributes } from "lib/mesh";
export const lods = [900, 260];
export const schema = "bool";
export const shader = material(WORN);
// ROW, WIDE: a shingle's own depth and width. Its plainest form, which every device makes first and one sees from far off, is of shingles twice as deep and three times as wide.
const LAP = 1.3;
export const mesh = (m, lod) => build(m, (g) => {
  const far = lod > 2, ROW = far ? 0.47 : 0.235, WIDE = far ? 1.32 : 0.44; seat(g); g.smooth(0.3);
  ROOF.forEach(([p, parts], n) => {
    for (const poly of parts) {
      if (poly.length < 3) continue; const [lo, hi] = reach(poly, p.d), side = (x, z) => x * p.t[0] + z * p.t[1];
      for (let r = Math.floor(lo / ROW); r * ROW < hi; r++) {
        const a = Math.max(lo, r * ROW), b = (r + LAP) * ROW, row = clip(poly, (x, z) => p.d(x, z) - a, (x, z) => b - p.d(x, z)); if (row.length < 3) continue; const [t0, t1] = reach(row, side);
        for (let k = Math.floor(t0 / WIDE) - 1; k * WIDE < t1 + 0.4; k++) {
          const edge = (j) => j * WIDE + 0.24 * rnd(r * 17 + j * 5 + n * 3) + 0.2 * (r & 1), p0 = edge(k) + 0.006, p1 = edge(k + 1) - 0.006, one = clip(row, (x, z) => side(x, z) - p0, (x, z) => p1 - side(x, z)); if (one.length < 3 || area(one) < 0.0006) continue;
          const lift = 0.085 + 0.03 * rnd(r * 7 + k * 11 + n); tile(g, 0.14 * (rnd(r * 13 + k * 3 + n * 5) - 0.5));
          // (its top, and the edges of it that show: its under side and its head lie under the rows about it)
          const q = one.map(([x, z]) => { const d = p.d(x, z), y = E + P * d, u = (d - r * ROW) / (LAP * ROW); return [[x, y + 0.062 + lift * (1 - u) + 0.016, z], [x, y + 0.062 + (lift - 0.03) * (1 - u) * 0.9, z], u > 0.98]; });
          let s = 0; one.forEach(([x, z], i) => { const [x1, z1] = one[(i + 1) % one.length]; s += x * z1 - x1 * z; }); if (s > 0) q.reverse();
          for (let i = 1; i + 1 < q.length; i++) g.tri(q[0][0], q[i][0], q[i + 1][0]);
          q.forEach((a, i) => { const b = q[(i + 1) % q.length]; if (!a[2] || !b[2]) g.quad(a[0], a[1], b[1], b[0]); });
        }
      }
    }
  });
  // the caps
  const cap = (a, da, b, db) => { const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.42), q = (u) => [a[0] + (b[0] - a[0]) * u, E + P * (da + (db - da) * u) + 0.15, a[1] + (b[1] - a[1]) * u]; for (let k = 0; k < n; k++) { tile(g, 0.14 * (rnd(k * 3 + n) - 0.5) - 0.03); const s = q(k / n), e = q((k + 1.12) / n); e[1] += 0.03; beam(g, s, e, 0.24, 0.1, 0.03); } };
  cap([-OG - 0.04, 3.45], 3.45, [5.99, 3.45], 3.45); cap([7.058, 7.5], -0.6, [5.99, 3.45], 3.45); cap([10.95, 2.153], 2.153, [5.99, 3.45], 3.45); cap(U(UW / 2, -OG - 0.04), UW / 2, U(UW / 2, VL + OG + 0.04), UW / 2); cap([GX, 7.69], GW, [GX, 6.9 - GW], GW); 
}, WORN, undefined, lod);
