// floor.js: THE FLOORS: polished mahogany, its boards laid across the den and along the wing, on a bed.
import { build, attributes } from "lib/mesh";
import { rnd } from "./stuff.js";
import { DEN, U, UW, VL, seat, clip, area } from "./plan.js";
export { attributes };
export const lods = [900, 260];
export const schema = "bool";
export const surfaces = { mahogany: "cdn/value.1f00a9b1e2acd5dd042fd414128892e14510d051b95c1472262e60e102e467f9.png.pbr.json" };
// (a board's color is its tone, its green whether it lies in the wing, its blue its own dice)
const tone = (g, t, wing, dice) => { g.color(0.12 + 0.76 * t, 0, 0); g.roughness(wing); g.metalness(dice); };
export const mesh = (m, lod) => build(m, (g) => {
  seat(g); g.flat(); const plate = (poly, y0, y1) => { if (poly.length > 2 && area(poly) > 0.002) g.hull(poly.flatMap(([x, z]) => [[x, y0, z], [x, y1, z]])); };
  tone(g, 0.5, 0, 0.3); plate(DEN, -0.35, -0.004); tone(g, 0.5, 1, 0.3); plate([U(0, 0), U(UW, 0), U(UW, VL), U(0, VL)], -0.35, -0.004);
  for (let k = 0; k < 35; k++) for (let x = -2 * rnd(k), i = 0; x < 11; i++) { const l = 1.8 + 1.8 * rnd(k * 7 + i * 3), x0 = x, x1 = x + l, z0 = k * 0.2, z1 = k * 0.2 + 0.2; tone(g, rnd(k * 13 + i * 5), 0, rnd(k * 3 + i * 11)); plate(clip(DEN, (a) => a - x0, (a) => x1 - a, (a, b) => b - z0, (a, b) => z1 - b), -0.014, 0); x += l; }
  for (let k = 0; k < 29; k++) for (let v = -2 * rnd(k + 50), i = 0; v < VL; i++) { const l = 1.8 + 1.8 * rnd(k * 5 + i * 3 + 9), a = Math.max(0, v), b = Math.min(VL, v + l), p = k * 0.2, q = Math.min(UW, k * 0.2 + 0.2); tone(g, rnd(k * 11 + i * 5 + 3), 1, rnd(k * 7 + i * 3)); if (b - a > 0.02 && q > p) plate([U(p, a), U(q, a), U(q, b), U(p, b)], -0.014, 0); v += l; }
}, undefined, undefined, lod);
export const shader = `
struct VertexOutput { at: vec3f, normal: vec3f, tone: f32, place: vec3f }
// (the grain runs along each board, and no two boards are cut from one place of it: its place is worked out at a board's corners, so that no pixel of one reads another board's)
fn vertex(v: VertexInput, k: Thing) -> VertexOutput {
  var c: VertexOutput; c.at = toWorld(v.at, k); c.normal = rotate(v.normal.xyz, k); c.tone = v.color.g; let cut = round(v.material.y * 255.0);
  c.place = mix(c.at, vec3f((c.at.x + c.at.z) * 0.7071, c.at.y, (c.at.z - c.at.x) * 0.7071), v.material.x) + vec3f(cut * 0.37, 0.0, cut * 0.23); return c;
}
fn fragment(c: VertexOutput) -> vec4f {
  let s = surfaceTiled(mahogany, c, c.place, 1.5); let n = normalize(mix(normalize(c.normal), s.normal, 0.2));
  let grain = dot(s.color, vec3f(0.3, 0.6, 0.1)); let wood = mix(s.color, grain * vec3f(1.5, 0.92, 0.6), 0.6) * mix(1.0, 0.07 / max(grain, 0.002), 0.45) * (0.5 + 0.5 * c.tone);
  return vec4f(pbr(wood, c.at, n, 0.2, 0.0, vec3f(0.0)), 1.0);
}
`;
