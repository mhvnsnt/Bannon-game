// geometry/plants.js: WHAT GROWS AND LIES ON THE LAND, as meshes lib/geometry takes: each in metres on its own foot, its leaves loose (the
// wind moves them), its wood and its stone skins. Every one is made anew by its own dice, four times over.
import { build, attributes } from "lib/mesh";
const R = () => Math.random(), mix = (a, b, t) => a + (b - a) * t, TAU = 6.28318;
const unit = (v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const across = (d) => { const u = unit(cross(d, Math.abs(d[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0])); return [u, cross(d, u)]; };
export const surfaces = {
  bark: "cdn/texture-crisp-stylized-hand-painted-rough-oak-tree-bark-deep-vertical-furrows-warm-brown.png.pbr.json",
  boulder: "cdn/texture-crisp-stylized-game-art-cliff-rock-large-angular-blocks-golden-sandstone-bevelled-edges.png.pbr.json",
};
// a skin through the points P, W(i, turn) its radius at each
function limb(g, P, W, sides, l, c, h) {
  g.surface("bark", 1.4); g.color(l, c, h); g.smooth(1.4); const n = P.length, rings = []; let u = null;
  for (let i = 0; i < n; i++) {
    const d = unit(add(P[Math.min(n - 1, i + 1)], P[Math.max(0, i - 1)], -1));
    if (u === null) u = across(d)[0]; else { const k = u[0] * d[0] + u[1] * d[1] + u[2] * d[2]; u = unit(add(u, d, -k)); }
    const v = cross(d, u); rings.push(Array.from({ length: sides }, (_, k) => { const t = (k / sides) * TAU, r = W(i / (n - 1), t); return add(add(P[i], u, Math.cos(t) * r), v, Math.sin(t) * r); }));
  }
  for (let i = 0; i < n - 1; i++) for (let k = 0; k < sides; k++) { const j = (k + 1) % sides; g.quad(rings[i][k], rings[i][j], rings[i + 1][j], rings[i + 1][k]); }
  g.surface(null);
}
// a leaf: a rounded blade of six corners folded along its rib, one half lighter than the other (a needle, and a leaf of the woods, is two faces), at p, lying along `way`, its upper side toward `up`
function leaf(g, p, way, up, long, wide, l, c, h, plain = wide < 0.3 * long) {
  const s = unit(cross(way, up)), f = 0.22 * wide, at = (u, w, o) => add(add(add(p, way, long * u), s, wide * w), up, o), tip = at(1, 0, -0.5 * f);
  g.surface(null);
  if (plain) { g.color(l, c, h); g.tri(p, at(0.45, 1, 2 * f), tip); g.tri(p, tip, at(0.45, -1, 2 * f)); return; }
  const a1 = at(0.22, 0.78, f), a2 = at(0.62, 0.86, f), b1 = at(0.22, -0.78, f), b2 = at(0.62, -0.86, f);
  g.color(l + 0.02, c, h); g.tri(p, a1, a2); g.tri(p, a2, tip); g.color(l - 0.04, c, h); g.tri(p, tip, b2); g.tri(p, b2, b1);
}
// A MASS OF LEAVES on a round head: middle, radius [across, up]; shingled: each lies on the head and points out and down, the top ones lighter. all: the tree's heads (none grows inside another). wood: 1 in the woods, 2 far off in them: fewer leaves, broader and plain, and none that the crown hides
function mass(g, c, q, all, n, long, hue, low, high, l0, l1, wood = 0) {
  const seed = R() * 9, mid = [0, 1, 2].map((i) => all.reduce((x, e) => x + e[0][i], 0) / all.length), from = [c[0] - mid[0], c[1] - mid[1], c[2] - mid[2]], off = Math.hypot(...from); n = Math.max(6, Math.round(n * [0.5, 0.3, 0.24][wood])); long *= [1, 1.14, 1.32][wood];
  for (let k = 0; k < n; k++) {
    const u = 1 - (2 * (k + 0.5)) / n, a = k * 2.39996 + seed, s = Math.sqrt(1 - u * u), shell = 0.74 + 0.3 * R(), o = [s * Math.cos(a), u, s * Math.sin(a)], p = [c[0] + o[0] * q * shell, c[1] + o[1] * q * 0.82 * shell, c[2] + o[2] * q * shell];
    if (u < -0.82 || (wood > 0 && off > 0.3 * q && o[0] * from[0] + o[1] * from[1] + o[2] * from[2] < -0.15 * off)) continue; let hid = false; for (const e of all) if (e[0] !== c && Math.hypot(p[0] - e[0][0], (p[1] - e[0][1]) / 0.82, p[2] - e[0][2]) < e[1] * 0.66) { hid = true; break; } if (hid) continue;
    const out = unit([o[0] + 0.5 * (R() - 0.5), o[1] + 0.5 * (R() - 0.5), o[2] + 0.5 * (R() - 0.5)]), fall = unit(add([o[0] * 0.55 + (R() - 0.5) * 0.9, -0.55 + 0.5 * u + (R() - 0.5) * 0.5, o[2] * 0.55 + (R() - 0.5) * 0.9], out, -0.1)), w = cross(fall, out), up = unit(cross(w, fall));
    const t = Math.min(1, Math.max(0, (p[1] - low) / (high - low))), deep = (shell - 0.74) / 0.3, lite = mix(l0, l1, 0.12 + 0.5 * t * t + 0.3 * deep * (0.4 + 0.6 * t) + 0.14 * (R() - 0.5)), L = long * (0.8 + 0.5 * R());
    leaf(g, p, fall, up[0] * o[0] + up[1] * o[1] + up[2] * o[2] < 0 ? [-up[0], -up[1], -up[2]] : up, L * 1.32, L * 0.42, lite, mix(0.085, 0.12, lite), hue - 14 * (lite - 0.5) + 6 * (R() - 0.5), wood > 0);
  }
  g.surface(null);
}
// A BROAD TREE: a fat trunk that flares into roots and parts into limbs, each to a head of the crown. tall: metres. of: how broad, how many heads
function broad(g, tall, wide, heads, hue, l0, l1, n, long, wood = 0, bark = [0.5, 0.045, 55]) {
  const k = tall * 0.034, lean = [(R() - 0.5) * wide * 0.5, 0, (R() - 0.5) * wide * 0.5], fork = [lean[0] * 0.6, tall * 0.4, lean[2] * 0.6], mid = [lean[0], tall * 0.6, lean[2]], all = [], seed = R() * TAU;
  all.push([[mid[0], mid[1] + wide * 0.62, mid[2]], wide * 0.55]); const lowN = Math.ceil((heads - 1) * 0.58), upN = heads - 1 - lowN;
  for (let b = 0; b < lowN; b++) { const a = (b / lowN) * TAU + seed + 0.5 * (R() - 0.5), d = wide * (0.62 + 0.2 * R()); all.push([[mid[0] + Math.cos(a) * d, mid[1] + wide * (-0.04 + 0.24 * R()), mid[2] + Math.sin(a) * d], wide * (0.38 + 0.1 * R())]); }
  for (let b = 0; b < upN; b++) { const a = (b / upN) * TAU + seed * 1.7, d = wide * (0.34 + 0.16 * R()); all.push([[mid[0] + Math.cos(a) * d, mid[1] + wide * (0.4 + 0.2 * R()), mid[2] + Math.sin(a) * d], wide * (0.38 + 0.12 * R())]); }
  let low = 1e9, high = -1e9; for (const [c, q] of all) { low = Math.min(low, c[1] - q * 0.7); high = Math.max(high, c[1] + q * 0.82); }
  const N = 9, P = [], bend = tall * 0.03; for (let i = 0; i <= N; i++) { const u = i / N; P.push([fork[0] * u * u + bend * Math.sin(u * 3 + seed) * u * (1 - u) * 3, -0.5 + (fork[1] + 0.5) * u, fork[2] * u * u + bend * Math.cos(u * 2.6 + seed * 2) * u * (1 - u) * 3]); }
  const lobes = 5 + Math.floor(2 * R()); limb(g, P, (u, a) => k * (0.8 + 0.2 * (1 - u) + 1.0 * Math.exp(-u * 8) * (0.6 + 0.6 * Math.max(-0.4, Math.cos(lobes * a + seed))) + 0.06 * Math.cos(lobes * a + seed + 2 * u)), 14, ...bark);
  for (let b = 0; b < 4; b++) { const a = ((b + 0.5) / 4) * TAU + seed, L = k * (2.6 + 1.6 * R()), Q = []; for (let i = 0; i <= 4; i++) { const u = i / 4, t = a + 0.5 * (R() - 0.5) * u; Q.push([Math.cos(t) * (k * 0.7 + L * u), 0.4 + k * 0.4 * (1 - u) ** 2 - 0.62 * u, Math.sin(t) * (k * 0.7 + L * u)]); } limb(g, Q, (u) => k * 0.42 * (1 - 0.8 * u) + 0.02, 6, ...bark); }
  all.forEach(([c, q], b) => { const s = P[N - 1 - (b % 3)], e = [c[0] + (fork[0] - c[0]) * 0.12, c[1] - q * 0.1, c[2] + (fork[2] - c[2]) * 0.12], Q = []; for (let i = 0; i <= 5; i++) { const u = i / 5, o = 1 - (1 - u) ** 1.5, v = u ** 1.5 * 0.6 + u * 0.4; Q.push([s[0] + (e[0] - s[0]) * o + 0.3 * k * Math.sin(u * 6 + b), s[1] + (e[1] - s[1]) * v, s[2] + (e[2] - s[2]) * o + 0.3 * k * Math.cos(u * 5 + b * 2)]); } limb(g, Q, (u) => k * 0.5 * (1 - 0.75 * u), 6, ...bark); });
  for (const [c, q] of all) mass(g, c, q, all, Math.round(n * q * q), long, hue, low, high, l0, l1, wood);
}
const oak = (g, wood = 0) => broad(g, 12.5 + 2 * R(), 5 + R(), 10, 140, wood ? 0.36 : 0.29, wood ? 0.67 : 0.58, 150, 0.42, wood);
const lime = (g, wood = 0) => broad(g, 11 + 2 * R(), 3.9 + 0.8 * R(), 9, 134, 0.39, 0.68, 185, 0.37, wood);
const gold = (g) => broad(g, 10.5 + 2 * R(), 4 + 0.8 * R(), 9, 112, 0.5, 0.82, 180, 0.37);
// THE GREAT TREE of the house
const great = (g) => broad(g, 40, 17, 15, 136, 0.31, 0.64, 72, 0.72);
// A BIRCH: pale slender trunks from one foot, small heads hung up them
function birch(g, wood = 0) {
  const stems = 1 + Math.floor(2.4 * R());
  for (let s = 0; s < stems; s++) {
    const a = R() * TAU, tall = 9 + 3 * R(), off = stems > 1 ? 0.4 : 0, lean = (stems > 1 ? 1.7 : 0.7) * (0.6 + R()), P = []; for (let i = 0; i <= 7; i++) { const u = i / 7; P.push([Math.cos(a) * (off + lean * u * u) + 0.12 * Math.sin(u * 7 + s), -0.3 + (tall + 0.3) * u, Math.sin(a) * (off + lean * u * u) + 0.12 * Math.cos(u * 6)]); }
    limb(g, P, (u) => 0.17 * (1 - 0.86 * u) + 0.12 * Math.exp(-u * 14) + 0.015, 8, 0.9, 0.018, 85);
      const all = []; for (let k = 0; k < 7; k++) { const u = 0.42 + 0.58 * (k / 6), p = [Math.cos(a) * (off + lean * u * u), tall * u, Math.sin(a) * (off + lean * u * u)], t = k * 2.4 + R(), d = (1 - u) * 1.9 + 0.25; all.push([[p[0] + Math.cos(t) * d, p[1] + 0.2, p[2] + Math.sin(t) * d], 1.0 + 0.7 * (1 - u) + 0.2 * R()]); limb(g, [p, [p[0] + Math.cos(t) * d * 0.5, p[1] + 0.3, p[2] + Math.sin(t) * d * 0.5], [p[0] + Math.cos(t) * d, p[1] + 0.25, p[2] + Math.sin(t) * d]], (v) => 0.05 * (1 - 0.7 * v), 4, 0.8, 0.02, 85); }
    for (const [c, q] of all) mass(g, c, q, all, Math.round(230 * q * q), 0.25, 126, tall * 0.35, tall + 1, wood ? 0.42 : 0.38, wood ? 0.69 : 0.64, wood);
  }
}
// A PINE: a straight trunk, and tiers of boughs, each a fan of brushes that sag and lift at their ends, broad low and a spire above. brush: how broad its brushes are, so how few
function pine(g, brush = 1) {
  const tall = 12 + 4 * R(), bark = [0.45, 0.05, 48]; limb(g, [[0, -0.4, 0], [0, tall * 0.5, 0], [0, tall, 0]], (u, a) => 0.3 * (1 - 0.92 * u) + 0.2 * Math.exp(-u * 16) * (1 + 0.4 * Math.cos(5 * a)), 9, ...bark);
  const tiers = Math.round(13 / Math.sqrt(brush));
  for (let k = 0; k < tiers; k++) {
    const f = k / (tiers - 1), y = tall * (0.16 + 0.8 * f), reach = (0.35 + 2.9 * (1 - f) ** 0.85) * (0.9 + 0.2 * R()), fans = Math.round((8 + 8 * (1 - f)) / brush), turn = R() * TAU;
    for (let b = 0; b < fans; b++) {
      const t = turn + (b / fans) * TAU + 0.2 * (R() - 0.5), o = [Math.cos(t), 0, Math.sin(t)], side = [-o[2], 0, o[0]], far = reach * (0.85 + 0.25 * R()), parts = Math.max(3, Math.round(far / (0.42 * brush)));
      for (let i = 0; i < parts; i++) {
        const u = (i + 0.6) / parts, p = [o[0] * far * u, y + far * (-0.12 * u - 0.28 * u * u + 0.22 * u ** 4), o[2] * far * u], w = 0.5 * far * (1 - 0.62 * u) * (0.8 + 0.3 * R()) + 0.16, lite = (brush > 1.2 ? 0.05 : 0) + mix(0.3, 0.5, 0.25 + 0.4 * u + 0.25 * f + 0.2 * (R() - 0.5));
        for (const sg of [-1, 1]) { const way = unit([side[0] * sg + o[0] * 0.75, -0.3 + 0.2 * (R() - 0.5), side[2] * sg + o[2] * 0.75]); leaf(g, p, way, [0, 1, 0], w * 1.15, w * 0.26 * brush, lite, 0.075, 156 + 8 * (R() - 0.5), true); }
        if (i === parts - 1) leaf(g, p, unit([o[0], 0.12, o[2]]), [0, 1, 0], 0.6, 0.15, lite + 0.06, 0.09, 148);
      }
    }
  }
  for (let k = 0; k < 10; k++) { const t = k * 2.4, y = tall * (0.93 + 0.07 * (k / 10)); leaf(g, [0, y, 0], unit([Math.cos(t), 0.9, Math.sin(t)]), [0, 1, 0], 0.55, 0.12, 0.45, 0.08, 150); }
  g.surface(null);
}
// A WILLOW: a leaning trunk, a dome, and curtains that hang from it nearly to the water
function willow(g) {
  const tall = 9 + 1.5 * R(), a0 = R() * TAU, k = 0.42, P = []; for (let i = 0; i <= 7; i++) { const u = i / 7; P.push([Math.cos(a0) * 1.4 * u * u, -0.4 + tall * 0.5 * u, Math.sin(a0) * 1.4 * u * u]); }
  const bark = [0.46, 0.04, 66]; limb(g, P, (u, a) => k * (0.85 + 0.9 * Math.exp(-u * 8) * (0.6 + 0.5 * Math.max(-0.4, Math.cos(5 * a)))), 12, ...bark); const top = P[7], arms = 11, hair = [];
  for (let b = 0; b < arms; b++) { const t = (b / arms) * TAU + 0.3 * (R() - 0.5), d = 2.2 + 2.3 * R(), e = [top[0] + Math.cos(t) * d, tall * (0.72 + 0.26 * R()) - d * 0.12, top[2] + Math.sin(t) * d], Q = []; for (let i = 0; i <= 5; i++) { const u = i / 5; Q.push([mix(top[0], e[0], u), mix(top[1], e[1], 1 - (1 - u) ** 2), mix(top[2], e[2], u)]); } limb(g, Q, (u) => k * 0.42 * (1 - 0.8 * u), 6, ...bark); for (let i = 2; i <= 5; i++) hair.push([Q[i], t, i / 5]); }
  
  for (const [p, t, u] of hair) for (let s = 0; s < 9; s++) {
    const a = t + (R() - 0.5) * 2.4, d = 0.3 + 1.0 * R(), x = p[0] + Math.cos(a) * d, z = p[2] + Math.sin(a) * d, y0 = p[1] + 0.35 - 0.3 * d, long = Math.min(y0 - 0.7, (2.4 + 3.2 * R()) * (0.5 + 0.5 * u)), n = Math.max(3, Math.round(long / 0.34));
    for (let i = 0; i < n; i++) { const v = i / n, w = [Math.cos(a) * 0.35 * (1 - v) * (1 - v) + 0.3 * (R() - 0.5), -0.9, Math.sin(a) * 0.35 * (1 - v) * (1 - v) + 0.3 * (R() - 0.5)]; leaf(g, [x + Math.cos(a) * 0.5 * v * (1 - 0.5 * v), y0 - long * v, z + Math.sin(a) * 0.5 * v * (1 - 0.5 * v)], unit(w), unit([Math.cos(a) + 0.4 * (R() - 0.5), 0.4, Math.sin(a) + 0.4 * (R() - 0.5)]), 0.5, 0.1, mix(0.7, 0.5, v) + 0.06 * (R() - 0.5), 0.14, 122); }
  }
  g.surface(null);
}
// A BUSH, and one in bloom
function bush(g, bloom) {
  const all = [[[0, 0.42, 0], 0.72]], N = 4, s0 = R() * TAU; for (let k = 0; k < N; k++) { const a = (k / N) * TAU + s0, q = 0.42 + 0.16 * R(); all.push([[Math.cos(a) * 0.62, q * 0.45, Math.sin(a) * 0.62], q]); }
  for (const [c, q] of all) mass(g, c, q, all, Math.round(620 * q * q), 0.2, bloom ? 134 : 130, -0.2, 1.1, 0.36, 0.66);
  if (bloom) for (const [c, q] of all) for (let k = 0; k < 9; k++) { const a = R() * TAU, u = 0.1 + 0.85 * R(), s = Math.sqrt(1 - u * u), o = [s * Math.cos(a), u, s * Math.sin(a)], p = [c[0] + o[0] * q * 1.02, c[1] + o[1] * q * 0.86, c[2] + o[2] * q * 1.02], [x, y] = across(o), hue = 350 + 14 * R(), l = 0.68 + 0.16 * R(); for (let f = 0; f < 6; f++) { const t = (f / 6) * TAU, w = unit([x[0] * Math.cos(t) + y[0] * Math.sin(t) + o[0] * 0.5, x[1] * Math.cos(t) + y[1] * Math.sin(t) + o[1] * 0.5, x[2] * Math.cos(t) + y[2] * Math.sin(t) + o[2] * 0.5]); leaf(g, p, w, o, 0.15, 0.06, l + 0.04 * (f % 2), 0.15, hue); } }
}
function fern(g) {
  const fronds = 10 + Math.floor(R() * 4);
  for (let k = 0; k < fronds; k++) { const t = (k / fronds) * TAU + 0.4 * R(), o = [Math.cos(t), 0, Math.sin(t)], long = 0.8 + 0.5 * R(), side = [-o[2], 0, o[0]], l = 0.46 + 0.16 * R(); let p = [0, 0, 0]; for (let s = 1; s <= 8; s++) { const u = s / 8, q = [o[0] * long * u, long * (0.95 * u - 0.85 * u * u), o[2] * long * u], w = 0.17 * long * Math.sin(Math.PI * Math.min(1, u * 1.12)) + 0.02; for (const sg of [-1, 1]) { g.color(l + 0.06 * u, 0.13, 136); g.tri(p, q, [q[0] + side[0] * w * sg - o[0] * 0.03, q[1] - 0.03, q[2] + side[2] * w * sg - o[2] * 0.03]); } p = q; } }
}
// (a blade: three faces that bend over, wide at the foot, light at the tip)
function blade(g, x, z, turn, tall, wide, lean, l0, l1, c, h) {
  const dx = Math.cos(turn), dz = Math.sin(turn), sx = -dz * wide, sz = dx * wide, p = (u, w) => [x + dx * lean * u * u + sx * w, tall * u * (1 - 0.12 * u), z + dz * lean * u * u + sz * w];
  const W = [1, 0.84, 0.55, 0], U = [0, 0.36, 0.7, 1]; for (let k = 0; k < 3; k++) { const m = (k + 0.5) / 3; g.color(mix(l0, l1, 0.3 + 0.6 * m), c * (0.92 + 0.08 * m), h + 6 * (1 - m)); if (k < 2) { g.tri(p(U[k], -W[k]), p(U[k], W[k]), p(U[k + 1], -W[k + 1])); g.tri(p(U[k], W[k]), p(U[k + 1], W[k + 1]), p(U[k + 1], -W[k + 1])); } else g.tri(p(U[k], -W[k]), p(U[k], W[k]), p(1, 0)); }
}
const tuft = (g) => { for (let k = 0; k < 22; k++) { const r = R(), a = R() * TAU, d = 0.34 * Math.sqrt(R()); blade(g, Math.cos(a) * d, Math.sin(a) * d, a + 1.6 * (R() - 0.5), 0.18 + 0.2 * R(), 0.016 + 0.01 * R(), 0.08 + 0.2 * R(), mix(0.36, 0.4, r), mix(0.43, 0.5, r), 0.095, mix(138, 130, r)); } };
const meadow = (g) => { for (let k = 0; k < 20; k++) { const r = R(), a = R() * TAU, d = 0.32 * Math.sqrt(R()); blade(g, Math.cos(a) * d, Math.sin(a) * d, a + 1.8 * (R() - 0.5), 0.34 + 0.38 * R(), 0.018 + 0.011 * R(), 0.16 + 0.28 * R(), mix(0.37, 0.41, r), mix(0.46, 0.54, r), 0.09, mix(134, 124, r)); } };
const dune = (g) => { for (let k = 0; k < 16; k++) { const r = R(), a = R() * TAU, d = 0.22 * Math.sqrt(R()); blade(g, Math.cos(a) * d, Math.sin(a) * d, a + 1.2 * (R() - 0.5), 0.45 + 0.5 * R(), 0.014, 0.3 + 0.4 * R(), mix(0.6, 0.66, r), mix(0.74, 0.82, r), 0.085, mix(112, 104, r)); } };
const reed = (g) => { for (let k = 0; k < 14; k++) { const r = R(), x = (R() - 0.5) * 1.1, z = (R() - 0.5) * 1.1; blade(g, x, z, R() * TAU, 1.2 + 1.1 * R(), 0.026, 0.3 + 0.5 * R(), mix(0.44, 0.5, r), mix(0.6, 0.68, r), 0.12, mix(128, 114, r)); if (k % 4 === 0) { const y = 1.3 + 0.5 * R(); g.color(0.42, 0.06, 80); blade(g, x, z, R() * TAU, y + 0.1, 0.012, 0.02, 0.45, 0.5, 0.08, 110); g.color(0.36, 0.07, 52); for (let f = 0; f < 5; f++) { const t = (f / 5) * TAU, n = ((f + 1) / 5) * TAU, rr = 0.045; g.tri([x + Math.cos(t) * rr, y, z + Math.sin(t) * rr], [x + Math.cos(n) * rr, y, z + Math.sin(n) * rr], [x, y + 0.34, z]); g.tri([x + Math.cos(n) * rr, y, z + Math.sin(n) * rr], [x + Math.cos(t) * rr, y, z + Math.sin(t) * rr], [x, y - 0.12, z]); } } } };
// FLOWERS, by the clump: daisies, poppies, bells, buttercups
function bloomed(g, heads, tall, petals, long, wide, l, c, h, eye, cup) {
  for (let k = 0; k < 8; k++) { const a = R() * TAU, d = 0.3 * Math.sqrt(R()); blade(g, Math.cos(a) * d, Math.sin(a) * d, a, 0.14 + 0.16 * R(), 0.016, 0.1, 0.48, 0.64, 0.14, 130); }
  for (let k = 0; k < heads; k++) {
    const a = k * 2.4 + R(), d = 0.3 * Math.sqrt((k + 0.5) / heads), x = Math.cos(a) * d, z = Math.sin(a) * d, y = tall * (0.75 + 0.5 * R()), tx = x + 0.1 * (R() - 0.5), tz = z + 0.1 * (R() - 0.5); g.color(0.5, 0.12, 132); g.tri([x - 0.008, 0, z], [x + 0.008, 0, z], [tx, y, tz]); g.tri([x, 0, z - 0.008], [x, 0, z + 0.008], [tx, y, tz]);
    const l1 = l + 0.06 * (R() - 0.5), h1 = h + 10 * (R() - 0.5), tilt = [0.5 * (R() - 0.5), 1, 0.5 * (R() - 0.5)], n = unit(tilt), [u, v] = across(n);
    for (let f = 0; f < petals; f++) { const t = (f / petals) * TAU, w = unit(add([u[0] * Math.cos(t) + v[0] * Math.sin(t), u[1] * Math.cos(t) + v[1] * Math.sin(t), u[2] * Math.cos(t) + v[2] * Math.sin(t)], n, cup)), s = unit(cross(w, n)), m = add([tx, y, tz], w, long * 0.6), e = add([tx, y, tz], w, long); g.color(l1 - 0.05 * (f % 2), c, h1); g.tri([tx, y, tz], add(m, s, wide), e); g.tri([tx, y, tz], e, add(m, s, -wide)); }
    if (eye) { g.color(0.82, 0.16, 85); for (let f = 0; f < 5; f++) { const t = (f / 5) * TAU, o = ((f + 1) / 5) * TAU, rr = long * 0.28, q = (b) => add(add(add([tx, y, tz], u, Math.cos(b) * rr), v, Math.sin(b) * rr), n, 0.006); g.tri(q(t), q(o), add([tx, y, tz], n, 0.025)); } }
  }
}
const daisy = (g) => bloomed(g, 8, 0.3, 11, 0.075, 0.014, 0.95, 0.01, 90, true, 0.15), poppy = (g) => bloomed(g, 5, 0.42, 5, 0.1, 0.06, 0.62, 0.21, 28, true, 0.55), bells = (g) => bloomed(g, 10, 0.34, 5, 0.06, 0.03, 0.6, 0.17, 292, false, -0.4), butter = (g) => bloomed(g, 9, 0.26, 5, 0.05, 0.028, 0.86, 0.17, 95, true, 0.4);
// (a spire of blossom: lupin)
function lupin(g) { for (let f = 0; f < 4; f++) { const x = (R() - 0.5) * 0.5, z = (R() - 0.5) * 0.5, t = 0.7 + 0.4 * R(), h = [352, 318, 300, 8][f]; g.color(0.48, 0.12, 134); g.tri([x - 0.02, 0, z], [x + 0.02, 0, z], [x, t, z]); for (let k = 0; k < 7; k++) { const a = k * 2.4; leaf(g, [x, 0.05 + 0.05 * k, z], unit([Math.cos(a), 0.5, Math.sin(a)]), [0, 1, 0], 0.24, 0.05, 0.52, 0.14, 136); } for (let i = 0; i < 30; i++) { const u = i / 30, a = i * 2.4, rr = 0.09 * (1 - 0.7 * u), y = t * (0.38 + 0.62 * u), o = [Math.cos(a), 0, Math.sin(a)]; g.color(mix(0.6, 0.82, u), 0.16, h); g.tri([x + o[0] * rr * 0.3, y - 0.03, z + o[2] * rr * 0.3], [x + o[0] * rr * 1.5 - o[2] * 0.04, y + 0.02, z + o[2] * rr * 1.5 + o[0] * 0.04], [x + o[0] * rr * 1.5 + o[2] * 0.04, y + 0.02, z + o[2] * rr * 1.5 - o[0] * 0.04]); } } }
// LILIES on still water: pads, and a flower on some
function lily(g) { const pads = 5; for (let k = 0; k < pads; k++) { const a = k * 2.4 + R(), d = 0.75 * Math.sqrt((k + 0.2) / pads), x = Math.cos(a) * d, z = Math.sin(a) * d, r = 0.2 + 0.14 * R(), n = 9, open = R() * TAU, y = 0.015 + 0.008 * k; g.color(0.56 + 0.08 * R(), 0.12, 138); for (let i = 0; i < n; i++) { const t = open + 0.22 + (i / n) * (TAU - 0.44), o = open + 0.22 + ((i + 1) / n) * (TAU - 0.44); g.tri([x, y, z], [x + Math.cos(o) * r, y + 0.015, z + Math.sin(o) * r], [x + Math.cos(t) * r, y + 0.015, z + Math.sin(t) * r]); } if (k === 1) for (let p = 0; p < 16; p++) { const t = p * 2.4, up = 0.4 + 0.1 * p; leaf(g, [x, y + 0.02, z], unit([Math.cos(t), up * 0.6, Math.sin(t)]), [0, 1, 0], 0.16 - 0.004 * p, 0.04, 0.86 + 0.06 * (p / 16), 0.07, 355); } } }
// A BOULDER: a ball cut flat on many sides, as a cleft stone is; small ones lie by it
function boulder(g, x, z, r, sy) {
  const C = [], P = [], n = 11, o = R() * 6; for (let k = 0; k < n; k++) { const u = 1 - (2 * (k + 0.5)) / n, a = k * 2.39996 + o, s = Math.sqrt(1 - u * u), v = unit([s * Math.cos(a) + 0.5 * (R() - 0.5), u + 0.4 * (R() - 0.5), s * Math.sin(a) + 0.5 * (R() - 0.5)]); C.push([...v, 0.6 + 0.26 * R()]); }
  const N = 90, st = [0.85 + 0.4 * R(), sy, 0.85 + 0.4 * R()], turn = R() * TAU, cs = Math.cos(turn), sn = Math.sin(turn); for (let k = 0; k < N; k++) { const u = 1 - (2 * (k + 0.5)) / N, a = k * 2.39996, s = Math.sqrt(1 - u * u), p = [s * Math.cos(a), u, s * Math.sin(a)]; for (let t = 0; t < 3; t++) for (const c of C) { const d = p[0] * c[0] + p[1] * c[1] + p[2] * c[2] - c[3]; if (d > 0) { p[0] -= c[0] * d; p[1] -= c[1] * d; p[2] -= c[2] * d; } } const px = p[0] * st[0] * r, pz = p[2] * st[2] * r; P.push([x + px * cs - pz * sn, p[1] * st[1] * r + 0.3 * r * sy, z + px * sn + pz * cs]); }
  g.surface("boulder", 2); g.color(0.8 + 0.05 * R(), 0.025, 78); g.smooth(0.35); g.hull(P); g.surface(null);
}
const rocks = (g) => { boulder(g, 0, 0, 1, 0.75); const n = 1 + Math.floor(2.5 * R()), a0 = R() * TAU; for (let k = 0; k < n; k++) { const a = a0 + k * 2.1, r = 0.26 + 0.26 * R(); boulder(g, Math.cos(a) * (1 + r), Math.sin(a) * (1 + r), r, 0.7); } };
const pebbles = (g) => { for (let k = 0; k < 6; k++) { const a = k * 2.4 + R(), d = 0.7 * Math.sqrt((k + 0.4) / 6); boulder(g, Math.cos(a) * d, Math.sin(a) * d, 0.07 + 0.11 * R() * R(), 0.55); } };
// A FALLEN LOG, mossed, with ferns at it; toadstools
function log(g) { const L = 2.2 + R(), k = 0.34; limb(g, [[-L, k * 0.5, 0], [-L * 0.3, k * 0.7, 0.08], [L * 0.4, k * 0.72, -0.05], [L, k * 0.55, 0]], (u, a) => k * (1 - 0.15 * u) * (1 + 0.08 * Math.cos(5 * a)), 12, 0.5, 0.045, 60); g.surface(null); g.color(0.72, 0.06, 75); for (const s of [-1, 1]) for (let f = 0; f < 10; f++) { const t = (f / 10) * TAU, o = ((f + 1) / 10) * TAU; g.tri([s * L, k * 0.55, 0], [s * L, k * 0.55 + Math.sin(o) * k * s, Math.cos(o) * k], [s * L, k * 0.55 + Math.sin(t) * k * s, Math.cos(t) * k]); } for (let i = 0; i < 70; i++) { const x = (R() - 0.5) * 1.9 * L, a = (R() - 0.5) * 1.5; leaf(g, [x, k * 0.65 + Math.cos(a) * k, Math.sin(a) * k], unit([R() - 0.5, 0.1, R() - 0.5]), [0, 1, 0], 0.13, 0.05, 0.5 + 0.14 * R(), 0.13, 128); } g.surface(null); }
function toadstools(g) { for (let k = 0; k < 5; k++) { const a = k * 2.4, d = 0.3 * Math.sqrt(k / 5), x = Math.cos(a) * d, z = Math.sin(a) * d, t = 0.07 + 0.12 * R(), r = t * 0.6; g.surface(null); g.smooth(0.8); g.color(0.9, 0.02, 80); g.cylinder([x, -0.02, z], [x, t, z], r * 0.28, r * 0.2, 7); g.save(); g.translate(x, 0, z); g.color(0.55, 0.18, 30); g.lathe([[r * 0.2, t - 0.01], [r, t], [r * 0.6, t + r * 0.45], [0.001, t + r * 0.62]], 10); g.restore(); } }
// (a mesh's file, as lib/geometry takes one: what a thing's file built with lib/mesh exports, its metres its own; its foot so far in the ground)
const grown = (shape, sunk = 0.2) => [{ attributes, surfaces, mesh: (m) => build(m, (g) => { g.flat(); g.roughness(1); g.translate(0, -0.5 - sunk, 0); shape(g); }, surfaces) }, 1];
// (LOW PLANTS ARE MADE SO MANY TIMES AS LARGE, and stand at as much less: lib/geometry thins a mesh under 1.5 m as ground cover, whose blades leave their place to the ground, and a flower from over the lawn has no head)
export const LARGE = 5;
const low = (shape, sunk) => grown((g) => { g.scale(LARGE, LARGE, LARGE); shape(g); }, LARGE * sunk);
export const meshes = {
  woodOak: grown((g) => oak(g, 1)), woodLime: grown((g) => lime(g, 1)), woodBirch: grown((g) => birch(g, 1)), woodPine: grown((g) => pine(g, 1.8)), farOak: grown((g) => oak(g, 2)), farLime: grown((g) => lime(g, 2)), farPine: grown((g) => pine(g, 2.6)),
  oak: grown((g) => oak(g)), lime: grown((g) => lime(g)), gold: grown(gold), birch: grown((g) => birch(g)), pine: grown((g) => pine(g, 1.2)), willow: grown(willow), bush: grown((g) => bush(g, false), 0.06), bloom: grown((g) => bush(g, true), 0.08), fern: low(fern, 0.03), rocks: grown(rocks, 0.18), log: grown(log, 0),
  tuft: low(tuft, 0.03), meadow: low(meadow, 0.03), dune: low(dune, 0.03), reed: grown(reed, 0.05), daisy: low(daisy, 0.01), poppy: low(poppy, 0.01), bells: low(bells, 0.01), butter: low(butter, 0.01), lupin: low(lupin, 0.02), lily: low(lily, -1), pebbles: grown(pebbles, 0.1), toadstools: grown(toadstools, 0), great: grown(great),
};
