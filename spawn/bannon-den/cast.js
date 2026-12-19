// cast.js: A TOOL. WHERE SAVI IS ON THE FIRST NIGHT, beat by beat, and what she does there (savi/post.js). She dances before the great window as they come up from the lake, walks to the front door at their knock and asks who it is,
// opens it to them, goes ahead of them into the room, goes to what the wisps set alight and puts it out, and turns to them. Each place is said as its beat begins, and lib/savi walks her there. From the night's end on she is about her own business; so she is from the moment they ask her for something.
import { told } from "./beats.js";
import { asked } from "./brought.js";
import { AT, LOOKS, before, within } from "./front.js";
import { SWEPT } from "./fire.js";
// (a place: east, south, the way she faces, what she plays)
const at = (x, z, turn, does) => ({ x, y: 6, z, turn, does }), to = (x, z, tx, tz) => Math.atan2(x - tx, z - tz);
// BURNS: the couch. DOORSIDE: within, on the side the leaf does not swing to. LEADS: in the room, ahead of who comes in
const BURNS = [-0.95, 2.4], DOORSIDE = before(-1.7, -0.38), LEADS = [-3.1, -0.4];
const DANCES = at(-1.2, -2.3, 0, "Groove"), LISTENS = at(DOORSIDE[0], DOORSIDE[1], LOOKS, "Peek"), OPENS = at(DOORSIDE[0], DOORSIDE[1], LOOKS, "Waves"), IN = at(LEADS[0], LEADS[1], to(LEADS[0], LEADS[1], AT[0], AT[1]), "Curtsy");
const SEES = at(LEADS[0], LEADS[1], to(LEADS[0], LEADS[1], BURNS[0], BURNS[1]), "Startle"), OOPS = at(LEADS[0], LEADS[1], to(LEADS[0], LEADS[1], BURNS[0], BURNS[1]), "Oops");
// SETS: metres before the door at which she sets off ahead of them. STARTLED, RUNS: seconds of the fire till she says oops, and till she goes to it. AFTER: seconds behind her question she is herself again
// BEFORE, BESIDE: metres ahead of them the way they look, and to its left, that she puts it out from and turns to them: in their picture, wherever they look, an upright phone's too
const SETS = 3, STARTLED = 1.1, RUNS = 2.9, AFTER = 8, BEFORE = 2.5, BESIDE = 0.42;
let douses = null, tells = null, sweeps = null, over = 0, made = false;
function by(body, does, turns) {
  const yaw = mainCamera === null ? to(body.at.x, body.at.z, BURNS[0], BURNS[1]) : mainCamera.rotation.y, ux = -Math.sin(yaw), uz = -Math.cos(yaw), clear = (a) => [Math.max(-4.6, Math.min(1.4, body.at.x + ux * a + uz * BESIDE)), Math.max(-2.4, Math.min(1.5, body.at.z + uz * a - ux * BESIDE))];
  // (one who looks at a wall has her between them and the couch)
  let [x, z] = clear(BEFORE); if (Math.hypot(x - body.at.x, z - body.at.z) < 1.3) { const l = Math.hypot(BURNS[0] - body.at.x, BURNS[1] - body.at.z) || 1, a = Math.max(1.2, Math.min(BEFORE, l - 1.5)) / l; x = body.at.x + (BURNS[0] - body.at.x) * a; z = body.at.z + (BURNS[1] - body.at.z) * a; }
  return at(x, z, turns ? to(x, z, body.at.x, body.at.z) : to(x, z, BURNS[0], BURNS[1]), does);
}
// (made: the night has her no more. is: where she is said to be; heard: who hears of it)
let is = null, heard = null;
export const place = () => is, hears = (f) => { heard = f; };
export function step() {
  if (!me || !me.builds || made) return;
  const p = post(); if (p === is) return;
  is = p; if (heard !== null) heard();
}
function post() {
  let f = null, body = null; for (const t of having("first")) f = t.first; for (const t of having("avatar", "player", "at")) if (t.player === me) body = t;
  if (f === null || body === null) return null;
  if (f.stage > 2 || asked() || told("home")) { made = true; return null; }
  if (f.stage === 0) return DANCES;
  if (f.stage === 1) return LISTENS;
  if (f.fire === 0) return within(body.at) > -SETS ? IN : OPENS;
  const s = time.now - f.lit;
  if (f.fire === 1) return s < STARTLED ? SEES : s < RUNS ? OOPS : (douses ??= by(body, "Spell", false));
  if (tells === null) { tells = by(body, "Shrug", true); over = time.now; }
  if (told("ash") && time.now - over > AFTER) { made = true; return null; }
  // (and sweeps up what is left as she asks)
  if (s > SWEPT - 0.7 && s < SWEPT + 0.9) return (sweeps ??= at(tells.x, tells.z, to(tells.x, tells.z, BURNS[0], BURNS[1]), "Spell"));
  return tells;
}
