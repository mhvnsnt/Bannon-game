// radio/set.js: A RADIO that stands on the floor: a walnut cabinet with a round head, a half moon of amber glass in it with the stations round its rim, three knobs under that, a cloth
// it sounds through behind wooden frets, and over the glass a small round lamp. on: it plays. station: which (air.js STATIONS). Its face looks along its -z.
import { build, material } from "lib/mesh";
import { WORN, dark, upright, cloth, box } from "./paints.js";
export { attributes, lods } from "lib/mesh";
export const schema = { on: "bool", station: "u8" };
export const shader = material(WORN);
// (its box: 0.74 m wide, 1.42 m high, 0.5 m deep; y from its foot. DIAL: the half moon's middle and its radius)
const DIAL = 0.925, R = 0.225, arch = (w, spring, rise, n = 22) => [[-w, 0], ...Array.from({ length: n + 1 }, (_, k) => { const a = Math.PI * (1 - k / n); return [w * Math.cos(a), spring + rise * Math.sin(a)]; }), [w, 0]], moon = (r, n = 26) => Array.from({ length: n + 1 }, (_, k) => [r * Math.cos(Math.PI * (1 - k / n)), r * Math.sin(Math.PI * (1 - k / n))]);
const brass = (g) => { g.surface(null); g.color(0.78, 0.11, 82); g.roughness(0.3); g.metalness(0.9); g.emissive(null); };
export const mesh = (m, lod, thing) => build(m, (g) => {
  const on = thing.radio.set.on; g.scale(1 / 0.74, 1 / 1.42, 1 / 0.5); g.translate(0, -0.71, 0); g.smooth(0.6);
  // the plinth and its feet, the cabinet, a moulding round its face
  dark(g, -0.1); box(g, -0.37, 0.0, -0.23, 0.37, 0.085, 0.235, 0.014); for (const x of [-0.29, 0.29]) box(g, x - 0.055, 0, -0.25, x + 0.055, 0.055, -0.19, 0.014);
  upright(g, 0.02); g.save(); g.translate(0, 0.075, -0.2); g.extrude(arch(0.335, 0.93, 0.4), 0.42, 0.022); g.restore();
  dark(g, -0.05); g.tube([[-0.315, 0.095, -0.205], ...Array.from({ length: 29 }, (_, k) => { const a = Math.PI * (1 - k / 28); return [0.315 * Math.cos(a), 1.005 + 0.375 * Math.sin(a), -0.205]; }), [0.315, 0.095, -0.205]], 0.018, 10);
  // the cloth in its own low arch, the frets before it
  cloth(g); g.color(0.62, 0.07, 74); g.save(); g.translate(0, 0.16, -0.213); g.extrude(arch(0.245, 0.4, 0.13), 0.02, 0.002); g.restore();
  dark(g, -0.02); g.tube([[-0.252, 0.15, -0.217], ...Array.from({ length: 21 }, (_, k) => { const a = Math.PI * (1 - k / 20); return [0.252 * Math.cos(a), 0.56 + 0.138 * Math.sin(a), -0.217]; }), [0.252, 0.15, -0.217]], 0.012, 8); box(g, -0.262, 0.14, -0.227, 0.262, 0.163, -0.205, 0.005);
  for (const x of [-0.15, -0.05, 0.05, 0.15]) { const top = 0.56 + 0.13 * Math.sqrt(1 - (x / 0.245) ** 2); g.tube([[x * 1.15, 0.155, -0.219], [x * 1.1, 0.36, -0.221], [x * 0.8, top - 0.01, -0.219]], 0.0095, 8); } g.torus([0, 0.4, -0.221], [0, 0, 1], 0.095, 0.0095, 28, 8);
  // the half moon: a brass rim, the glass that glows, marks round it, four of them longer and bright
  brass(g); g.save(); g.translate(0, DIAL - 0.012, -0.226); g.extrude([...moon(R + 0.022), [R + 0.022, -0.02], [-R - 0.022, -0.02]], 0.03, 0.006); g.restore(); g.metalness(0);
  if (on) { g.color(0.5, 0.12, 76); g.roughness(0.6); g.emissive(0.7, 0.16, 78, 0.5); } else { g.color(0.2, 0.03, 60); g.roughness(0.25); g.emissive(null); }
  g.save(); g.translate(0, DIAL, -0.2315); g.extrude(moon(R), 0.02, 0.003); g.restore(); g.emissive(null);
  for (let k = 0; k <= 24; k++) { const a = Math.PI * (0.13 + (0.74 * k) / 24), c = Math.cos(a), s = Math.sin(a), far = R - 0.014, near = far - (k % 4 === 0 ? 0.026 : 0.014); g.color(0.16, 0.04, 45); g.roughness(0.8); g.tube([[c * near, DIAL + s * near, -0.2335], [c * far, DIAL + s * far, -0.2335]], 0.0016, 5); }
  for (let k = 0; k < 4; k++) { const a = Math.PI * (5 / 6 - (2 / 9) * k), c = -Math.cos(a), s = Math.sin(a); g.color(0.5, 0.2, 28); g.sphere([c * (R - 0.058), DIAL + s * (R - 0.058), -0.233], [0.009, 0.009, 0.003], 12); }
  brass(g); g.sphere([0, DIAL + 0.004, -0.236], [0.02, 0.02, 0.008], 16); g.metalness(0);
  // the knobs under it: one to turn it on by, one to turn it along by, one between
  for (const [x, r] of [[-0.185, 0.046], [0, 0.032], [0.185, 0.046]]) { g.surface(null); g.color(0.16, 0.02, 40); g.roughness(0.35); g.metalness(0); g.save(); g.translate(x, 0.795, -0.2); g.rotate(-Math.PI / 2, 0, 0); g.lathe([[0, -0.01], [r * 1.12, -0.01], [r * 1.12, 0.006], [r, 0.012], [r * 0.94, 0.038], [r * 0.6, 0.045], [0, 0.045]], 28); g.restore(); brass(g); g.torus([x, 0.795, -0.212], [0, 0, 1], r * 1.2, 0.006, 24, 8); if (x !== 0) box(g, x - 0.003, 0.808, -0.249, x + 0.003, 0.833, -0.243, 0.001); }
  // the little lamp over the glass (its light: sets.js), an aerial of wire up its back
  brass(g); g.torus([0, 1.225, -0.215], [0, 0, 1], 0.018, 0.005, 18, 8); g.metalness(0); if (on) { g.color(1, 0.06, 80); g.emissive(0.95, 0.13, 70, 3); } else { g.color(0.3, 0.06, 40); g.emissive(null); } g.sphere([0, 1.225, -0.214], [0.014, 0.014, 0.01], 14); g.emissive(null);
  g.color(0.3, 0.02, 60); g.roughness(0.5); g.tube([[0.22, 1.12, 0.2], [0.27, 1.3, 0.205], [0.3, 1.41, 0.2]], 0.0035, 6);
}, WORN, undefined, lod);
