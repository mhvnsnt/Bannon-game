// ejected from library/frame/frame.js of Spawn's build 20757816dc75. Yours now: delete it to undo.
// THE FRAME. It comes unlisted to every world that draws and says not both passes into the glass. It says the picture's
// passes and no look. A game that wants another picture ejects this tool: what the library
// draws by a share of the picture is then by one of the game's `depth`, whatever its size.
import "lib/frame/words";
export const listed = ["fragment", "post", "overlay", "hidden", "hiding_", "hidBy_", "peaked_", "scene", "scene_at_", "sceneSampled_", "depth", "shownAs_"];
// (four bytes a pixel and no alpha, where no part needs one: the depth says where nothing drew, `bare_`. `through`: its format where one does)
const size97 = canvas.height>canvas.width ? [844,390] : 1
export const textures = { scene: { format: "rg11b10ufloat", through: "rgba16float", size: size97 }, depth: { format: "depth32float", size: size97 } };
export const passes = [
  { label: "scene", shader: "fragment", target: ["scene", "depth"] },
  { label: "final picture", shader: "shown", target: "surface", encoded: true },
  { label: "final picture, smooth edges", shader: "smoothed", target: "surface", encoded: true, antialias: true },
  { label: "onto the screen", shader: "overlay", target: "display" },
];
// (where no part drew, the scene is the glass's first colour: `post` is handed it and may say another. THE SCENE LIES OVER IT
// AS WHAT BLENDING LEFT IN IT: a part that adds its light and writes no alpha lies on that colour unmixed. A SMALLER SCENE IS LAID SMOOTH, and a picture in texels of her own sharp. A PIXEL WHOSE SCENE ALPHA IS UNDER NOUGHT IS CLEAR: portal/game.js)
// A PIXEL IS THE SCENE'S AS DRAWN, one sample: an edge is its pixels'. WHERE THIS DEVICE'S PLAYER ASKS SMOOTH EDGES the look is another program, nobody else's.
// THE LOOK IS RUN FOR THE SCENE'S OWN PIXELS, on the display or apart, and the scene is this file's alone: A PIXEL OF IT IS A TEXEL and reads its own, by its middle's low bits with 2^23 less a half (a float made whole is clamped first).
// (`hidden`: the scene's depth is its texel's middle, and `at` lies up to half a texel aside, where a leaning face is deeper: the scene hides `at` only from a texel before it. hiding_, hidBy_: its halves: a corner's, each number straight along the world; a pixel's)
// (scene_at_: scene(uv), the scene between pixels: its alpha, or sceneDrawn_ with none, there: one pass draws both)
// peaked_: A COLOR BRIGHTER THAN THE GLASS SHOWS IS SHOWN IN ITS OWN HUE, the paler the further past: a red a hundred times white is hot, and still red. (peakedLog_: its log, the color's own under the peak.) THE PICTURE IS THE SCREEN'S OWN
// COLOR, shows_ of the light peaked (`encoded`), BY ONE LOG AND ONE POWER A CHANNEL: the peak is laid in the log the screen's steps are taken of (apart, two powers a channel), in the arm of pixels over white: no peak is under it.
// (1e-37: under any light a glass shows, no log of nought. The peak asked is the pass's own camera's, every camera's alike: a compiler keeps an arm for a read nothing before it made, and a game's tonemap that asks mainCamera.peak has made that one)
let edges = null;
on("frame", () => { if (edges === null && canvas.antialias) edges = import("lib/frame/edges"); return "choice"; });
export const shader = `
fn fragment(c: VertexOutput) -> Lit { return face_(tint(c.thing), c.at, c.normal); }
fn post(c: vec3f, uv: vec2f) -> vec3f { return c; }
// An optional edge pass can change the scene pixel handed to post. Its reads of that pixel see the same change.
fn sceneSampled_(at: vec2f, c: vec4f) -> vec4f { return c; }
fn scene_at_(uv: vec2f) -> vec4f {
  let at = scene_uv_(uv); var c = textureSampleLevel(scene, linearSampler, there_(at), 0.0); if (mainCamera.bare_ > 0.0) { c.a = sceneDrawn_(at); }
  return sceneSampled_(at, c);
}
// (shownAt_: the scene under a place of the picture, where, and its share's alpha, nought unread where the scene holds none: a post that takes no color leaves the look no read. n: its texels. No effect: its bend a constant, a bent pixel's arm no program's line.
// seenAs_ (shownAs_: of a color read): A PIXEL THAT COMES TO THE GROUND'S OWN COLOR ANSWERS THE TEXT'S CONSTANT OF ITS SCREEN COLOR, by one test behind the look's one post: a driver lays post at each call)
struct Shown_ { c: vec4f, at: vec2f, a: f32 }
fn shownAt_(uv: vec2f, n: vec2f) -> Shown_ { let bent = sceneBent_(uv); var at = uv + bent; if (all(bent == vec2f(0.0))) { let k = vec2i(bitcast<vec2u>(uv * n + 8388607.5) & vec2u(8388607u)); if (mainCamera.bare_ != 0.0) { return Shown_(sceneOwn_(k, true), at, 0.0); } let c = sceneOwn_(k, true); return Shown_(c, at, c.a); } if (mainCamera.dense <= 0.0) { at = sharp(at, n); } let c = scene(at); return Shown_(c, at, c.a); }
fn shown(p: Pixel) -> vec4f { return seenAs_(shownAt_(p.uv, abs(bitcast<vec2f>(textureDimensions(scene) | vec2u(0x4b000000u)) - 8388608.0)), p.uv); }
// (smoothed: edges.js's on a whole scene, else shown's)
fn smoothed(p: Pixel) -> vec4f {
  let n = vec2f(textureDimensions(scene)); let bent = sceneBent_(p.uv); var at = p.uv; var c: vec4f;
  if (mainCamera.dense > 0.0 && all(n == mainCamera.display) && all(bent == vec2f(0.0))) { c = edged_(vec2i(bitcast<vec2u>(p.uv * n + 8388607.5) & vec2u(8388607u)), 1.0); } else { let s = shownAt_(p.uv, n); c = s.c; at = s.at; }
  return shownAs_(c, at, p.uv);
}
fn shownAs_(c: vec4f, at: vec2f, uv: vec2f) -> vec4f { return seenAs_(Shown_(c, at, c.a), uv); }
fn seenAs_(t: Shown_, uv: vec2f) -> vec4f { let s = scenePicture_(t.at, t.c); let h = saturate(1.0 + t.a); let x = post(s.rgb + clearColor * saturate(1.0 - s.a), uv) * h; if (all(vec4f(x, h) == vec4f(clearColor, 1.0))) { return vec4f(select(1.055 * pow(clearColor, vec3f(1.0 / 2.4)) - 0.055, 12.92 * clearColor, clearColor <= vec3f(0.0031308)), 1.0); } var l = log2(max(x, vec3f(1e-37))); if (max(x.r, max(x.g, x.b)) > h) { l = peakedLog_(x, max(camera.peak, 1.0) * h); } let low = l <= vec3f(${Math.log2(0.0031308)}); let g = exp2(l * select(vec3f(1.0 / 2.4), vec3f(1.0), low)); return vec4f(select(1.055 * g - 0.055, 12.92 * g, low), h); }
fn peakedLog_(c: vec3f, peak: f32) -> vec3f { let l = log2(max(c, vec3f(1e-37))); let p = log2(max(peak, 1e-37)); let m = max(l.r, max(l.g, l.b)); let e = 1.0 / (1.0 + 0.2 * max(m - p, 0.0)); return l * e + (min(m, p) - m * e); }
fn peaked_(c: vec3f) -> vec3f { let peak = max(camera.peak, 1.0); if (max(c.r, max(c.g, c.b)) <= peak) { return c; } return exp2(peakedLog_(c, peak)); }
fn overlay(c: VertexOutput) -> vec4f { return vec4f(tint(c.thing), 1.0); }
fn hiding_(at: vec3f) -> vec4f { let n = vec2f(textureDimensions(depth)); let p = project(at, mainCamera); let texel = 1.0 / ((project(at + mainCamera.right, mainCamera).x - p.x) * n.x); return vec4f(p.xy * n, 1.0 - project(at - mainCamera.forward * texel, mainCamera).z, 1.0) * texel; }
fn hidBy_(h: vec4f, at: vec3f) -> bool { let p = h.xyz / h.w; return camera.space != 0u && 1.0 - textureLoad(depth, vec2i(p.xy), 0) > p.z; }
fn hidden(at: vec3f) -> bool { return hidBy_(hiding_(at), at); }
`;
