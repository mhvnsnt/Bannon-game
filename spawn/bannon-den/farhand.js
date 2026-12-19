// farhand.js: THE HAND OF THE SQUARE, far over the water: where everyone is. The square's own (its flesh.js, finger.js, bracelet.js, deck.js), as much of it as is seen from this far off.
// In its own metres about its arm's middle, x east, y north, z up: a left hand out of the lake, palm up, that holds a dish by its rim; 152 wide, from 16 under the water to 292 over it.
import { build, material } from "lib/mesh";
import { oklab } from "lib/light/oklab";
export { attributes } from "lib/mesh";
export const schema = "bool";
export const lods = [240, 110];
// (it is a hundred and forty metres tall: a palm and a dish are no roof over an arm that stands in the open, so it shades nothing. What folds in it is dark by its own paint)
export const shader = material() + `fn castShadow(c: VertexOutput) -> bool { return false; }
`;
const RAD = Math.PI / 180, TAU = 2 * Math.PI, D = 208;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), step = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, rnd = (n) => { const s = Math.sin(n * 12.9898 + 4.1) * 43758.5453; return s - Math.floor(s); };
const sm = (a, b, k) => { const h = k - Math.abs(a - b); return h <= 0 ? Math.min(a, b) : Math.min(a, b) - (h * h) / (4 * k); }, sx = (a, b, k) => -sm(-a, -b, k);
const value = (x, y, z) => { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), e = (t) => t * t * (3 - 2 * t), u = e(x - i), v = e(y - j), w = e(z - k), q = (a, b, c) => rnd((i + a) * 1.7 + (j + b) * 57.3 + (k + c) * 113.9), m = (a, b, t) => a + (b - a) * t; return m(m(m(q(0, 0, 0), q(1, 0, 0), u), m(q(0, 1, 0), q(1, 1, 0), u), v), m(m(q(0, 0, 1), q(1, 0, 1), u), m(q(0, 1, 1), q(1, 1, 1), u), v), w); };
// each finger: the way it points (degrees from east to north), its joints (out, up), how thick it is at each, its nail's paint
const FINGERS = [
  { az: 152, at: [[14, 141], [37, 174], [57.5, 196], [63.5, 222], [58.5, 243]], thick: [10, 11.2, 9.9, 8.9, 7.3], nail: [0.56, 0.17, 255] },
  { az: 189, at: [[14, 141], [38, 176], [59, 199], [65.5, 227], [60.5, 250]], thick: [10, 11.5, 10.2, 9.2, 7.6], nail: [0.72, 0.13, 195] },
  { az: 226, at: [[14, 141], [37, 174], [57.5, 196], [63.5, 221], [58.5, 241]], thick: [10, 11.2, 9.9, 8.9, 7.3], nail: [0.82, 0.18, 86] },
  { az: 115, at: [[14, 141], [34, 169], [54.5, 189.5], [60.5, 209], [56.5, 224]], thick: [9.5, 10, 8.7, 7.7, 6.3], nail: [0.55, 0.2, 305] },
  { az: 318, at: [[18, 146], [44, 170], [62, 194], [61, 221]], thick: [16, 13, 11.2, 8.7], nail: [0.64, 0.25, 355] },
].map((f) => ({ ...f, c: Math.cos(f.az * RAD), s: Math.sin(f.az * RAD), bones: f.at.slice(1).map(([u, z], k) => { const [a, b] = f.at[k], long = Math.hypot(u - a, z - b); return { a, b, du: (u - a) / long, dz: (z - b) / long, long, ra: f.thick[k], rb: f.thick[k + 1], waist: k === 0 ? 0 : f.thick[k + 1] * 0.1 }; }) }));
const ARM = [[-16, 28, 26], [0, 25.5, 24], [12, 23.6, 22.4], [40, 21.8, 20.4], [78, 19.4, 17.8], [104, 17, 15.2], [120, 16.2, 14.1], [134, 17.6, 15.6], [150, 19, 17]], BROAD = 80 * RAD;
const wide = (z) => { let k = 0; while (k < ARM.length - 2 && z > ARM[k + 1][0]) k++; const t = clamp((z - ARM[k][0]) / (ARM[k + 1][0] - ARM[k][0]), 0, 1); return [ARM[k][1] + (ARM[k + 1][1] - ARM[k][1]) * t, ARM[k][2] + (ARM[k + 1][2] - ARM[k][2]) * t]; };
const bone = (u, z, w, o) => { const t = clamp(((u - o.a) * o.du + (z - o.b) * o.dz) / o.long, 0, 1); return Math.hypot(u - o.a - o.du * o.long * t, z - o.b - o.dz * o.long * t, w) - (o.ra + (o.rb - o.ra) * t - (o.waist ? o.waist * Math.sin(Math.PI * t) : 0)); };
const ball = (x, y, z, az, r, h, R) => Math.hypot(x - r * Math.cos(az * RAD), y - r * Math.sin(az * RAD), z - h) - R;
// how far a place is from its skin, under nought inside
function flesh(x, y, z) {
  const [a, b] = wide(z), p = x * Math.cos(BROAD) + y * Math.sin(BROAD), q = y * Math.cos(BROAD) - x * Math.sin(BROAD); let d = sx((Math.hypot(p / a, q / b) - 1) * b, z - 152, 10); if (z < 96) return d;
  for (const f of FINGERS) { const u = x * f.c + y * f.s, w = y * f.c - x * f.s; if (u > -28 && Math.abs(w) < 40) d = sm(d, bone(u, z, w, f.bones[0]), 8.5); }
  for (const [az, r, h, R, k] of [[310, 30, 161, 15, 9], [350, 24, 160, 16, 10], [35, 24, 159, 16, 10], [78, 25, 160, 15, 9], [270, 26, 162, 14, 9]]) d = sm(d, ball(x, y, z, az, r, h, R), k);
  { const k0 = Math.hypot(x / 38, y / 38, (z - 171) / 31), k1 = Math.hypot(x / 1444, y / 1444, (z - 171) / 961); d = sm(d, k1 > 1e-9 ? (k0 * (k0 - 1)) / k1 : -31, 11); }
  d = sx(d, 60 - Math.hypot(x, y, z - 237), 4); for (const [az, r] of [[272, 51], [32, 54]]) d = sx(d, -ball(x, y, z, az, r, 190, 23), 9);
  for (const f of FINGERS) { const u = x * f.c + y * f.s, w = y * f.c - x * f.s; if (u < 8 || Math.abs(w) > 26) continue; let q = 1e9; for (let k = 1; k < f.bones.length; k++) q = q > 1e8 ? bone(u, z, w, f.bones[k]) : sm(q, bone(u, z, w, f.bones[k]), 1.4); d = sm(d, q, 4); }
  return d;
}
const dish = (x, y, z) => { const r = Math.hypot(x, y); return Math.hypot(Math.max(r - 43, 0), Math.max(Math.abs(z - 203 + 9 * (1 - Math.min(r, 43) / 43)) - 2, 0)) - 3; };
const RGB = [0, 0, 0], paint = (l, c, h) => oklab(l, c * Math.cos(h * RAD), c * Math.sin(h * RAD), RGB).slice(), srgb = (v) => (v <= 0 ? 0 : v >= 1 ? 1 : v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055), mix = (a, b, t) => a.map((v, k) => v + (b[k] - v) * t);
const STONE = [paint(0.53, 0.04, 62), paint(0.73, 0.05, 76)], IVY = [paint(0.34, 0.1, 138), paint(0.54, 0.15, 128)], NAILS = FINGERS.map((f) => paint(...f.nail)), LAMP = [1.25, 0.8, 0.42];
// A CORNER OF ITS SKIN: which way it faces; stone, dark in its folds, pale where it stands out, green where it lies flat or is wet; a nail's paint; the light of the dish's windows on what is near them
function corner(p) {
  const [x, y, z] = p, e = 1.1, A = flesh(x + e, y - e, z - e), B = flesh(x - e, y - e, z + e), C = flesh(x - e, y + e, z - e), E = flesh(x + e, y + e, z + e), g = [A - B - C + E, -A - B + C + E, -A + B - C + E], l = Math.hypot(...g) || 1, n = g.map((v) => v / l);
  let shut = 0, k = 1; for (const h of [3.5, 8, 16]) { const X = x + n[0] * h, Y = y + n[1] * h, Z = z + n[2] * h; shut += (k * Math.max(0, h - Math.min(flesh(X, Y, Z), dish(X, Y, Z)))) / h; k *= 0.72; }
  const broad = value(x * 0.05, y * 0.05, z * 0.034), bed = value(x * 0.02 + 9, y * 0.02, z * 0.16), damp = value(x * 0.09, y * 0.09, z * 0.05 + 40), run = value(Math.atan2(y, x) * 2.6, 3.5, z * 0.022 + 7);
  let c = mix(STONE[0], STONE[1], step(0.2, 0.8, broad * 0.6 + bed * 0.4));
  const green = clamp(step(0.55, 0.95, n[2] + (damp - 0.5) * 0.9) * step(12, 30, z) * 0.6 + step(0.6, 0.76, run + 0.3 * (damp - 0.5)) * step(190, 130, z) * 0.75 + step(16, 2, z + (damp - 0.5) * 14) * 0.8, 0, 0.92); c = mix(c, mix(IVY[0], IVY[1], damp), green);
  FINGERS.forEach((f, i) => { const o = f.bones[f.bones.length - 1], R = o.rb, u = x * f.c + y * f.s, w = y * f.c - x * f.s, al = (u - o.a) * o.du + (z - o.b) * o.dz, out = (u - o.a) * o.dz - (z - o.b) * o.du; if (out > 0 && Math.abs(Math.atan2(w, out)) < 0.95 && al > o.long - R * 0.85 && al < o.long + R * 0.8 && Math.hypot(w, out) < R * 1.4) c = NAILS[i]; });
  c = c.map((v) => v * clamp(1 - shut * 0.42, 0.3, 1));
  const r = Math.hypot(x, y) || 1, rx = x - (x / r) * 47, ry = y - (y / r) * 47, rz = z - 203, far = Math.hypot(rx, ry, rz) || 1, lit = Math.max(0, -(rx * n[0] + ry * n[1] + rz * n[2]) / far * 0.8 + 0.2) * 130 / (130 + far * far);
  // (a face is said in its box, which is twice as high as it is wide)
  const q = Math.hypot(n[0], (n[2] * 308) / 152, n[1]);
  return [x / 152, (z - 138) / 308, -y / 152, n[0] / q, (n[2] * 308) / 152 / q, -n[1] / q, 0, ...c.map(srgb), 1, 0.9, 0, 0, 0, ...c.map((v, i) => srgb(v * LAMP[i] * lit)), lit > 0.004 ? 96 / 255 : 0, 0, 0];
}
// ITS SKIN, by cells: each cell it crosses has one corner of it, drawn onto it
function skinned(lo, hi, cell, tri) {
  const [nx, ny, nz] = [0, 1, 2].map((k) => Math.round((hi[k] - lo[k]) / cell) + 1), V = new Float32Array(nx * ny * nz), id = (i, j, k) => i + nx * (j + ny * k), at = new Int32Array(nx * ny * nz).fill(-1), P = [], S = 4;
  for (let bk = 0; bk < nz; bk += S) for (let bj = 0; bj < ny; bj += S) for (let bi = 0; bi < nx; bi += S) { const d = flesh(lo[0] + (bi + 1.5) * cell, lo[1] + (bj + 1.5) * cell, lo[2] + (bk + 1.5) * cell), near = Math.abs(d) < cell * 3.8 + 2.5; for (let k = bk; k < Math.min(bk + S, nz); k++) for (let j = bj; j < Math.min(bj + S, ny); j++) for (let i = bi; i < Math.min(bi + S, nx); i++) V[id(i, j, k)] = near ? flesh(lo[0] + i * cell, lo[1] + j * cell, lo[2] + k * cell) : d; }
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let m = 0, X = 0, Y = 0, Z = 0; const edge = (a, b, c, d, e, g) => { const p = V[id(i + a, j + b, k + c)], q = V[id(i + d, j + e, k + g)]; if (p < 0 === q < 0) return; const t = p / (p - q); m++; X += a + (d - a) * t; Y += b + (e - b) * t; Z += c + (g - c) * t; };
    for (const b of [0, 1]) for (const c of [0, 1]) { edge(0, b, c, 1, b, c); edge(b, 0, c, b, 1, c); edge(b, c, 0, b, c, 1); } if (m === 0) continue;
    const p = [lo[0] + (i + X / m) * cell, lo[1] + (j + Y / m) * cell, lo[2] + (k + Z / m) * cell], d = flesh(...p), gx = (flesh(p[0] + 0.25, p[1], p[2]) - d) * 4, gy = (flesh(p[0], p[1] + 0.25, p[2]) - d) * 4, gz = (flesh(p[0], p[1], p[2] + 0.25) - d) * 4, g2 = gx * gx + gy * gy + gz * gz; if (g2 > 0.04) { const s = clamp(d / g2, -cell, cell); p[0] -= gx * s; p[1] -= gy * s; p[2] -= gz * s; }
    at[id(i, j, k)] = P.length; P.push(corner(p));
  }
  const quad = (a, b, c, d, turn) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (turn) { tri(P[a], P[c], P[b]); tri(P[a], P[d], P[c]); } else { tri(P[a], P[b], P[c]); tri(P[a], P[c], P[d]); } };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const p = V[id(i, j, k)] < 0;
    if (p !== V[id(i + 1, j, k)] < 0) quad(at[id(i, j - 1, k - 1)], at[id(i, j, k - 1)], at[id(i, j, k)], at[id(i, j - 1, k)], !p);
    if (p !== V[id(i, j + 1, k)] < 0) quad(at[id(i - 1, j, k - 1)], at[id(i - 1, j, k)], at[id(i, j, k)], at[id(i, j, k - 1)], !p);
    if (p !== V[id(i, j, k + 1)] < 0) quad(at[id(i - 1, j - 1, k)], at[id(i, j - 1, k)], at[id(i, j, k)], at[id(i - 1, j, k)], !p);
  }
}
export function mesh(m, lod) {
  const tri = (a, b, c) => { m.vertex(...a); m.vertex(...b); m.vertex(...c); }, n = [20, 14, 10][lod - 1], cell = [4.6, 6.2, 8.6][lod - 1], S = [36, 24, 14][lod - 1], sides = [16, 12, 8][lod - 1], fine = lod === 1, thick = [1, 2, 2.6][lod - 1];
  // the arm, ring over ring, to where the palm begins; the palm and the fingers
  let was = null; for (const z of [-16, 4, 16, 30, 46, 62, 78, 92, 103, 112.5].filter((_, k) => fine || k % 2 === 0 || k === 9)) { const R = []; for (let k = 0; k < n; k++) { const a = (k / n) * TAU, c = Math.cos(a), s = Math.sin(a); let t = 18; for (let i = 0; i < 9; i++) t -= flesh(c * t, s * t, z) * 0.92; R.push(corner([c * t, s * t, z])); } if (was) for (let k = 0; k < n; k++) { const b = (k + 1) % n; tri(was[k], was[b], R[b]); tri(was[k], R[b], R[k]); } was = R; }
  skinned([-81, -81, 112.5 - cell * 1.2], [81, 81, 262], cell, tri);
  build(m, (g) => {
    g.scale(1 / 152, 1 / 308, 1 / 152); g.translate(0, -138, 0); g.smooth(0.7); g.roughness(0.8);
    const at = (a, r, z) => [r * Math.cos(a), z, -r * Math.sin(a)], lamp = (l, c, h, by) => { g.color(l, c, h); g.emissive(l, c, h, by); }, pink = () => lamp(0.64, 0.27, 355, 3), ring = (z, r, t, k = sides) => g.torus([0, z, 0], [0, 1, 0], r, t, k, 3);
    // the bracelet: its threads in the nails' paints
    const [ba, bb] = wide(105); g.save(); g.rotate(0, BROAD, 0); g.scale(ba, 1, bb); for (let k = 0; k < 5; k += lod > 2 ? 2 : 1) { g.color(FINGERS[(k + 4) % 5].nail); g.lathe([[1.08, 101 + k * 1.6], [1.08, 101 + (k + (lod > 2 ? 2 : 1)) * 1.6]], n); } g.restore();
    // the dish: slates between ribs, a band of lit windows under its rim, the rim and its lamps, its floor
    const HULL = (fine ? [[0, 178], [17, 180.6], [26, 184.8], [34, 190.2], [44.6, 199.4]] : [[0, 178], [22, 182.5], [44.6, 199.4]]);
    for (let k = 0; k < S; k++) { const a = (k / S) * TAU, b = ((k + 1) / S) * TAU; g.color(k % 2 ? 0.42 : 0.34, 0.03, 60 + 190 * (k % 2)); for (let i = 0; i + 1 < HULL.length; i++) g.quad(at(a, ...HULL[i]), at(b, ...HULL[i]), at(b, ...HULL[i + 1]), at(a, ...HULL[i + 1])); lamp(0.88, 0.1, 74, k % 3 === 0 ? 0.8 : 1.6 + 1.6 * rnd(k)); g.quad(at(a, 44.7, 199.4), at(b, 44.7, 199.4), at(b, 47.5, 205), at(a, 47.5, 205)); g.emissive(null); }
    g.color(0.46, 0.075, 178); g.lathe([[47.5, 205], [48.8, 205.2], [48.8, 208]], S); g.color(0.56, 0.06, 60); g.lathe([[46.4, 208], [46.4, 209.2], [45.6, 208.1], [0, 208.1]], S); lamp(0.93, 0.1, 78, 4); ring(204.6, 48.7, 0.5, S); g.emissive(null);
    // what grows on it; the lantern house over its fire: posts, a low roof, a room of light, a high roof, the needle and its rings
    for (let k = 0; k < [16, 10, 6][lod - 1]; k++) { const a = k * 2.39996 + 0.3, r = 28 + 11 * rnd(k * 3); if (k % 4 === 1) g.color(0.74, 0.15, [355, 70, 320, 40][k >> 2]); else g.color(0.5 + 0.1 * rnd(k), 0.11, 132); g.sphere(at(a, r, 209.5 + 2 * rnd(k)), 3.6 + 2.4 * rnd(k * 7), 5); }
    const E = D + 7.6, T = D + 16.4, up = (r) => T - ((r - 6.6) / 15.4) * (T - E) - 0.9 * Math.sin(Math.PI * clamp((r - 6.6) / 15.4, 0, 1));
    if (lod < 3) { g.color(0.33, 0.05, 55); for (let k = 0; k < 10; k += lod) { const a = -Math.PI / 2 + ((k + 0.5) / 10) * TAU; g.cylinder(at(a, 16.6, D), at(a, 16.6, E + 1), 0.8, 0.7, 3); } } lamp(0.82, 0.15, 62, 5); g.sphere([0, D + 3, 0], [2.6, 3, 2.6], 5); g.emissive(null);
    g.color(0.4, 0.035, 250); g.lathe([22.1, 14.5, 6.5].map((r) => [r, up(r)]), sides); g.lathe([[8.8, 24.3], [5.2, 29.4], [2.3, 36.6], [1.2, 41]].map(([r, z]) => [r, D + z]), sides); lamp(0.9, 0.1, 74, 3); g.lathe([[5.8, T + 0.5], [5.8, D + 24.4]], sides); g.emissive(null); if (fine) { g.color(0.3, 0.04, 55); for (let k = 0; k < 8; k++) { const a = (k / 8) * TAU; g.cylinder(at(a, 6.1, T - 0.4), at(a, 6.1, D + 24.6), 0.5, 0.5, 3); } }
    pink(); ring(up(21.9) - 0.2, 22.3, 0.5); ring(D + 24.2, 8.9, 0.4); for (const [z, r] of [[52, 5.4], [58.5, 4], [64, 2.7]]) ring(D + z, r, 0.5 * thick, 8); g.sphere([0, D + 82, 0], 1.6 * thick ** 0.5, 5); g.emissive(null);
    g.color(0.78, 0.11, 80); g.metalness(0.6); g.lathe([[1.6, 40], [1.1, 47], [0.9, 66], [0.6, 82]].map(([r, z]) => [r * thick, D + z]), 4);
  });
}
