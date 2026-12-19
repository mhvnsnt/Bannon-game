// look.js: THE EVENING: a low gold sun over the water, violet above, rose along the hills. `sky` is the sky each way; `pbr` how a surface answers the light;
// the rest is how far the eye opens and what a light becomes on the glass.
import { noise2 } from "lib/noise";
export const shader = `${noise2.wgsl}
// (by their own eyes nobody sees their own body: the one the camera stands in. Its shadow lies, and everyone else sees it)
fn avatarOver(color: vec3f, k: Thing, rest: vec3f, facing: f32, pixel: vec2f) -> vec3f {
  let body = toWorld(vec3f(0.0), k) - mainCamera.at;
  if (isMainCamera && length(body.xz) < 0.5 && abs(body.y) < 1.1) { discard; }
  return color;
}
// how far within the house a place is, by its plan (plan.js), 0 to 1: indoors the sky's light is less, so that a lamp and a fire are seen to light
fn indoors(at: vec3f) -> f32 { let a = (3.332 - at.x) / 1.14; let b = (3.566 - at.z) / 1.14; let u = (a - b - 5.75) * 0.70711; let v = (a + b - 4.518) * 0.70711; let d = min(max(abs(u - 2.875) - 2.9, abs(v - 5.175) - 5.2), max(max(max(-a, -b), max(b - 6.9, u)), (a - 10.58) * 0.4903 + (b - 4.83) * 0.8716) - 0.03); return smoothstep(0.1, -0.25, d) * step(5.9, at.y) * step(at.y, 13.2); }
struct Lit { color: vec3f, at: vec3f, normal: vec3f, roughness: f32, metalness: f32, emissive: vec3f }
// (wood, plaster and stone are matte; what is painted smooth, a floor or a brass, mirrors; indoors the sky's
// share is less, so that a lamp and a fire are seen to light)
fn lit(s: Lit) -> vec4f {
  let at = s.at; let normal = s.normal; let within = indoors(at + normal * 0.15); let varnish = max(1.0 - smoothstep(0.006, 0.014, abs(s.roughness - 0.2)), smoothstep(0.4, 0.8, s.metalness));
  let sun = sunlight(at, normal); let light = sun + lamplight(at, normal) + ambient(at, normal) * mix(vec3f(1.4), vec3f(2.3, 2.05, 1.85), within); var sheen = vec3f(0.0);
  // (what a floor mirrors is the lamps, the sun, and the room about it, as bright as the room lights the floor)
  if (varnish > 0.0) { let v = normalize(camera.at - at); let way = reflect(-v, normal); let f = varnish * mix(0.025 + 0.4 * pow(1.0 - max(dot(normal, v), 0.0), 5.0), 0.9, s.metalness); sheen = min(lampsAt(at, normal, way, s.roughness * s.roughness) + sun * glint(way, sunDirection(), 0.1) + light * 0.48, vec3f(1.4)) * mix(vec3f(1.0), s.color, s.metalness) * mix(vec3f(1.0), vec3f(0.5, 0.42, 0.34), within) * f; }
  return vec4f(fogged(s.color * (1.0 - 0.7 * s.metalness) * light + sheen + s.emissive, at), 1.0);
}
// evening(direction, cover): the sky each way, so much of it under cloud. What lights the world is the evening with its clouds' mean, and stands still; the sky that is seen has them, and they go over.
fn evening(direction: vec3f, cover: f32) -> vec3f {
  let y = direction.y; let s = max(dot(direction, sunDirection()), 0.0); let side = 0.5 + 0.5 * dot(normalize(direction.xz + vec2f(0.0001)), normalize(sunDirection().xz));
  var low = mix(vec3f(0.50, 0.30, 0.50), vec3f(1.10, 0.46, 0.26), side * side); let mid = mix(vec3f(0.30, 0.25, 0.58), vec3f(0.66, 0.36, 0.52), side); let high = vec3f(0.07, 0.10, 0.36);
  var c = mix(mix(low, mid, smoothstep(0.0, 0.17, y)), high, smoothstep(0.12, 0.75, y)) + vec3f(1.3, 0.62, 0.25) * (0.5 * pow(s, 14.0) + 2.5 * pow(s, 400.0));
  c = mix(c, mix(vec3f(0.52, 0.3, 0.56), vec3f(1.3, 0.62, 0.46), side), 0.55 * cover * smoothstep(0.02, 0.1, y) * smoothstep(0.62, 0.2, y));
  return select(c, low * 0.35, y < -0.02);
}
fn environment(direction: vec3f) -> vec3f { return evening(direction, 0.116); }
// (long clouds that lie along the evening)
fn sky(direction: vec3f) -> vec3f {
  let y = direction.y; var cover = 0.0;
  if (y > 0.02 && y < 0.62) { let p = direction.xz / (y + 0.12); cover = smoothstep(0.05, 0.55, noise2(p.x * 0.9 + mainCamera.time * 0.004, p.y * 3.4) * 0.6 + noise2(p.x * 2.3 + 7.0, p.y * 7.1) * 0.4); }
  return evening(direction, cover);
}
fn pbr(color: vec3f, at: vec3f, normal: vec3f, roughness: f32, metalness: f32, emissive: vec3f) -> vec3f { return lit(Lit(color, at, normal, roughness, metalness, emissive)).rgb; }
fn water(w: Water) -> vec4f {
  let through = waterClear(w); let mirrors = waterFresnel(w); let ray = normalize(w.at - mainCamera.at); let r = reflect(ray, normalize(mix(vec3f(0.0, 1.0, 0.0), w.normal, 0.5)));
  // (near, the picture's own mirror; far off it is grains: there it is the sky's, and the dark of the woods' under it)
  let up = sky(vec3f(r.x, abs(r.y) + 0.01, r.z)); let far = mix(up * vec3f(0.5, 0.55, 0.6), up, smoothstep(0.0, 0.07, abs(r.y) + 0.02 * (w.waves.x - 0.5))); let met = mix(mix(w.mirror, up, 0.5), far, smoothstep(14.0, 50.0, distance(w.at, mainCamera.at)));
  let seen = met * mirrors + waterBody(w) * ((1.0 - through) * (1.0 - mirrors));
  let foam = w.foam * smoothstep(45.0, 18.0, distance(w.at, mainCamera.at)); let plain = vec4f(seen, 1.0 - through * (1.0 - mirrors)); if (foam <= 0.0) { return plain; }
  return mix(plain, vec4f(max(waterFoam(w).rgb, 1.2 * seen), 1.0), foam);
}
fn exposure(luminance: f32) -> f32 { return clamp(0.21 / max(luminance, 0.05), 0.3, 1.3); }
fn eyeSeconds(brighter: bool) -> f32 { return select(1.2, 0.5, brighter); }
fn bloom(color: vec3f) -> vec3f { let m = max(color.r, max(color.g, color.b)); return color * (0.12 * max(m - 2.6, 0.0) / max(m, 0.0001)); }
fn tonemap(color: vec3f) -> vec3f {
  let grey = dot(color, vec3f(0.21, 0.72, 0.07)); let x = max(mix(vec3f(grey), color, 1.08), vec3f(0.0)); let m = max(x.r, max(x.g, x.b)); let k = (m * (2.51 * m + 0.03)) / (m * (2.43 * m + 0.59) + 0.14);
  var over = 1.0; if (mainCamera.peak > 1.0) { let q = m / 7.25; let q2 = q * q; over = min(sqrt(sqrt(1.0 + q2 * q2)), mainCamera.peak); }
  return clamp(mix(x * (k / max(m, 0.00001)), vec3f(k), 0.45 * smoothstep(1.5, 12.0, m)), vec3f(0.0), vec3f(1.0)) * over;
}
`;
