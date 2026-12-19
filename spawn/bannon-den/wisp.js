// wisp.js: A WISP: a small fire of cubes with two eyes, in its thing's color. post: which of the two it is; hop: how high it jumps where it stands (fire.js).
import { build, attributes } from "lib/mesh";
export { attributes };
export const schema = { post: "u32", hop: "f32" };
export const requires = ["passable"];
export const lods = [256];
// (a cube's red is how hot it is, its green how far up it stands; black is an eye)
const ROWS = [1.2, 2.1, 2.7, 3.1, 3.1, 2.8, 2.3, 1.8, 1.3, 0.7];
export const mesh = (m, lod) => build(m, (g) => {
  g.scale(1 / 0.6, 1 / 0.9, 1 / 0.6); g.flat(); const c = 0.075, cell = (x, y, z, hot, e = 0) => { g.roughness(hot); g.metalness(y / 12); g.color(e ? 0 : 1, 0, 0); g.box([x * c - c / 2 + 0.002, -0.4 + y * c, z * c - c / 2 + 0.002], [x * c + c / 2 - 0.002, -0.4 + (y + 1) * c - 0.004, z * c + c / 2 - 0.002]); };
  ROWS.forEach((r, y) => { for (let x = -3; x <= 3; x++) for (let z = -3; z <= 3; z++) { const d = Math.hypot(x, z); if (d > r) continue; const up = ROWS[y + 1] ?? 0, down = ROWS[y - 1] ?? 0; if (d < r - 1.3 && d <= up && d <= down) continue; cell(x, y, z, Math.max(0, Math.min(1, 1.15 - d / 3.2 - Math.max(0, y - 3) * 0.12))); } });
  for (const x of [-1, 1]) { for (const y of [3, 4]) { g.roughness(0); g.metalness(y / 12); g.color(0, 0, 0); g.box([x * 1.25 * c - 0.03, -0.4 + y * c, -3.5 * c - 0.012], [x * 1.25 * c + 0.03, -0.4 + (y + 1) * c, -3.2 * c]); } cell(x * 1.4, -0.9, -0.6, 0.9); }
  for (const [x, y, z, k] of [[1.2, 10.2, 0.4, 0.2], [-1.4, 9.2, 0.6, 0.25], [0.4, 11.6, -0.2, 0.1], [2.4, 7.4, -1, 0.3], [-2.6, 6.6, 0.8, 0.3]]) cell(x, y, z, k);
}, undefined, undefined, lod);
export const shader = `
struct VertexOutput { at: vec3f, normal: vec3f, hot: f32, eye: f32, hue: vec3f }
fn vertex(v: VertexInput, k: Thing) -> VertexOutput {
  // (it sways as a flame does, its tip the most, and hops where it stands)
  var c: VertexOutput; let t = mainCamera.time; let p = toWorld(v.at, k); let u = v.material.y * 1.2; let s = tint(k).b * 9.0;
  c.at = p + vec3f(sin(t * 3.1 + s + u * 2.5) * 0.06 * u * u, abs(sin(t * 4.3 + s)) * (0.035 + 0.34 * wisp_hop(k)) + 0.04 * u * u * sin(t * 6.7 + s + p.x * 9.0), cos(t * 2.7 + s + u * 2.0) * 0.05 * u * u);
  c.normal = rotate(v.normal.xyz, k); c.hot = v.material.x; c.eye = 1.0 - v.color.r; c.hue = tint(k); return c;
}
fn castShadow(c: VertexOutput) -> bool { return false; }
fn fragment(c: VertexOutput) -> vec4f {
  let lit = 0.75 + 0.25 * max(normalize(c.normal).y, 0.0); let glow = mix(c.hue * 1.15, mix(c.hue, vec3f(1.0, 0.96, 0.88), 0.8) * 1.35, smoothstep(0.25, 0.8, c.hot)) * lit;
  return vec4f(mix(glow, vec3f(0.012), step(0.5, c.eye)), 1.0);
}
`;
