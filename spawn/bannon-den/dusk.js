// dusk.js: A TOOL. WHAT IS HEARD NOW AND THEN, and what the wind does: it goes over the clearing from the west, so each tree is heard in its turn; a loon over the water and an owl in
// the woods, a fish, a log that shifts; a door as it opens and shuts. Wind is each device's own, by the world's clock: the same gust for everyone.
import { sound } from "lib/sound";
// (a tree's crown, or a wood's edge: where, how large, how loud at rest and in a gust)
const CROWNS = [[15, 12, -9, 9, 2.2], [-20, 11, -7, 8, 2], [-2, 13, 21, 9, 2.2], [-27, 9, -19, 5, 1.2], [22, 8, -15, 5, 1.2], [-58, 18, 14, 26, 5], [58, 18, 12, 26, 5], [2, 22, 64, 34, 6]];
let crowns = null, loon = 0, owl = 0, fish = 0, ember = 0, knock = 0, rope = 0; const doors = new Map();
// gust(t, x): how hard it blows at x then, 0 to 1: long swells, some of them strong, that travel east at seven meters a second
function gust(t, x) { const u = t - x / 7, a = 0.5 + 0.5 * Math.sin(u * 0.21 + 1.3 * Math.sin(u * 0.047)), b = 0.5 + 0.5 * Math.sin(u * 0.083 + 2); return Math.max(0, a * a * b * 1.5 - 0.12); }
// soon(k, every): the next moment of a kind, the same on every device: one in each `every` seconds, somewhere within it
const pick = (n, k) => { const s = Math.sin(n * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); };
const due = (k, every, was) => { const n = Math.floor(time.now / every), at = (n + 0.15 + 0.7 * pick(n, k)) * every; return n !== was && time.now >= at && time.now < at + 1 ? n : -1; };
// chimes(t): the square's bell, from under the hand on the far shore: four strokes on the hour and one on the half, in the same second as it is rung there
let half = -1; const tolls = [];
function chimes(t) {
  if (mainCamera === null) return; const now = Math.floor(Date.now() / 1800000); if (half < 0) half = now;
  if (half !== now) { half = now; for (let k = 0; k < (now % 2 === 0 ? 4 : 1); k++) tolls.push(t + 0.4 + 3.2 * k); }
  if (tolls.length > 0 && t >= tolls[0]) { tolls.shift(); sound("bell", [1, 50, 60, -620], { gain: 14 }); }
}
// (the first night's own latch is heard in begin.js)
const knocked = () => { for (const f of having("first")) if (f.first.stage > 0 && time.now - f.first.since < 3) return true; return false; };
export function step(dt) {
  if (mainCamera === null) return;
  const t = time.now;
  if (crowns === null) crowns = CROWNS.map(([x, y, z, w, g]) => ({ x, g, now: 0, thing: spawn({ "radio/own": true, passable: true, "sound/source": { name: "leaves", gain: 0.13 * g }, at: [1, x, y, z], size: [w, w * 0.5, w] }) }));
  for (const c of crowns) { const to = c.g * (0.13 + 0.7 * gust(t, c.x)); if (Math.abs(to - c.now) > 0.06 * c.g) { c.now = to; c.thing.sound.source.gain = to; } }
  // a loon, from somewhere far out on the water; an owl, from the woods; a fish, off the jetty; a log in the fire
  let n = due(1, 75, loon); if (n >= 0) { loon = n; const a = 5.2 * pick(n, 11) - 2.6; sound("loon", [1, 150 * Math.sin(a * 0.5), 1, -110 - 60 * pick(n, 12)], { gain: 9 }); }
  n = due(2, 140, owl); if (n >= 0) { owl = n; const s = pick(n, 13) < 0.5 ? -1 : 1; sound("owl", [1, s * (34 + 20 * pick(n, 14)), 16, 24 + 26 * pick(n, 15)], { gain: 4 }); }
  n = due(3, 48, fish); if (n >= 0) { fish = n; sound("fish", [1, -12 + 30 * pick(n, 16), 0, -38 - 14 * pick(n, 17)], { gain: 1.6, rate: 0.9 + 0.25 * pick(n, 18) }); }
  n = due(4, 26, ember); if (n >= 0) { ember = n; for (const f of having("fx/emit", "sound/source", "at")) if (f.sound.source.name === "fire") { sound("ember", f, { gain: 0.5, rate: 0.9 + 0.2 * pick(n, 19) }); break; } }
  n = due(5, 6, knock); if (n >= 0) { knock = n; for (const b of having("boat", "at")) sound("boat", b, { gain: 0.5 + 0.5 * pick(n, 20), rate: 0.85 + 0.3 * pick(n, 21) }); }
  n = due(6, 11, rope); if (n >= 0) { rope = n; sound("rope", [1, 4.6, 0.9, -36.4], { gain: 0.5, rate: 0.85 + 0.3 * pick(n, 22) }); }
  chimes(t);
  // a door, as it goes
  for (const d of having("door", "at")) { const was = doors.get(d), is = d.door.open; if (was === is) continue; doors.set(d, is); if (was !== undefined && !knocked()) sound(is ? "doorOpens" : "doorShuts", d, { gain: is ? 0.5 : 0.6, rate: 0.95 + 0.1 * Math.random() }); }
}
