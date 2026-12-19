// archveil.js: WHAT STANDS IN AN ARCH THAT HOLDS A WORLD till that world itself is seen in it: a slow sheet of its light, violet and gold, as high and wide as the opening (lane.js lays it and takes it away).
import { noise2 } from "lib/noise";
export const schema = "bool";
export const local = true;
export const requires = ["passable"];
export const attributes = {};
export const pipeline = { cullMode: "none" };
export function mesh(m) { for (const [x, y] of [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]]) m.vertex(x, y, 0); }
export const shader = `
${noise2.wgsl}
fn veil2(p: vec2f) -> f32 { return noise2(p.x, p.y); }
fn castShadow(c: VertexOutput) -> bool { return false; }
fn fragment(c: VertexOutput) -> vec4f {
  let t = mainCamera.time * 0.16; let p = vec2f(c.at.x + c.at.z * 0.7, c.at.y) * 1.5;
  let w = vec2f(veil2(p + vec2f(t, -t * 1.7)), veil2(p * 1.1 + vec2f(5.2 - t, t * 1.3)));
  let n = veil2(p * 1.6 + w * 1.5 + vec2f(0.0, -t * 2.2)); let k = veil2(p * 4.2 + w * 2.3 - vec2f(0.0, t * 3.0));
  let rgb = mix(vec3f(0.012, 0.006, 0.045), vec3f(0.17, 0.055, 0.40), smoothstep(-0.4, 0.75, n)) + vec3f(1.2, 0.62, 0.30) * pow(max(0.0, k * 0.5 + 0.5), 9.0);
  return vec4f(rgb, 1.0);
}
`;
