// stuff.js: WHAT THE HOUSE IS MADE OF: the store's painted surfaces, one hand for all of them.
export const surfaces = {
  plaster: "cdn/value.eed4f19accf46d354dc083660d3dda4147fb871a13f88b4de619def2472eb8be.png.pbr.json",
  beamwood: "cdn/value.722336c57439ceab9defe80119858f4c7c677e0ca4edc6962dcd199ec434cd15.png.pbr.json",
  walnut: "cdn/value.d398abc6f311684bf4a985e13e5a924a70be73f49e5f728e47b652a94041e137.png.pbr.json",
  oak: "cdn/value.a9a2bb14f409fb51372758ea4cfbb2820bd6134c949d0786633a5fd8ad83a153.png.pbr.json",
  stone: "cdn/value.b6f18732a58deda23dca9542897e1d83f3a6260cbf4caf49a735541225200088.png.pbr.json",
  velvet: "cdn/value.1dbabd80b594b8746f21d405b4073cadbf855a2a10818ecd7b3d8b3d8f9ed0cd.png.pbr.json",
};
export const WORN = surfaces;
// a paint: a color, how rough, the surface it wears and its repeat in meters
export const paint = (l, c, h, rough = 0.85, name = null, meters = 2) => (g, d = 0) => { g.color(Math.max(0, Math.min(1, l + d)), c, h); g.roughness(rough); g.metalness(0); g.emissive(null); g.surface(name, meters); };
export const cream = paint(0.97, 0.012, 86, 0.92, "plaster", 3), dark = paint(0.72, 0.03, 52, 0.6, "beamwood", 2.2), upright = paint(0.72, 0.03, 52, 0.6, "walnut", 2.2), rock = paint(0.88, 0.02, 75, 0.9, "stone", 1.4), tile = paint(0.6, 0.048, 38, 0.85, "oak", 1.2), cloth = paint(0.8, 0.02, 70, 1, "velvet", 0.8), brass = (g) => { g.color(0.78, 0.11, 82); g.roughness(0.3); g.metalness(1); g.emissive(null); g.surface(null); }, iron = paint(0.25, 0.01, 260, 0.5);
export const rnd = (n) => { const s = Math.sin(n * 127.1 + 3.7) * 43758.5453; return s - Math.floor(s); };
export const box = (g, x0, y0, z0, x1, y1, z1, b = 0.02) => g.box([Math.min(x0, x1), Math.min(y0, y1), Math.min(z0, z1)], [Math.max(x0, x1), Math.max(y0, y1), Math.max(z0, z1)], b);
// a cushion of moss at a place, so wide, so high and so deep each side of it: it wears the cloth's nap
export function moss(g, at, size, dice = 0) { g.color(0.5 + 0.1 * dice, 0.11, 122 + 8 * dice); g.roughness(1); g.metalness(0); g.emissive(null); g.surface("velvet", 0.3); g.save(); g.smooth(); g.sphere(at, size, 10); g.restore(); }
// a beam from a to b, so wide and so high
export function beam(g, a, b, w, h = w, bevel = 0.02) { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d), yaw = Math.atan2(-d[0], -d[2]), pitch = Math.asin(d[1] / l); g.save(); g.translate(a[0], a[1], a[2]); g.rotate(pitch, yaw, 0); g.box([-w / 2, -h / 2, -l], [w / 2, h / 2, 0], bevel); g.restore(); }
