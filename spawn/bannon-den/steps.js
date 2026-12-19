// steps.js: A TOOL. EACH PERSON'S FOOTFALLS, from where they tread: a friend is heard to come up behind. A step sounds of what is underfoot (a thing's floor, the rug, the land's own
// surface), louder as they go faster; a foot comes down twice a stride, and a stride is as long as lib/motion walks by.
import { sound } from "lib/sound";
import { what } from "lib/land";
import { raycast } from "lib/ray";
const RISE = 0.09, G = 9.8, TOP = 5.6, went = new Map(), FROM = [1, 0, 0, 0], DOWN = [0, -1, 0];
const ON = { turf: "stepGrass", clover: "stepGrass", crag: "stepStone", earth: "stepEarth", shingle: "stepPebbles", flags: "stepStone" };
const body = (t) => t.avatar !== undefined || t.wisp !== undefined;
// underfoot(t): the step of what a body treads on
function underfoot(t) {
  FROM[0] = t.at.space; FROM[1] = t.at.x; FROM[2] = t.at.y; FROM[3] = t.at.z; const m = raycast(FROM, DOWN, t.size.y, body), on = m === null ? null : m.thing;
  if (on !== null) { if (on.dock || on.boat) return "stepJetty"; if (on.porch) return "stepPorch"; if (on.floor || on.house) return Math.abs(t.at.x + 1) < 2.1 && Math.abs(t.at.z + 1.9) < 1.4 ? "stepRug" : "stepBoard"; if (on.bench || on.table || on.bistro || on.couch) return "stepBoard"; if (on.hearth) return "stepStone"; }
  if (t.at.y - t.size.y / 2 < 0.02) return "stepWater";
  return ON[what(t.at.space, t.at.x, t.at.y, t.at.z)] ?? "stepGrass";
}
export function step(dt) {
  for (const t of changed(0, "at", "avatar")) {
    if (t.at === undefined || t.at.parent !== null || t.size === undefined) continue;
    const w = went.get(t), x = t.at.x, y = t.at.y, z = t.at.z; if (w === undefined) { went.set(t, [x, y, z, 0, 0, 0]); continue; }
    const d = Math.hypot(x - w[0], z - w[2]), up = y - w[1]; w[0] = x; w[1] = y; w[2] = z;
    // (w[5]: the pace they fall at; a landing is as loud as that was)
    const fell = up < -0.02 ? -up / Math.max(dt, 0.004) : 0; if (w[5] > 2.6 && fell < 0.6) { w[3] = w[4] = 0; const name = underfoot(t); sound(name, [t.at.space, x, y - t.size.y / 2, z], { gain: Math.min(1.8, 0.5 * w[5]), rate: 0.82 }); } w[5] = fell > w[5] ? fell : fell < 0.6 ? 0 : w[5];
    if (d >= 1 || Math.abs(up) > RISE) continue;
    w[3] += d; w[4] += dt; const leg = t.size.y / 2, v = w[3] / w[4];
    if (w[3] > 1.25 * leg * ((v * v) / (G * leg)) ** 0.25 && w[3] > 0.2) { w[3] = w[4] = 0; sound(underfoot(t), [t.at.space, x, y - t.size.y / 2, z], { gain: 0.45 + (0.55 * Math.min(v, TOP)) / TOP, rate: 0.9 + 0.2 * Math.random() }); }
  }
  for (const t of gone("avatar")) went.delete(t);
}
