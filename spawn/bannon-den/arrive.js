// arrive.js: A TOOL. WHO COMES HOME BY THE LAST DOOR OF THE SQUARE, in the palm under its island, comes in by the front door: it is the same door. While one looks in from over there, and until one who came has gone
// on into the house or been a while in it, the front door stands open and is that doorway; before the first knock it is shut, and the doorway is on the path before it.
// (a doorway's letters may end in a word: of two between two games, one comes out at the one of the same word)
import { SQUARE } from "./lane.js";
import { LOOKS, isFront } from "./front.js";
const FRONT = SQUARE + "#front", SIZE = [1.37, 2.5, 0.3], IN = [1, -6.704, 7.25, -3.275], PATH = [1, -6.63, 7.2, -11], INTURN = LOOKS + Math.PI, PATHTURN = Math.PI, GONE = 8;
// IN, PATH: the doorway in the front door's opening, and on the path before it; INTURN, PATHTURN: their backs are to the house
// LASTS: seconds the doorway stands on after the last look: between a look and the step through it no page says either. SETS: how long who came is set down here, whatever else sets a comer down. CLEAR: metres in that the leaf does not sweep. BACK: how long one who came may turn round and go back by the same door
const LASTS = 3, SETS = 0.4, CLEAR = 1.75, BACK = 45;
let way = null, path = false, came = 0, until = -1, sets = -1, by = false;
const front = (of) => !!of && of.way([SQUARE, FRONT]) === FRONT;
export function step(dt) {
  let first = 1; for (const t of having("first")) first = t.first.stage;
  const from = page.from, seen = front(page.seen), before = first === 0;
  if (from !== null && from.n !== came) { came = from.n; by = front(from); if (by) { sets = time.now + SETS; if (way === null) path = before; } }
  if (by && time.now > sets) for (const b of having("avatar", "player", "at")) if (b.player === me && way !== null && (time.now > sets + BACK || Math.hypot(b.at.x - way.at.x, b.at.z - way.at.z) > GONE)) { by = false; until = time.now; }
  if (by || seen) until = time.now + LASTS;
  if (way !== null && (time.now >= until || (seen && path !== before))) { destroy(way); way = null; }
  if ((by || seen) && way === null) { if (!by) path = before; way = spawn({ "portal/game": FRONT, homeway: true, passable: true, at: path ? PATH : IN, size: SIZE, rotation: [0, path ? PATHTURN : INTURN, 0] }); }
  // (they stand as far past it as they had gone, and the way they went is the way they look)
  if (by && time.now < sets) {
    const P = path ? PATH : IN, t = path ? PATHTURN : INTURN, c = Math.cos(t), n = Math.sin(t), [beside, , beyond, turn] = from.by, a = Math.max(-0.12, Math.min(0.12, beside)), far = (beyond > 0 ? 1 : -1) * Math.max(path ? 0.6 : CLEAR, Math.min(2, Math.abs(beyond))), x = P[1] + a * c + far * n, z = P[3] - a * n + far * c;
    for (const b of having("avatar", "player", "at")) if (b.player === me && Math.hypot(b.at.x - x, b.at.z - z) > 0.3) b.at = [1, x, P[2] - 0.3, z];
    for (const h of having("hand", "player")) if (h.player === me) { h.hand.look.turn = t + turn; h.hand.look.tilt = 0; }
  }
  // (and its leaf is open: it opened as they knocked, over there)
  if ((seen || (by && time.now < sets)) && way !== null && !path) for (const d of having("door", "at", "rotation")) if (isFront(d)) { const go = d.door.swing - d.door.wide - d.rotation.y; if (Math.abs(go) > 0.002) d.rotation.y += seen ? go * (1 - Math.exp(-dt * 6)) : go; }
}
