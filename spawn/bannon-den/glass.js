// glass.js: A PANE, as wide and high as its size: the sky lies on it faintly, more the more it is seen aslant. It stops a body and no light.
export const schema = "bool";
export const attributes = {};
export const pipeline = { depthWriteEnabled: false, blend: { color: { srcFactor: "one", dstFactor: "one-minus-src-alpha" }, alpha: { srcFactor: "one", dstFactor: "one-minus-src-alpha" } } };
export function mesh(m) { for (const [x, y] of [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]]) m.vertex(x, y, 0); }
export const shader = `
fn castShadow(c: VertexOutput) -> bool { return false; }
fn fragment(c: VertexOutput) -> vec4f {
  let view = normalize(camera.at - c.at); let n = select(-c.normal, c.normal, dot(c.normal, view) > 0.0); let up = reflect(-view, n);
  let f = 0.02 + 0.5 * pow(1.0 - max(dot(n, view), 0.0), 4.0);
  return vec4f(environment(normalize(vec3f(up.x, abs(up.y) + 0.02, up.z))) * f * 0.7, f * 0.6);
}
`;
