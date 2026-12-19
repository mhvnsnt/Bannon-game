// lane.js: A TOOL. THE LANE TO THE SQUARE: two lanterns from the side of the house down to a gate that says where it goes. It stands from the first, and whoever comes by it goes through: no game has to be made for it, nor anybody to have been met.
// The first game is made when the arch's opening holds a portal to it (the game that Savi made).
import { column, houseD } from "./land/ground.js";
import { beat, told } from "./beats.js";
import { HOUSE } from "./front.js";
// STANDS: metres before the arch that is at it, INTO: that is a step into the game it holds; GATE: before the square's gate, LANE: and by it. TALL: its doorway's middle over the ground
// OPEN: metres of the gate within which its doorway is there for whoever is out of doors, and NIGH: before the door was opened to them. The square is a giant: it is not brought while the den itself is, nor for one who sits in the house
export const STANDS = 4.2;
const GATE = 1.6, LANE = 14, TALL = 1.55, OPEN = 34, NIGH = 20, INTO = 1.1;
// SQUARE: the square's own address as it reads now: one who comes from it is set down at the doorway that names it, and an address it had before names it no more
export const SQUARE = "@squaresrc/town-square";
// TURNS: seconds a walker who comes by the gate is turned to look at the house
// HOME: where on the lane one who comes home from the square by the house is set down, YARD: and before the arch one who comes home from their game; SETS: seconds of this device's own, from when their body is here, they are set there, whatever else sets a comer down
const HOME = [-23.2, 9.85], YARD = [-1.0, 12.3], SETS = 0.4, TURNS = 0.9;
// (a game's own name is longer than a place's, and read from nearer: an upright phone holds it)
const sized = (px) => `padding:8px 18px;border-radius:10px;background-color:rgba(24,14,8,0.78);color:#ffe9c4;font:700 ${px}px sans-serif;letter-spacing:0.08em;white-space:pre;text-align:center`, SIGN = sized(34), NAMED = sized(21);
// (over an arch that is lit and holds nothing yet)
const ANY = "TELL SAVI ANY GAME";
// FORTH: metres before an arch's middle its doorway stands, clear of the wall behind it. VEIL: metres before a doorway its light stands
const VEIL = 0.17, FORTH = 0.2, POST = 0.42, OPENS = 60;
// AN ARCH AND ALL THAT STANDS IN IT ARE ONE TO WHOEVER MOVES IT: each part lies by its arch, metres before its middle and over it, and turned as it is, wherever the arch is put.
// THE GATE AND THE GAME'S ARCH ARE THE FIRST OF THEIR KIND, the ones the den came with: a copy its builder makes is an arch and no more, and takes no sign, doorway or part from them
const turnOf = (a) => (a.rotation === undefined ? 0 : a.rotation.y), beforeOf = (a, m) => [a.at.x - Math.sin(turnOf(a)) * m, a.at.z - Math.cos(turnOf(a)) * m];
function lies(t, a, forth, y, turn) { const [x, z] = beforeOf(a, forth), go = turn - turnOf(t); if (Math.abs(t.at.x - x) > 0.01 || Math.abs(t.at.z - z) > 0.01) { t.at.x = x; t.at.z = z; } if (Math.abs(t.at.y - y) > 0.04) t.at.y = y; if (t.rotation !== undefined && Math.abs(Math.atan2(Math.sin(go), Math.cos(go))) > 0.01) t.rotation.y = turn; }
let way = null, sign = null, came = 0, sets = 0, turns = 0, home = HOME, veils = [null, null], names = null, held = null, heldAt = 0;
// veil(k, on, at, turn, size): the light of an opening that holds a world which is not seen in it yet. It is this device's own (archveil.js): whether a world is seen there is each device's
const veil = (k, on, a, up, turn, size) => { const t = veils[k]; if (!on) { if (t !== null) { destroy(t); veils[k] = null; } return; } if (t !== null) return void lies(t, a, FORTH + VEIL, up, turn); const [x, z] = beforeOf(a, FORTH + VEIL); veils[k] = spawn({ archveil: true, at: [1, x, up, z], rotation: [0, turn, 0], size }); };
// over(t, x, y, z): a name stands over its arch
const over_ = (t, x, y, z) => { if (Math.abs(t.at.x - x) > 0.01 || Math.abs(t.at.y - y) > 0.04 || Math.abs(t.at.z - z) > 0.01) { t.at.x = x; t.at.y = y; t.at.z = z; } };
// nameOf(address): the name its maker gave it, as it is now (`page.sees`: the game of the doorway they are nearest, once it shows there), and till that is read its address's own words.
// A doorway whose name was read has shown its game once: the word under its name is "Savi is opening it" only before that, however far its person stands.
// came0: the step is this page's first whole one (what the arch holds then, it held before they came)
let known = null, came0 = true;
const nameOf = (address, here) => { if (here && typeof page.sees === "string") known = [`${address}`, page.sees]; return `${known !== null && known[0] === `${address}` ? known[1] : `${address}`.split("/").pop().split("#")[0].replace(/-/g, " ")}`.toUpperCase(); };
export function step(dt) {
  let f = null, gate = null, body = null; for (const t of having("first")) f = t; for (const g of having("lanegate", "arch", "at")) if (gate === null) gate = g; if (f === null || gate === null) return;
  if (me) for (const b of having("avatar", "player", "at")) if (b.player === me) body = b;
  let holds = false, game = null, opening = null; for (const t of having("gamedoor", "at")) { opening = t; if (t.portal && t.portal.game) { holds = true; game = t; } }
  // (how long the arch has held a game: its maker is told it opens only as it does, and a game that stood in it when they came is open)
  if (game !== held) { held = game; heldAt = came0 && game !== null ? -Infinity : time.now; } came0 = false;
  // (one who asks for a game before anything was brought in has the arch all the same)
  if (f.first.stage < 4 && f.first.stage > 1 && holds) { f.first.stage = 4; f.first.since = time.now; beat("game"); }
  // (its sparks rise till the game itself is seen in it, the gate's till the square is)
  for (const s of having("archsparks", "fx/emit")) { const of = s.lanegate === undefined ? holds : way !== null; if (of && page.sees && s.fx.emit.power > 0) s.fx.emit.power = 0; }
  const ground = column(gate.at.x, gate.at.z), far = body === null ? Infinity : Math.hypot(body.at.x - gate.at.x, body.at.z - gate.at.z);
  if (body !== null) {
    if (f.first.stage >= 3) for (const d of having("gamedoor", "at")) { const off = Math.hypot(body.at.x - d.at.x, body.at.z - d.at.z); if (off < STANDS) beat("arch"); if (off < INTO && holds) beat("into"); }
    if (far < LANE) beat("lane"); if (way !== null && far < GATE) beat("square");
  }
  const turned = turnOf(gate) + Math.PI; for (const t of having("lanegate", "at")) { const y = ground + t.lanegate.up; if (t === gate) { if (Math.abs(t.at.y - y) > 0.04) t.at.y = y; } else if (t.arch === undefined) lies(t, gate, t.archback ? -0.5 : t.archsparks ? 0 : FORTH, y, turned); }
  // (the arch at the end of the path stands where it was put, and so does what it holds)
  let arch = null; for (const a of having("arch", "at")) if (a.lanegate === undefined && arch === null) arch = a;
  if (arch !== null) { const turn = turnOf(arch); for (const t of having("gamedoor", "at")) lies(t, arch, FORTH, arch.at.y - 0.6, turn); for (const t of having("archback", "at")) if (t.lanegate === undefined) lies(t, arch, -0.5, arch.at.y - 0.795, turn); for (const t of having("archsparks", "at")) if (t.lanegate === undefined) lies(t, arch, 0, arch.at.y - 0.65, turn); for (const t of having("archglow", "at")) lies(t, arch, 1, arch.at.y + 0.55, turn); }
  // (a lantern stands on the land where its post does: POST from its middle, to the other side than its arm)
  for (const t of having("lanelight", "at")) { const a = turnOf(t), p = t.lantern ? POST : 0, y = column(t.at.x - p * Math.cos(a), t.at.z + p * Math.sin(a)) + t.lanelight.up; if (Math.abs(t.at.y - y) > 0.04) t.at.y = y; }
  // (what an arch holds is come to from before it: its back is a wall)
  // (`page.sees` is of the doorway they are nearest)
  let near = null, least = Infinity; if (body !== null) for (const t of having("portal/game", "at")) { const d = Math.hypot(body.at.x - t.at.x, body.at.y - t.at.y, body.at.z - t.at.z); if (d < least) { least = d; near = t; } }
  const shown = (t) => page.sees && near === t, seen = shown(game), over = opening !== null && body !== null && Math.abs(body.at.z - opening.at.z) < 26;
  if (me && arch !== null) veil(0, holds && !seen, arch, arch.at.y - 0.6, turnOf(arch), [2.4, 3.1, 1]);
  if (me && me.builds) {
    const word = game === null ? (f.first.stage >= 3 ? ANY : "") : nameOf(game.portal.game, near === game) + (seen ? "" : (time.now - heldAt < OPENS && !(known !== null && known[0] === `${game.portal.game}`) ? "\nSavi is opening it" : "\nwalk in")); if (word === "" || !over) { if (names !== null) { destroy(names); names = null; } } else if (names === null) names = spawn({ ask: true, text: word, style: NAMED, at: [1, opening.at.x, opening.at.y + 3.2, opening.at.z] }); else { if (names.text !== word) names.text = word; over_(names, opening.at.x, opening.at.y + 3.2, opening.at.z); }
  }
  if (me) veil(1, way !== null && !shown(way) && far < OPEN, gate, ground + TALL, turned, [2.4, 3.1, 1]);
  // (a veil laid while the light was the room's stands there for everyone and for good: a builder's page ends each that is not its own)
  if (me && me.builds) for (const t of having("archveil", "at")) if (t !== veils[0] && t !== veils[1]) destroy(t);
  // (A doorway keeps a walker's heading by its own turn: out of the den they come into the square, and home they face the house)
  const out = body !== null && houseD(body.at.x, body.at.z) > 0, reach = (f.first.stage < 2 ? NIGH : OPEN) + (way === null ? 0 : 4);
  // (one who comes home and has not knocked is not set out by this doorway: they stand where they stood, before the door)
  const opens = (page.from !== null && !(page.from.home && f.first.stage < 2)) || told("into") || (page.seen && page.seen.way([SQUARE]) === SQUARE) || (out && far < reach);
  if (!opens && way !== null) { destroy(way); way = null; }
  if (sign === null) sign = spawn({ ask: true, text: "THE TOWN SQUARE", style: SIGN, at: [1, gate.at.x, ground + 4.9, gate.at.z] }); else over_(sign, gate.at.x, ground + 4.9, gate.at.z);
  if (opens && way === null) way = spawn({ lanegate: { up: TALL }, "portal/game": SQUARE, homeway: true, passable: true, at: [1, beforeOf(gate, FORTH)[0], ground + TALL, beforeOf(gate, FORTH)[1]], rotation: [0, turned, 0], size: [2.4, 3.1, 0.3] });
  // (A WALKER GOES ON AS THEY WENT; ONE WHO COMES BY THE HOUSE WENT NO WAY (`by`: beyond the gate's middle by nothing), and stood in the gate with the square before them: their next step was back into it. They stand on the lane, clear of it, and look at the house)
  const from = page.from;
  if (from !== null && from.n !== came && (way !== null || holds)) {
    came = from.n; const games = []; for (const t of having("gamedoor")) if (t.portal && t.portal.game) games.push(t.portal.game);
    home = from.way([SQUARE]) === SQUARE ? HOME : YARD; sets = from.by[2] === 0 && (home === HOME || from.way(games)) ? SETS : 0; turns = home === HOME && sets === 0 && (body === null || far < LANE) ? TURNS : 0;
  }
  if (turns > 0 && body !== null) {
    turns -= dt; const to = Math.atan2(body.at.x - HOUSE[0], body.at.z - HOUSE[1]), k = 1 - Math.exp(-dt * 6);
    for (const h of having("hand", "player")) if (h.player === me) { const go = h.hand.look.turn - to; h.hand.look.turn -= Math.atan2(Math.sin(go), Math.cos(go)) * k; }
  }
  if (sets > 0) {
    const turn = Math.atan2(home[0] - HOUSE[0], home[1] - HOUSE[1]);
    if (body !== null) { sets -= dt; if (Math.hypot(body.at.x - home[0], body.at.z - home[1]) > 0.9) body.at = [1, home[0], column(home[0], home[1]) + 0.95, home[1]]; }
    for (const h of having("hand", "player")) if (h.player === me) { h.hand.look.turn = turn; h.hand.look.tilt = 0; }
  }
}
