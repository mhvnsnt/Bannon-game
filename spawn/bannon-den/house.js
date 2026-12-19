// house.js: THE HOUSE'S WALLS: plaster, the frames of its doors and windows, the stone it stands on. (Its roof: roof.js.)
import { build, material } from "lib/mesh";
import { WORN, cream, dark, upright, rock, box, rnd } from "./stuff.js";
import { E, W, P, WALLS, WINDOW, seat, along, arch } from "./plan.js";
export { attributes } from "lib/mesh";
export const lods = [900, 260];
export const schema = "bool";
export const shader = material(WORN);
// SEAM: how far a wall's inner face runs on into the wall it meets, so that no line is seen between two. STOP: how far a door's stop stands out of its frame, LEAF: and how deep in the frame its leaf lies
const RISE = { door: 0.4, arch: 0.8, archway: 0.35, great: WINDOW.rise }, SEAM = 0.004, STOP = 0.028, LEAF = 0.14;
export const mesh = (m, lod) => build(m, (g) => {
  seat(g); g.smooth(0.5);
  // THE WALLS, each in upright pieces from opening to opening; its head lies in the thickness of the roof's boards
  for (const w of WALLS) along(g, w, () => {
    cream(g); const T = w.thick, end = (s, deep) => (s === 0 ? (deep ? -w.m0 : -SEAM) : s === w.L ? (deep ? w.L + w.m1 : w.L + SEAM) : s), top = (s, deep) => E + 0.006 + P * w.h(end(s, deep), deep);
    const piece = (s0, s1, b0, b1, flat) => g.hull([[s0, b0], [s1, b1]].flatMap(([s, b]) => [0, T].flatMap((deep) => [[end(s, deep), b, deep], [end(s, deep), flat ?? top(s, deep), deep]])));
    const at = [0, ...w.cuts, ...w.open.flatMap((o) => [o[0], o[1]]), w.L].filter((s) => s >= 0 && s <= w.L).sort((a, b) => a - b).filter((s, i, l) => i === 0 || s - l[i - 1] > 0.001);
    for (let i = 0; i + 1 < at.length; i++) {
      const a = at[i], b = at[i + 1], o = w.open.find(([p, q]) => a >= p - 0.001 && b <= q + 0.001);
      if (!o) { piece(a, b, -0.3, -0.3); continue; }
      const [p, q, sill, head, what] = o, rise = RISE[what]; if (sill > 0) piece(a, b, -0.3, -0.3, sill);
      const under = (s) => head + (rise ? rise * Math.sqrt(Math.max(0, 1 - ((s - (p + q) / 2) / ((q - p) / 2)) ** 2)) : 0), n = rise ? Math.max(4, Math.round(((b - a) / (q - p)) * 20)) : 1;
      for (let k = 0; k < n; k++) { const s0 = a + ((b - a) * k) / n, s1 = k === n - 1 ? b : a + ((b - a) * (k + 1)) / n; piece(s0, s1, under(s0), under(s1)); }
    }
    // the frames
    const d0 = Math.min(0, T) - 0.04, d1 = Math.max(0, T) + 0.04, mid = T / 2; dark(g);
    for (const [p, q, sill, head, what, outward] of w.open) {
      if (what === "great") continue;
      // (a door's frame has a stop on its inner side, that its leaf shuts against: it stands behind the leaf, which lies by the face it opens to)
      if (RISE[what]) { const r = RISE[what], wide = (d1 - d0) / 2, A = arch(p, q, head, r, 24).reverse().map(([x, y]) => [x, y, mid]), s0 = outward ? LEAF - wide : wide - LEAF - 0.09, stop = what === "door" ? [[s0 + 0.09, 0.06], [s0 + 0.09, 0.06 + STOP], [s0, 0.06 + STOP], [s0, 0.06]] : []; g.tube([[p, sill, mid], [p, (sill + head) / 2, mid], ...A, [q, (sill + head) / 2, mid], [q, sill, mid]], [[-wide, -0.06], [wide, -0.06], [wide, 0.06], ...stop, [-wide, 0.06], [-wide, -0.06]], 4); }
      else { upright(g); box(g, p - 0.11, sill, d0, p + 0.015, head + 0.02, d1, 0.012); box(g, q - 0.015, sill, d0, q + 0.11, head + 0.02, d1, 0.012); dark(g); box(g, p - 0.17, head - 0.015, d0 - 0.02, q + 0.17, head + 0.15, d1 + 0.02, 0.015); }
      if (sill > 0) {
        box(g, p - 0.17, sill - 0.1, d0 - 0.04, q + 0.17, sill + 0.02, d1 + 0.08, 0.015);
        const rise = RISE[what] ?? 0, up = (s) => head + rise * Math.sqrt(Math.max(0, 1 - ((s - (p + q) / 2) / ((q - p) / 2)) ** 2)), n = Math.max(2, Math.round((q - p) / 1.0)); upright(g); for (let k = 1; k < n; k++) { const s = p + ((q - p) * k) / n; box(g, s - 0.028, sill, mid - 0.04, s + 0.028, up(s), mid + 0.04, 0.01); } dark(g); const bar = rise ? head : sill + (head - sill) * 0.66; box(g, p, bar - 0.025, mid - 0.035, q, bar + 0.025, mid + 0.035, 0.01);
      }
      if (what === "door") { rock(g); box(g, p - 0.14, -0.14, 0.16, q + 0.14, 0.012, W + 0.16, 0.015); dark(g, 0.02); box(g, p, -0.1, -0.03, q, 0.016, 0.2, 0.008); dark(g); }
    }
    // skirtings
    const spans = [[0, w.L]]; for (const [p, q, sill] of w.open) if (sill === 0) { const last = spans.pop(); spans.push([last[0], p - 0.05], [q + 0.05, last[1]]); }
    for (const [p, q] of spans) if (q - p > 0.05) { box(g, p, 0, -0.035, q, 0.17, 0.02, 0.01); if (!w.out) box(g, p, 0, T + Math.sign(T) * 0.035, q, 0.17, T - Math.sign(T) * 0.02, 0.01); }
    if (!w.out) return;
    // OUTSIDE: the stone it stands on, a sill of timber over it, a timber under the eaves, a post on every corner
    for (let c = 0; c < 3; c++) for (let s = -w.m0 - 0.1 * (c % 2), k = 0; s < w.L + w.m1; k++) { const l = 0.45 + 0.5 * rnd(k * 3 + c * 7 + w.L), a = s + 0.006, b = Math.min(w.L + w.m1 + 0.1, s + l - 0.006); s += l; let parts = [[a, b]]; if (c === 2) for (const [p, q, sill] of w.open) if (sill === 0) parts = parts.flatMap(([e, f]) => (f < p - 0.07 || e > q + 0.07 ? [[e, f]] : [[e, p - 0.07], [q + 0.07, f]])); for (const [e, f] of parts) if (f - e > 0.06) { rock(g, 0.16 * (rnd(k * 5 + c * 9 + w.L) - 0.6)); box(g, e, -1.4 + c * 0.6, W - 0.15, f, -0.81 + c * 0.6, W + 0.09 + 0.03 * rnd(k + c), 0.035); } }
    dark(g); for (const [p, q] of spans) { const a = p <= 0 ? -w.m0 : p, b = q >= w.L ? w.L + w.m1 : q; if (b - a > 0.1) box(g, a, 0.37, W - 0.05, b, 0.53, W + 0.05, 0.015); }
    // (a gable's tie lies from post to post, under the roof's edges)
    if (w.gable) box(g, -w.m0 + 0.1, E - 0.5, W - 0.05, w.L + w.m1 - 0.1, E - 0.3, W + 0.055, 0.015);
    upright(g); if (w.m0 > 0.01) box(g, -w.m0 - 0.075, 0.3, W - 0.24, -w.m0 + 0.22, E - 0.2, W + 0.075, 0.02);
    if (w.gable) { const c = w.L / 2; box(g, c - 0.1, E - 0.32, W - 0.05, c + 0.1, E + P * c - 0.1, W + 0.065, 0.015); }
  });
}, WORN, undefined, lod);
