// floorgame.js: A TOOL. THE HOUSE PLAYS BACK: once the first thing Savi made is home (brought.js), the floor goes dark but for seven lit places, and a person jumps from one to the next. It
// is fifteen seconds; it asks nothing and cannot be lost. When it ends the world goes on to the arch (first.js: stage 3). Each device plays it for itself; the stage is the room's.
import { sound } from "lib/sound";
import { beat, told } from "./beats.js";
import { unseen } from "./brought.js";
import { style } from "./next.js";
// PLACES: east and south of each on the floor; PERIOD: the seconds it lasts; FADES: how long the dark takes to come and go
const PLACES = [[-3.5, 0.9], [-2.1, -1.7], [-0.9, -0.9], [0.4, -1.5], [1.0, 1.0], [-2.9, -0.5], [-0.6, -2.5]], Y = 6.03, PERIOD = 15;
// INSIDE: the room it is played in; READS: seconds behind their look at what was brought in, in which what she said of it is read; COMES: how long it waits for its player to be in the room and to look
const INSIDE = [-5.2, 3.3, -4.6, 3.6], READS = 9, COMES = 30;
let lit = [], dark = null, count = null, began = -1, asked = -1, looked = -1, done = false;
const made = (at, kind, size, color) => spawn({ [kind]: true, at: [1, ...at], size, color });
const tell = (text) => { if (count === null) count = spawn({ ask: true, text: "", at: [0, 0, 0, 0], size: [1, 1, 0], style: style(pointer.touch) }); count.text = text; };
function clear() { for (const t of lit) destroy(t.thing); lit = []; if (dark !== null) { destroy(dark); dark = null; } if (count !== null) { destroy(count); count = null; } }
// (it ends by its seconds, by its last place, or as they leave the room; one who is not in the room has none)
function ends(f) { clear(); done = true; sound("cdn/value.7cec5d720182ccfed0d52bcfbd6a393ed05836ad10d3d5caa9110158a8fe1b78.mp3", null, { gain: 0.9 }); f.first.stage = 3; f.first.since = time.now; beat(told("home") ? "floor" : "plays"); }
export function step(dt) {
  if (!me) return;
  let f = null; for (const t of having("first")) f = t; if (f === null) return;
  if (f.first.stage < 2) { if (began >= 0) clear(); done = false; began = -1; return; }
  if (done || f.first.stage !== 2) return;
  let body = null; for (const t of having("avatar", "player", "at")) if (t.player === me) body = t; if (body === null) return;
  const within = body.at.x > INSIDE[0] && body.at.x < INSIDE[1] && body.at.z > INSIDE[2] && body.at.z < INSIDE[3];
  if (began < 0) { if (!f.first.brought) { asked = looked = -1; return; } if (asked < 0) asked = time.now; if (looked < 0 && unseen() === null) looked = time.now; if (time.now - asked < COMES && !(within && looked >= 0 && time.now - looked > READS)) return; if (!within) { ends(f); return; } began = time.now; dark = made([-1.2, Y, -0.6], "darkfloor", [9, 1, 8], [0.02, 0.02, 280]); for (const [x, z] of PLACES) lit.push({ thing: made([x, Y + 0.02, z], "island", [1.2, 1, 1.2], [0.42, 0.17, 295]), on: false }); sound("cdn/value.bfa42a90b2fc4596af70c452449f3e33dd40c1833d72289b4c1205927f9a93fd.mp3", null, { gain: 0.8 }); }
  const t = time.now - began, on = (p) => Math.hypot(body.at.x - p[0], body.at.z - p[1]) < 0.62 && body.at.y < 7.35;
  let n = 0; PLACES.forEach((p, k) => { const s = lit[k]; if (!s.on && on(p)) { s.on = true; s.thing.color = [0.9, 0.17, 82]; sound("cdn/value.1016684e062472eb34de1a1d8714532d5a1a75e48a9964a6d578c80bc4980e84.mp3", s.thing, { gain: 0.9 }); } if (s.on) n++; });
  tell("step onto the lights" + (pointer.touch ? "\n" : "   ") + n + " / 7");
  if (t > PERIOD || n === 7 || !within) ends(f);
}
