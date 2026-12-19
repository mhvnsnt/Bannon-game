// begin.js: A TOOL. THE DOORSTEP: the first one to come home stands on the path at dusk, before a shut door, and hears a radio in the house. They knock; somebody within asks who it is (stage.js);
// they say, and Savi opens (cast.js has her there), and the light falls on them. What is done is kept on the world's own thing (first.js), so a second visit is never on the step again.
import { sound } from "lib/sound";
import { shows, hides, answered } from "./asks.js";
import { beat, told } from "./beats.js";
import { isFront } from "./front.js";
// NEAR: metres of the door within which a knock can be given. OPENS: seconds one stands there to a knock where they have given none. KNOWN: seconds from their word of who they are to the latch.
// ALONE: seconds behind a knock a guest opens it themselves: whose house it is has gone
const NEAR = 3.6, OPENS = 14, KNOWN = 0.5, ALONE = 180;
const KNOCK = "cdn/value.36a2ef43b0d82d9723a5866adb5fcd2cb38688691a85cca67b3171b073f6d504.mp3", LATCH = "cdn/value.df67bd005c4fbf1a708fa40676c1f14c908373353034dff2665f08481cf6e9a7.mp3";
// LIGHTS: seconds the arch takes to light, HELD: and is its light's to say
const LIGHTS = 2.4, HELD = 4;
let here = 0, known = 0, plays = false, done = false, lit = -1;
// (the arch lights when the floor has played, floorgame.js says it, stage 3; and for a game it holds, however little of the night was walked. -> the seconds since)
function archLights(f) {
  let holds = false; for (const t of having("gamedoor")) if (t.portal && t.portal.game) holds = true;
  if (f.stage < 3 && !holds) return 0;
  if (lit < 0) lit = f.stage >= 3 ? f.since : time.now;
  const on = time.now - lit, t = Math.min(1, on / LIGHTS), e = t * t * (3 - 2 * t); if (on > HELD) return on;
  for (const g of having("archglow", "light/lamp")) if (Math.abs(g.light.lamp.intensity - 2.8 * e) > 0.02) g.light.lamp.intensity = 2.8 * e;
  for (const s of having("archsparks", "fx/emit")) if (s.lanegate === undefined && Math.abs(s.fx.emit.power - e) > 0.02) s.fx.emit.power = e;
  return on;
}
export function step(dt) {
  if (!me || done) return;
  let f = null; for (const t of having("first")) f = t.first;
  let body = null; for (const t of having("avatar", "player", "at")) if (t.player === me) body = t;
  if (f === null) return;
  // (the front one is shut till they are let in; no other opens before it, and the back one, where the couch stands, not till that has burned)
  let door = null; for (const d of having("door", "at")) { if (isFront(d)) door = d; const shut = f.stage < 2 || (d.at.z > 3 && d.at.x > -3 && f.fire < 2 && f.stage < 3); if (d.door.shut !== shut) d.door.shut = shut; }
  const on = archLights(f);
  if (body === null || door === null) return;
  // (the radio plays as they come, and is theirs to turn off)
  if (!plays && me.builds) { plays = true; if (f.stage === 0) for (const r of having("radio/set")) if (!r.radio.set.on) r.radio.set.on = true; }
  if (f.stage === 0) {
    const near = Math.hypot(body.at.x - door.at.x, body.at.z - door.at.z) < NEAR;
    here = near ? here + dt : 0;
    if (near && here > 0.2) shows("E   Knock", "Knock", "knock"); else hides("knock");
    if ((near && answered(me, "knock")) || here > OPENS) { hides("knock"); sound(KNOCK, door, { gain: 1 }); f.stage = 1; f.since = time.now; beat("knock"); }
    return;
  }
  hides("knock");
  // (it is told as they have said who they are: her word for it is on its way as the latch lifts)
  if (f.stage === 1) { const is = told("who"); if (is) beat("door"); known = is ? known + dt : 0; if (known > KNOWN || (!me.builds && time.now - f.since > ALONE)) { sound(LATCH, door, { gain: 1 }); f.stage = 2; f.since = time.now; beat("door"); } }
  if (f.stage >= 2 && door.door.held !== (f.stage === 2 && f.fire < 2)) door.door.held = !door.door.held;
  for (const g of having("doorglow", "light/lamp")) { const t = f.stage >= 2 ? Math.min(1, (time.now - f.since) / 0.9) : 0, to = 3.4 * t * (2 - t); if (Math.abs(g.light.lamp.intensity - to) > 0.02) g.light.lamp.intensity = to; }
  if (f.stage >= 3 && on > HELD) done = true;
}
