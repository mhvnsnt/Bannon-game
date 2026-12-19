// fire.js: A TOOL. WHAT THE WISPS DID. All its owner has stands in the house as they first come home: a couch that got as far as the back door, four moving boxes. Two wisps, small fires both, jump on the couch; as its owner
// comes in it goes up, and the boxes with it. The wisps flee to the hearth, Savi puts it out (cast.js), and what is left of it smokes till she sweeps it up, as she says that she can make anything: nobody who comes later meets it. The device of whose den it is does it.
import { sound } from "lib/sound";
import { beat } from "./beats.js";
import { within } from "./front.js";
// COUCH, CRATES: where they stand (east, south), a box's size and turn and what it stands on. FLAMES: where it burns and from when, seconds behind the first. SEAT: where a wisp jumps, HEARTH: and where it hides
const COUCH = [-0.95, 2.6], CRATES = [[0.85, 2.65, 0.72, 0.35, 0], [0.9, 2.63, 0.5, -0.25, 0.65], [1.55, 1.95, 0.6, 0.6, 0], [-2.4, 2.75, 0.55, 1.1, 0]], Y = 6;
const FLAMES = [[-1.45, 0.75, 2.4, 0], [-0.85, 0.75, 2.4, 0.35], [-0.3, 0.75, 2.4, 0.7], [-1.6, 1.15, 2.75, 1.1], [-0.65, 1.2, 2.75, 0.9], [0.85, 1.2, 2.65, 1.5], [0.75, 0.55, 2.4, 1.9], [1.55, 0.85, 1.9, 1.7], [-2.4, 0.8, 2.65, 2.2]];
const SEAT = [[-1.5, 2.36], [-0.4, 2.36]], HEARTH = [[1.3, -1.95], [0.65, -2.35]];
// ENTERS: metres past the front door's sill they are in. COMES: seconds behind the door it goes up all the same. OUT: seconds it burns. SAYS: seconds behind that till it is spoken of, SWEEPS: till she sweeps it up
const ENTERS = 1.9, COMES = 14, OUT = 6.4, SAYS = 1.0, SWEEPS = 4.2;
// SWEPT: seconds of the fire at which what is left of it is swept up, in the midst of her question
export const SWEPT = OUT + SWEEPS;
const WHOOMPH = "cdn/value.8aabdfc8d6fa5f7ff69c4c0cf8e15950c6c672699052035c427c8e108df5edd9.mp3", HISS = "cdn/value.c8b93d843646636a8644ec15ac9ab1d2c2845efa330f8a307685ebbeea63693c.mp3";
// (how far a thing has gone to ash: its colour)
const BURNT = [[1.2, [0.62, 0.05, 60]], [2.6, [0.36, 0.04, 55]], [4.2, [0.14, 0.02, 50]]];
let laid = false, couch = null, light = null, lit = [], burnt = 0;
const near = (n, k) => 1 - Math.exp(-n * k), all = (name) => { const l = []; for (const t of having(name)) l.push(t); return l; };
// stands(): what they own, as they come
function stands() {
  spawn({ tinder: true, couch: true, matter: "cloth", at: [1, COUCH[0], Y, COUCH[1]], rotation: [0, 0, 0], size: [2.2, 0.92, 0.95], color: [1, 0, 0] });
  for (const [x, z, s, turn, up] of CRATES) spawn({ tinder: true, crate: true, matter: "cloth", at: [1, x, Y + up + 0.45 * s, z], rotation: [0, turn, 0], size: [s, 0.9 * s, s], color: [1, 0, 0] });
}
// heaps(): what is left of it: smoking, and gone of itself where its owner leaves before it is swept
function heaps(now) {
  const ends = now + SWEEPS + 2;
  spawn({ ash: true, ends, at: [1, COUCH[0], Y + 0.19, COUCH[1] - 0.1], rotation: [0, 0.2, 0], size: [2.3, 0.4, 1.1] });
  spawn({ passable: true, "fx/emit": { kind: "embered", power: 1 }, at: [1, COUCH[0], Y + 0.45, COUCH[1] - 0.1], size: [0.5, 0.5, 0.5], ends: now + SWEEPS });
  for (const [x, z, s, turn, up] of CRATES) if (up === 0) spawn({ ash: true, ends, at: [1, x, Y + 0.1, z], rotation: [0, turn, 0], size: [1.2 * s, 0.22, 1.2 * s] });
}
export function step(dt) {
  if (!me || !me.builds) return;
  let first = null; for (const t of having("first")) first = t.first; if (first === null) return;
  const now = time.now, since = now - first.lit;
  if (!laid) { laid = true; if (first.fire < 2 && first.stage < 3 && all("tinder").length === 0) stands(); }
  if (first.fire === 0 && first.stage === 2) {
    let body = null; for (const t of having("avatar", "player", "at")) if (t.player === me) body = t;
    if ((body !== null && within(body.at) > ENTERS && body.at.z < 3.5) || now - first.since > COMES) { first.fire = 1; first.lit = now; for (const t of having("couch")) sound(WHOOMPH, t, { gain: 1.3 }); beat("fire"); return; }
  }
  // (a game asked for before the door, or a floor that has played: it has burned)
  if (first.fire < 2 && first.stage > 2) { first.fire = 2; first.lit = now - 60; for (const t of all("tinder")) destroy(t); return; }
  if (first.fire === 1) {
    FLAMES.forEach(([x, y, z, at], k) => { if (lit[k] === undefined && since > at) { lit[k] = true; spawn({ tinder: true, flame: true, passable: true, "fx/emit": { kind: "fireside", power: 1.5 }, at: [1, x, Y + y, z], rotation: [0, 0, 0], size: [0.75, 0.84, 0.4] }); } });
    if (light === null) {
      light = spawn({ tinder: true, passable: true, "light/lamp": { intensity: 0, range: 9 }, "sound/source": { name: "fire", gain: 2.4 }, color: [0.88, 0.13, 55], at: [1, -0.9, Y + 1.7, 1.5], size: [0.1, 0.1, 0.1] });
      spawn({ tinder: true, passable: true, "fx/emit": { kind: "smoulder", power: 1 }, at: [1, -0.9, Y + 1.3, 2.5], size: [0.5, 0.5, 0.5] });
    }
    const to = Math.min(1, since / 1.6) * (3.2 + 0.5 * Math.sin(now * 17) + 0.4 * Math.sin(now * 29 + 1)); if (light.light !== undefined) light.light.lamp.intensity = to;
    while (burnt < BURNT.length && since > BURNT[burnt][0]) { const c = BURNT[burnt++][1]; for (const t of all("tinder")) if (t.couch !== undefined || t.crate !== undefined) t.color = c; }
    if (since > OUT) {
      first.fire = 2; light = null; lit = []; const at = [1, COUCH[0], Y + 0.8, COUCH[1]]; sound(HISS, at, { gain: 1.4 });
      for (const t of all("tinder")) destroy(t);
      heaps(now); spawn({ passable: true, "fx/emit": { kind: "doused", power: 1 }, at: [1, -0.95, Y + 0.6, 2.3], size: [0.5, 0.5, 0.5], ends: now + 5 });
    }
  }
  if (first.fire === 2 && first.stage === 2 && since > OUT + SAYS) beat("ash");
  // (she sweeps it up: cast.js)
  if (first.fire === 2 && since > SWEPT) for (const t of all("ash")) { const n = t.size.x > 1.5 ? 3 : 1; if (since < SWEPT + 2) for (let k = 0; k < n; k++) spawn({ passable: true, "fx/emit": { kind: "swept", power: 1 }, at: [1, t.at.x + 0.7 * (k - (n - 1) / 2), Y + 0.1, t.at.z], size: [0.5, 0.5, 0.5], ends: now + 4 }); destroy(t); }
  // the wisps
  for (const w of having("wisp", "at", "rotation")) {
    const n = w.wisp.post & 1, on = first.fire === 0 && first.stage < 3, to = (on ? SEAT : HEARTH)[n], hop = on ? 1 : 0; if (w.wisp.hop !== hop) w.wisp.hop = hop;
    const dx = to[0] - w.at.x, dz = to[1] - w.at.z, far = Math.hypot(dx, dz), y = Y + (on ? 0.91 : 0.45); if (far < 0.01) continue;
    const k = near(dt, 2.6); w.at.x += dx * k; w.at.z += dz * k; w.at.y += (y + (far > 0.1 ? Math.min(0.5, far * 0.25) * Math.abs(Math.sin(far * 4)) : 0) - w.at.y) * near(dt, 12);
    w.rotation.y = far > 0.25 ? Math.atan2(-dx, -dz) : on ? 0 : Math.PI;
  }
}
