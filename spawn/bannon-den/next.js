// next.js: A TOOL. THE ONE NEXT THING TO DO, shown to the one who lives here: a light where it is (mark.js), an arrow where the light is out of the picture, and one line at the top of the glass. ONE THING IS SAID AT A TIME:
// where Savi has just said it, the light and the arrow stand without the line, and the line comes only where nobody went (SLOW). It is gone as the night is over.
import { told } from "./beats.js";
import { unseen, asked } from "./brought.js";
import { seen } from "./stage.js";
import { column } from "./land/ground.js";
import { AT, before } from "./front.js";
import { way as leads, inside } from "./way.js";
import { STANDS } from "./lane.js";
// QUIET: seconds the path is left alone before it says to knock. SLOW: seconds behind what she said before it is said again. THERE: metres from a thing one is at it, PASSED: and from a place on the way to it (way.js, asked each AGAIN seconds). SAID: seconds behind the floor in which it is seen that it is over, AT_IT: and before the arch till it is said what is told her there. STRAY: metres from what is next that one has strayed: a light leads back from there. SIGN: metres of the gate in which its own sign is the one thing said, NAME: and of the arch that holds a game. ARCH, GATE: what they are walked to
const QUIET = 5, SLOW = 16, THERE = 2.4, PASSED = 0.5, STRAY = 16, AGAIN = 0.3, NEARER = 9, SAID = 6, AT_IT = 3, SIGN = 16, NAME = 12, DOOR = [AT[0], 7.9, AT[1]], IN = [before(-3.2)[0], 7.4, before(-3.2)[1]];
// GATE, ARCH: where the two arches stand, as they are put
const GATE = [-29, 12], ARCH = [-1.2, 8.2, 15.2];
const WAYS = ["↑", "↖", "←", "↙", "↓", "↘", "→", "↗"];
// (on a phone her words are read at the top of the glass, down to the rail of the key: this line stands under them, for where a game writes there she says nothing)
export const style = (touch) => `position:absolute; left:50%; top:${touch ? "32vh" : "13vh"}; transform:translateX(-50%); max-width:74vw; padding:1.4vmin 2.8vmin; border-radius:18px; background:rgba(20,12,8,.66); color:#ffe9c4; text-align:center; white-space:pre-line; font:600 ${touch ? "max(15px,4vmin)" : "max(15px,2.1vmin)"} sans-serif; pointer-events:none`;
// calm: seconds she has been at rest, long at first. door, arch, made: seconds since she said each of them, as this device was told it
let plate = null, said = "", mark = null, here = 0, calm = 99, state = "idle", door = 0, arch = 0, made = 0;
on("savi", (now) => { state = now ? now.state : "idle"; });
const wordless = () => { if (plate !== null) { destroy(plate); plate = null; said = ""; } }, markless = () => { if (mark !== null) { destroy(mark); mark = null; } };
// what is next: its words (none: she has just said it), where it is (east, up, south), and whether a light stands over it
function goal(f, body) {
  const savi = () => { for (const t of having("savi/her", "at", "size")) if (t.rotation !== undefined && t.size.y > 1) return [t.at.x, t.at.y + t.size.y + 0.35, t.at.z]; return null; }, ask = (what) => [pointer.touch ? `tap Savi and say ${what}` : `press Tab and tell Savi ${what}`, savi(), false], late = (is, words) => (is > SLOW ? words : "");
  if (f.stage === 0) return here > QUIET && Math.hypot(body.at.x - DOOR[0], body.at.z - DOOR[2]) > 3 ? ["knock on the door", DOOR, false] : null;
  // (they are asked who they are, then had in, then it burns: she says it all)
  if (f.stage === 1 || f.fire === 1) return null;
  if (f.fire === 0) return door > SLOW || Math.hypot(body.at.x - DOOR[0], body.at.z - DOOR[2]) > STRAY ? ["go on in", IN, false] : null;
  // (her question stands on the glass till they first talk to her, and says how; one whose first word was a game has its arch lit, lane.js)
  if (!f.brought && f.stage < 3) return (asked() && calm > 30) || (!asked() && inside(body.at.x, body.at.z) === 0 && Math.hypot(body.at.x - DOOR[0], body.at.z - DOOR[2]) > STRAY) ? ask("what to bring in first") : null;
  if (f.stage < 3) { const t = unseen(); return t === null ? null : [late(made, "go and see what Savi made"), [t.at.x, t.at.y + (t.size === undefined ? 0 : t.size.y / 2) + 0.45, t.at.z], true]; }
  let game = null; for (const t of having("gamedoor", "at")) if (t.portal && t.portal.game) game = t;
  const lane = ["go down the lane to the town square", [GATE[0], column(GATE[0], GATE[1]) + 2.7, GATE[1]], true];
  if (game === null) {
    if (time.now - f.since < SAID) return null;
    if (!told("arch")) return ["walk out to the arch", ARCH, true];
    // (one who has been at it has told no game yet: it says so wherever they stand, and where it is)
    const at = Math.hypot(body.at.x - ARCH[0], body.at.z - ARCH[2]) < STANDS;
    return arch > AT_IT ? [ask("any game")[0], at ? null : ARCH, !at] : null;
  }
  if (!told("into") && page.from === null && !told("square")) return [late(calm, "walk into your game, in the arch"), ARCH, true];
  // (one who stands before its arch is not sent off)
  return told("square") || Math.hypot(body.at.x - ARCH[0], body.at.z - ARCH[2]) < STANDS ? null : lane;
}
// round(b, goes, f): `goes`, or the place one goes to first on the way to it
let first = null, wants = null, led = null, askedAt = -9;
function round(b, goes, f) {
  const moved = wants === null || Math.hypot(wants[0] - goes[0], wants[2] - goes[2]) > 0.5; if (!moved && time.now - askedAt < AGAIN) return first === null ? goes : first;
  wants = goes; askedAt = time.now; const to = [goes[0], goes[2]], p = leads(b, to, f, led); led = p === to ? null : p; first = p === to ? null : [p[0], inside(p[0], p[1]) === 0 ? column(p[0], p[1]) + 1.9 : 7.8, p[1]]; return first === null ? goes : first;
}
export function step(dt) {
  if (!me || !me.builds || mainCamera === null) return;
  for (const g of having("lanegate", "arch", "at")) { GATE[0] = g.at.x; GATE[1] = g.at.z; break; } for (const a of having("gamedoor", "at")) { ARCH[0] = a.at.x; ARCH[1] = a.at.y + 0.75; ARCH[2] = a.at.z - 0.2; }
  let f = null, body = null; for (const t of having("first")) f = t.first; for (const t of having("avatar", "player", "at", "motion/move")) if (t.player === me) body = t;
  if (f === null || body === null) return;
  here += dt; calm = state === "idle" ? calm + dt : 0; if (f.stage >= 2) door += dt; if (told("arch")) arch += dt; made = unseen() === null ? 0 : made + dt;
  const is = seen() === null ? goal(f, body) : null, signed = Math.hypot(body.at.x - GATE[0], body.at.z - GATE[1]) < SIGN || (f.stage > 3 && Math.hypot(body.at.x - ARCH[0], body.at.z - ARCH[2]) < NAME); if (is === null) { wordless(); markless(); return; }
  const [line, goes, is2] = is, at = goes === null ? null : round(body.at, goes, f), there = at === goes ? THERE : PASSED, text = signed ? "" : line;
  // (one who has to go round to it, or has strayed from it, has a light to go by)
  const lit = is2 || (at !== null && (at !== goes || Math.hypot(at[0] - body.at.x, at[2] - body.at.z) > STRAY));
  let way = "";
  if (at !== null) {
    const dx = at[0] - mainCamera.at.x, dz = at[2] - mainCamera.at.z, off = Math.atan2(-dx, -dz) - mainCamera.rotation.y, k = ((Math.round(off / (Math.PI / 4)) % 8) + 8) % 8, far = Math.hypot(dx, dz) > there;
    // (a light that is in the picture says where it is by itself)
    const within = lit && Math.cos(off) > Math.cos(0.85 * Math.atan(Math.tan(mainCamera.camera / 2) * (canvas.width / canvas.height)));
    if (far && (text !== "" || !within)) way = WAYS[k];
  }
  // (a plate of Spawn's that lies where the line does is the one thing said: the line waits, the light stands. Her words and what she is at have places of their own, and she may be at it for minutes)
  const top = (pointer.touch ? 0.32 : 0.13) * canvas.height, over = (b) => b[2] > Math.max(120, 0.2 * canvas.width) && b[1] < top + 64 && b[1] + b[3] > top && b[0] < 0.8 * canvas.width && b[0] + b[2] > 0.2 * canvas.width;
  const spoken = canvas.cutouts.some(over), words = spoken ? "" : text === "" ? way : way === "" ? text : way + "  " + text;
  if (words === "") wordless();
  else if (plate === null) { plate = spawn({ ask: true, text: words, at: [0, 0, 0, 0], size: [1, 1, 0], style: style(pointer.touch) }); said = words; } else if (said !== words) { plate.text = words; said = words; }
  if (!lit || Math.hypot(at[0] - mainCamera.at.x, at[2] - mainCamera.at.z) < there) { markless(); return; }
  if (mark === null) mark = spawn({ mark: true, at: [1, ...at], rotation: [0, 0, 0], size: [0.34, 0.5, 0.34] });
  // (it is as large on the glass from afar as from NEARER metres)
  const large = Math.max(1, Math.hypot(at[0] - mainCamera.at.x, at[2] - mainCamera.at.z) / NEARER); if (Math.abs(mark.size.x - 0.34 * large) > 0.02 * large) { mark.size.x = mark.size.z = 0.34 * large; mark.size.y = 0.5 * large; }
  mark.at.x = at[0]; mark.at.y = at[1] + 0.25 * (large - 1) + 0.12 * Math.sin(time.now * 2.2); mark.at.z = at[2]; mark.rotation.y = time.now * 1.4;
}
