// flame.js: THE FIRE IN THE HEARTH: tongues of flame, each a leaf of light turned to the eye, that lean and lick as they rise. No air is worked out for it, and it makes no smoke.
export const schema = "bool";
export const pointerEvents = "none";
export const vertexCount = 6;
export const instances = 11;
export const pipeline = { depthWriteEnabled: false, blend: { color: { srcFactor: "one", dstFactor: "one-minus-src-alpha" }, alpha: { srcFactor: "one", dstFactor: "one-minus-src-alpha" } } };
export const shader = `
struct VertexOutput { at: vec3f, q: vec2f, seed: vec4f }
fn castShadow(c: VertexOutput) -> bool { return false; }
fn flDice(p: vec2f) -> f32 { return fract(sin(dot(p, vec2f(127.1, 311.7))) * 43758.5453); }
fn flNoise(p: vec2f) -> f32 { let i = floor(p); let f = fract(p); let u = f * f * (3.0 - 2.0 * f); return mix(mix(flDice(i), flDice(i + vec2f(1.0, 0.0)), u.x), mix(flDice(i + vec2f(0.0, 1.0)), flDice(i + vec2f(1.0, 1.0)), u.x), u.y); }
fn vertex(v: VertexInput, k: Thing, i: u32) -> VertexOutput {
  var c: VertexOutput; let q = quad(v.vertexIndex); let h = hash(i + 11u, 5u); let g = hash(i + 11u, 17u); let t = mainCamera.time;
  // (the middle three are the tallest; all stand on the bed of embers, in two rows)
  let mid = i < 3u; let x = select((h.x - 0.5) * 0.86, (f32(i) - 1.0) * 0.2 + (h.x - 0.5) * 0.1, mid); let z = (h.y - 0.5) * 0.7;
  let tall = select(0.3 + 0.24 * h.z, 0.66 + 0.18 * h.z, mid) * (0.86 + 0.14 * sin(t * (2.2 + 2.6 * g.x) + 20.0 * g.y)); let wide = select(0.15 + 0.06 * g.z, 0.23 + 0.05 * g.z, mid);
  let foot = toWorld(vec3f(x, -0.5, z), k); let right = normalize(vec3f(mainCamera.right.x, 0.0, mainCamera.right.z) + vec3f(0.0001, 0.0, 0.0));
  c.at = foot + right * ((q.x - 0.5) * 2.0 * wide) + vec3f(0.0, q.y * tall, 0.0); c.q = vec2f(q.x * 2.0 - 1.0, q.y); c.seed = vec4f(h.x * 41.0, h.y * 37.0, 1.6 + 0.9 * g.w, g.x);
  return c;
}
fn fragment(c: VertexOutput) -> vec4f {
  let y = c.q.y; let t = mainCamera.time; let slow = flNoise(vec2f(c.q.x * 1.1 + c.seed.x, y * 1.7 - t * c.seed.z + c.seed.y)); let quick = flNoise(vec2f(c.q.x * 3.2 - c.seed.y, y * 4.2 - t * 2.1 * c.seed.z));
  let x = c.q.x + (slow - 0.5) * 1.25 * y + (quick - 0.5) * 0.42 * y; let wide = 0.8 * pow(max(1.0 - y, 0.0), 0.72) * smoothstep(-0.12, 0.2, y); let d = 1.0 - abs(x) / max(wide, 0.001);
  if (d <= 0.0) { return vec4f(0.0); }
  // four bands of paint, soft where they meet
  let heat = d * (1.18 - 0.82 * y) + (quick - 0.5) * 0.3; var rgb = vec3f(0.62, 0.075, 0.012); rgb = mix(rgb, vec3f(1.0, 0.27, 0.03), smoothstep(0.1, 0.2, heat)); rgb = mix(rgb, vec3f(1.0, 0.56, 0.11), smoothstep(0.34, 0.44, heat)); rgb = mix(rgb, vec3f(1.0, 0.86, 0.46), smoothstep(0.6, 0.72, heat));
  let a = smoothstep(0.0, 0.14, d) * (1.0 - smoothstep(0.72, 1.0, y + 0.16 * (slow - 0.5))) * smoothstep(0.0, 0.07, y + 0.02);
  return vec4f(rgb * a * (1.3 + 1.5 * smoothstep(0.3, 0.8, heat)), a * 0.55);
}
`;
