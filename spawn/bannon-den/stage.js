// stage.js: A TOOL. WHERE ONE SAYS WHO ONE IS. The first to come home is asked through the shut door, as they have knocked (Spawn's own plate): they step back under the lantern, the eye goes to the door's side
// and they see themselves whole, as they are written, at the room's own rate; as the plate goes the eye goes home, and the door is opened to them (begin.js). Later whoever rests by the coats inside the door may change who they are.
import { FI, TALL } from "lib/avatar/person";
import { shows, hides, answered } from "./asks.js";
import { beat, told, theirs } from "./beats.js";
import { AT, before } from "./front.js";
// STEP: where they stand before the front door, facing it and through it the back one, RACK: and before the coats by the back one, facing north. R: metres from it that are on it. HEARD: seconds from the knock to the asking. NAMED: seconds from the asking till the night goes on, of one who is asked nothing.
// RESTS: seconds by the coats before one is offered to change. TURNS: seconds the eye takes to go, and home. OVER: of their height to the crown, how much the eye keeps on the glass. FAR: metres it stands off at most
const STEP = before(4.4, 0.95), RACK = [-2.9, 1.7], L = Math.hypot(AT[0] - STEP[0], AT[1] - STEP[1]), DOORWARD = [(AT[0] - STEP[0]) / L, (AT[1] - STEP[1]) / L], NORTH = [0, -1];
const R = 1.1, HEARD = 1.5, NAMED = 1.2, RESTS = 1.4, TURNS = 0.8, OVER = 1.25, FAR = 3.9;
let made = null, asked = false, opens = false, sent = -1, stood = false, front = null, unseen = null, near = 0, kept = 2.2, rested = 0, way = NORTH;
const V = { k: 0, x: 0, y: 0, z: 0, up: 0, yaw: 0 };
const brings = () => { if (asked) return; asked = true; import("./making.js").then((m) => { made = m; }, () => { asked = false; }); };
// seen(): where the eye stands while somebody is being made here, and how far it has come (k); null: at home. standing(): the plate stands
export const seen = () => (near > 0 ? V : null), standing = () => !!made?.now;
// (a text's words in one order, so that the plate's and the card's text of one person are one, and half of one takes nothing off before what comes in its place)
const ordered = (v) => (Array.isArray(v) ? v.map(ordered) : v && typeof v === "object" ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, ordered(v[k])])) : v);
const whole = (text, half) => { try { const P = JSON.parse(text); if (half && !P.also?.length) delete P.hide; return JSON.stringify(ordered(P)); } catch { return ""; } };
export function step(dt) {
  if (!me) return;
  let f = null; for (const t of having("first")) f = t.first;
  let body = null; for (const t of having("avatar", "player", "at", "rotation", "motion/move")) if (t.player === me) body = t;
  if (f === null || body === null) return;
  const plate = made?.now ?? null, mine = me.builds === true, was = !mine || told("who");
  // the first time: Spawn asks as they have knocked, or says that it has nothing to ask. The step waits for its word, whenever it comes
  if (f.stage === 1 && !was && sent < 0 && time.now - f.since > HEARD) { sent = time.now; brings(); }
  if (plate) stood = true;
  if (sent >= 0 && !was && (stood ? !plate : (me.person || made?.now === null) && time.now - sent > NAMED)) beat("who");
  // and after, whoever rests by the coats: while the night has a next thing for them it is the one that is said
  const by = f.stage >= 2 && Math.hypot(body.at.x - RACK[0], body.at.z - RACK[1]) < R;
  rested = by && was && !plate && (!mine || told("arch") || theirs()) ? rested + dt : 0;
  if (rested > RESTS) { const is = me.person ? "Change who you are" : "Say who you are"; shows("E   " + is, is, "who"); } else hides("who");
  if (rested > RESTS && answered(me, "who")) { hides("who"); rested = -4; brings(); opens = true; }
  // (the plate is asked for once this text hears who its player is, making.js: Spawn takes a game that has not asked to hear it for one where nobody is made, and its player out of it to its own)
  if (opens && made !== null) { opens = false; open("spawn:avatar"); }
  near = Math.min(1, Math.max(0, near + (plate ? dt : -dt) / TURNS));
  if (near === 0) { if (front !== null) { destroy(front); front = null; } if (unseen !== null) { destroy(unseen); unseen = null; } return; }
  if (front === null) { front = spawn({ who: true, avatar: {}, player: me, passable: true, at: [1, body.at.x, body.at.y, body.at.z], rotation: [0, 0, 0], size: [0.6, 1.8, 0.6] }); unseen = standin(body, "none"); }
  if (plate) {
    const text = whole(plate.person, plate.written); if (text !== "" && front.avatar.person !== text) front.avatar.person = text;
    // (they come to its middle and face the way the eye is)
    way = was ? NORTH : DOORWARD; const at = was ? RACK : STEP, k = 1 - Math.exp(-dt * 5), to = Math.atan2(-way[0], -way[1]); body.at.x += (at[0] - body.at.x) * k; body.at.z += (at[1] - body.at.z) * k;
    for (const h of having("hand", "player")) if (h.player === me) { const go = h.hand.look.turn - to; h.hand.look.turn -= Math.atan2(Math.sin(go), Math.cos(go)) * k; h.hand.look.tilt -= h.hand.look.tilt * k; }
  }
  front.at.x = body.at.x; front.at.y = body.at.y; front.at.z = body.at.z; front.rotation.y = Math.atan2(-way[0], -way[1]);
  // THE EYE holds them whole in the glass that is seen over the plate: the crown near its top, the feet at the plate's edge
  const face = front.avatar.face, crown = face === undefined ? 0 : ((face[FI.headY] + face[FI.headS] / 8) * front.size.y) / TALL; if (crown > 0) kept += (crown * OVER - kept) * Math.min(1, 4 * dt);
  const fov = canvas.height > canvas.width ? 1.35 : 1.15, view = Math.tan(fov / 2), foot = plate ? plate.foot : 0.45, top = Math.atan((0.92 - 2 * (plate ? plate.top : 0)) * view), low = Math.atan((2 * foot - 0.95) * view), wide = Math.max(0.2, Math.tan(top - low)), high = 0.64 * kept;
  const far = Math.min(FAR, Math.max((kept + Math.sqrt(kept * kept + 4 * wide * wide * (kept - high) * high)) / (2 * wide), (0.6 * canvas.height) / (canvas.width * view))), side = 0.3 * Math.sin(time.now * 0.5);
  V.k = near * near * (3 - 2 * near); const dx = way[0] * far - way[1] * side, dz = way[1] * far + way[0] * side; V.x = body.at.x + dx; V.y = body.at.y - 0.9 + high; V.z = body.at.z + dz; V.up = Math.atan((kept - high) / far) - top; V.yaw = Math.atan2(dx, dz);
}
