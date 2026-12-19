// land/ground.js: YOUR LAND, by lib/land: a cove of a lake, the slope the house stands on, the woods behind it, the hills across the water.
// `height` is the whole shape of it: change a number and the hills move. `lies` says what each place is made of; the land blends them.
import { noise2 } from "lib/noise";
// (in the order they lie: each over those before it)
export const surfaces = {
  turf: "cdn/texture-crisp-stylized-hand-painted-lush-green-grass-seen-from-above.png.pbr.json",
  clover: "cdn/texture-crisp-stylized-game-art-meadow-grass-soft-tufts-vivid-green-seen-from-above.png.pbr.json",
  crag: "cdn/texture-crisp-stylized-game-art-cliff-rock-large-angular-blocks-golden-sandstone-bevelled-edges.png.pbr.json",
  earth: "cdn/texture-crisp-stylized-hand-painted-brown-earth-soil-with-small-stones.png.pbr.json",
  shingle: "cdn/value.05f81536be2acdd30f15e09740e360d5f95df3fbe44733331a442252e609c1c0.png.pbr.json",
  flags: "cdn/value.0c4a80590b4e969567af33594b7cdcd62d3da965102dabe134f570eee46f457c.png.pbr.json",
};
export const across = { turf: 2.3, clover: 3, crag: 7, earth: 3.2, shingle: 1.9, flags: 3.6 };
export const matter = { turf: "grass", clover: "grass", crag: "stone", earth: "earth", shingle: "sand", flags: "stone" };
export const relief = 0.9;
export const chunkSize = 4;
export const pipeline = { cullMode: "back" };
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// shore(x): where the water's edge lies, metres north of the house (z = -shore): the cove's round hollow
export const shore = (x) => 29 + 8 * noise2(x / 47 + 2.1, 0.5) + 3.4 * noise2(x / 17 + 5, 2.5) + 1.2 * noise2(x / 6.5, 7.5) - 0.0026 * (x - 4) * (x - 4) + 7 * Math.exp(-((x + 26) / 11) * ((x + 26) / 11)) - 6 * Math.exp(-((x - 24) / 9) * ((x - 24) / 9));
// houseD(x, z): metres from the house's walls (under 0: within them)
export function houseD(x, z) { const a = (3.332 - x) / 1.14, b = (3.566 - z) / 1.14, u = (a - b - 5.75) * 0.70711, v = (a + b - 4.518) * 0.70711, wing = Math.max(Math.abs(u - 2.875) - 3.2, Math.abs(v - 5.175) - 5.5), den = Math.max(Math.max(-a, -b), Math.max(Math.max(b - 6.9, u), -((10.58 - a) * 0.4903 + (4.83 - b) * 0.8716))) - 0.3; return 1.14 * Math.min(Math.min(wing, den), Math.max(Math.abs(a - 2.335) - 2.4, Math.abs(b + 1.42) - 1.5)); }
// a headland: metres it stands, along a line from (ax, az) to (bx, bz), so wide. rag: how ragged its edge is there (RAG at the most, and past that of its width the lake has its own floor)
const RAG = 24.5, off = (x, z, ax, az, bx, bz) => { const ex = bx - ax, ez = bz - az, t = Math.min(1, Math.max(0, ((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez))); return Math.hypot(x - ax - ex * t, z - az - ez * t); };
const head = (x, z, rag, ax, az, bx, bz, wide, tall) => { const ex = bx - ax, ez = bz - az, t = Math.min(1, Math.max(0, ((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez))), d = Math.hypot(x - ax - ex * t, z - az - ez * t) + rag; return tall * (1 - 0.35 * t) * (1 - smooth(wide * 0.25, wide, d)) - 3 * smooth(wide * 0.7, wide * 1.3, d); };
export function height(x, z) {
  // (noise is asked where it is heard: none of the hills by the water, none of the headlands a headland off)
  const s = z + shore(x); let h = s < 0 ? Math.max(-9, s * 0.28) : 0.2 * smooth(0, 3, s) + 5.5 * smooth(2, 25, s);
  if (s > 4) { const roll = noise2(x / 60 + 3.1, z / 60) + 0.4 * noise2(x / 21, z / 21 + 7.7); h += 0.9 * roll * smooth(4, 18, s); if (s > 46) h += (24 + 12 * roll) * smooth(46, 190, s); }
  if (s > 150) h += 40 * smooth(150, 520, s) * (0.7 + 0.4 * noise2(x / 210, z / 210));
  if (off(x, z, -104, -20, -128, -190) < 65 + RAG || off(x, z, 112, -30, 130, -210) < 67.6 + RAG || off(x, z, -240, -60, -420, -300) < 195 + RAG || off(x, z, 260, -80, 460, -340) < 208 + RAG) {
    const rag = 15 * noise2(x / 61, z / 61) + 7 * noise2(x / 23, z / 23) + 2.5 * noise2(x / 8, z / 8);
    h = Math.max(h, head(x, z, rag, -104, -20, -128, -190, 50, 17), head(x, z, rag, 112, -30, 130, -210, 52, 15), head(x, z, rag, -240, -60, -420, -300, 150, 50), head(x, z, rag, 260, -80, 460, -340, 160, 58));
  } else { h = Math.max(h, -3); }
  // the far shore, all across the north
  if (z < -425) { const far = -z - 620 + 110 * noise2(x / 260, 4.4) + 45 * noise2(x / 83, 9.1); if (far > -40) h = Math.max(h, -6 + 60 * smooth(-20, 260, far) * (0.6 + 0.5 * noise2(x / 150 + 9, z / 150))); }
  // the house's own level, and a clearing beside it
  const pad = smooth(7, 1.6, houseD(x, z)), yard = smooth(15, 9, Math.hypot(x - 21, (z - 8) * 1.1));
  // (the terrace before the great window, and the bench's place, are level)
  const terrace = smooth(5.5, 0, Math.max(Math.abs(x + 2.3) - 5.6, Math.abs(z + 6.9) - 2.7)), seat = smooth(5.5, 1.6, Math.hypot(x - 8.1, z + 20.65));
  h += (5.88 - h) * Math.max(Math.max(pad, yard), terrace); h += (1.5 - h) * seat;
  return h;
}
export const column = (x, z) => height(x, z);
export const land = (x, y, z, h) => h - y;
const ramp = (v) => Math.min(1, Math.max(0, v));
const seg = (x, z, ax, az, bx, bz) => { const ex = bx - ax, ez = bz - az, t = Math.min(1, Math.max(0, ((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez))), dx = x - ax - ex * t, dz = z - az - ez * t; return dx * dx + dz * dz; };
// wayOf(x, z): metres from the middle of the path: from the back door out to the arch and round the house to the jetty, from the front door down to it, from the wing's own door down the lane to the square's gate
export function wayOf(x, z) {
  if (x < -36 || x > 19 || z < -36 || z > 21) return 9;
  const a = Math.min(Math.min(seg(x, z, -0.9, 7.2, -0.3, 9.4), Math.min(seg(x, z, -0.3, 9.4, 5, 10.4), seg(x, z, -0.3, 9.4, -1.2, 14.6))), Math.min(seg(x, z, 5, 10.4, 9.2, 6), seg(x, z, 9.2, 6, 9.6, -5)));
  const b = Math.min(Math.min(seg(x, z, 9.6, -5, 7.4, -13.5), seg(x, z, 7.4, -13.5, 4.6, -20.5)), seg(x, z, 4.6, -20.5, 3, -26.4));
  const d = Math.min(Math.min(seg(x, z, -6.9, -4, -7.2, -9.6), seg(x, z, -7.2, -9.6, -5, -15)), Math.min(seg(x, z, -5, -15, -0.6, -20.8), seg(x, z, -0.6, -20.8, 2.8, -25.6)));
  // (the lane's last steps lie on its gate's own line, and go in under it: things.yml laneArch)
  const e = Math.min(Math.min(seg(x, z, -14.2, 3, -18, 7), seg(x, z, -18, 7, -24.26, 10.42)), seg(x, z, -24.26, 10.42, -28.9, 11.97));
  // (the terrace before the great window, the bench's place by the water, a way along the shore from the jetty's sill)
  const w = Math.sqrt(Math.min(Math.min(a, b), Math.min(d, e))), t = Math.max(Math.abs(x + 2.3) - 4.9, Math.abs(z + 6.6) - 1.9), s = Math.hypot(x - 8.0, z + 20.7) - 1.3, q = Math.sqrt(seg(x, z, 4.4, -21, 8, -20.7));
  return Math.min(Math.min(w, t + 0.7), Math.min(s + 0.7, q));
}
// WHAT A PLACE IS MADE OF: turf, clover in drifts, rock where it is steep, earth trodden beside the path, flagstones along it, pebbles by the water
export function lies(x, y, z, up, deep, space, open) {
  const n1 = noise2(x / 5.1, z / 5.1), n2 = noise2(x / 1.9 + 4, z / 1.9), rag = 0.55 * n1 + 0.3 * n2, way = wayOf(x, z), by = houseD(x, z);
  const steep = ((0.8 - up) * 8 + 0.35 * n1) * smooth(26, 42, by), worn = (0.35 - by - 0.5 * rag) * 0.9 * ramp((up - 0.6) * 6);
  return [1, 2.2 * noise2(x / 19 + 3, z / 19) + 0.5 * n1, steep, Math.max(ramp(worn), ramp(deep * 4)), (0.62 + 0.35 * n1 + 0.25 * n2 - y) * 1.6 * ramp((up - 0.5) * 8), (0.95 - way - 0.7 * rag) * 1.25 * ramp((up - 0.6) * 8) * ramp((y - 0.25) * 4)];
}
export const shader = `
${noise2.wgsl}
fn vertex(v: VertexInput) -> VertexOutput { var c = landVertex(v); c.at = toWorld(v.at); let p = c.at; c.tone = vec2f(noise2(p.x / 41.0, p.z / 41.0), noise2(p.x / 15.0 + 5.0, p.z / 15.0)); return landLies(c); }
fn fragment(c: VertexOutput) -> vec4f {
  var s = groundOver(Surface(), c, 4.0); let n = normalize(c.normal);
  // (what grows is deep to sunny green from field to field, by its own green; nothing else is recoloured)
  let grown = clamp((s.color.g - max(s.color.r, s.color.b)) * 6.0, 0.0, 1.0) * smoothstep(0.6, 0.8, n.y); let lum = dot(s.color, vec3f(0.25, 0.65, 0.1));
  s.color = mix(s.color * 0.72, (0.12 + 0.9 * lum) * mix(vec3f(0.15, 0.35, 0.10), vec3f(0.33, 0.45, 0.12), smoothstep(-0.5, 0.6, c.tone.x + 0.5 * c.tone.y)), grown);
  let wet = smoothstep(0.35, 0.05, c.at.y + 0.06 * c.tone.y); s.color *= 1.0 - 0.4 * wet; s.roughness = mix(s.roughness, 0.3, wet);
  return vec4f(pbr(geometryGround(s.color, c.at), c.at, s.normal, s.roughness, 0.0, vec3f(0.0)), 1.0);
}
`;
