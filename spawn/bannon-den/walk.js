// walk.js: A TOOL. Each player's person goes where their hand says; the view is from their own eyes, or from before them as they say who they are (stage.js).
import { move } from "lib/motion/move";
import { column, houseD } from "./land/ground.js";
import { seen, standing } from "./stage.js";
import { HOUSE } from "./front.js";
// EASE: how quickly a pace is taken up and let go, a second. LEAP: meters a second a jump begins at; HEAVY: what a fall gains over the world's own. A jump asked EARLY seconds before the
// feet are down, or LATE seconds behind a ledge, is a jump.
const JOG = 3, RUN = 5.6, EYE = 0.77, AHEAD = 0.17, EASE = 12, LEAP = 5.2, HEAVY = 4.2, EARLY = 0.14, LATE = 0.1, START = [-2.9, 7, 1.8], PATH = [-8.2, 7, -11.2], HOUSEWARD = -2.95;
// least(x, z): the floor, the porch or the ground of that place. A floor is solid once it is made, and a person can be there before it is: nobody is ever under one
const least = (x, z) => (houseD(x, z) < 0 || (x > -1.95 && x < 3.3 && z > 3.5 && z < 6.85) ? 5.98 : column(x, z));
let come = false, goX = 0, goZ = 0, asked = -9, stood = -9, eyeY = 0;
let eye = null, padded = false;
export function step(dt) {
  if (!me) return;
  let hand = null, body = null;
  for (const t of having("hand", "player")) if (t.player === me) hand = t;
  for (const t of having("avatar", "player", "at", "rotation", "motion/move")) if (t.player === me) body = t;
  if (hand === null || body === null) return;
  const h = hand.hand, m = body.motion.move;
  if ((body.at.x === 0 && body.at.z === 0) || body.at.y < -6) { let on = false; for (const t of having("first")) on = t.first.stage === 0; const P = on ? PATH : START, w = on ? HOUSEWARD : -0.3; body.at = [1, P[0], P[1], P[2]]; body.rotation.y = w; h.look.turn = w; h.look.tilt = on ? 0.06 : -0.05; }
  // (one who comes home, by a reload or a return, to where they stood: out of doors they look at the house, and within it as they looked as they left. Who comes by a doorway has their heading by its own turn: lane.js, arrive.js)
  else if (!come && page.from === null) { const out = houseD(body.at.x, body.at.z) > 0; if (out || h.look.turn === 0) { h.look.turn = out ? Math.atan2(body.at.x - HOUSE[0], body.at.z - HOUSE[1]) : body.rotation.y; h.look.tilt = 0; } }
  come = true;
  if (pointer.touch && !padded) { padded = true; spawn({ pad: true, text: "JUMP", at: [0, 0, 0, 0], size: [1, 1, 0], style: "position:absolute; right:calc(env(safe-area-inset-right) + 8vmin); bottom:calc(env(safe-area-inset-bottom) + 14vmin); width:22vmin; height:22vmin; display:flex; align-items:center; justify-content:center; border-radius:50%; background:rgba(255,255,255,.22); color:#fff; font:700 4vmin sans-serif", press: {} }); }
  let jump = h.jump.pressed; for (const p of having("pad")) if (p.press && p.press.pressed) jump = 1;
  if (h.look.tilt < -1.3) h.look.tilt = -1.3; else if (h.look.tilt > 1.2) h.look.tilt = 1.2;
  const turn = h.look.turn, tilt = h.look.tilt, sin = Math.sin(turn), cos = Math.cos(turn), top = h.run.held ? RUN : JOG;
  const ease = 1 - Math.exp(-dt * EASE), toX = (h.move.right * cos - h.move.forward * sin) * top, toZ = (-h.move.right * sin - h.move.forward * cos) * top, stands = standing(); goX = stands ? 0 : goX + (toX - goX) * ease; goZ = stands ? 0 : goZ + (toZ - goZ) * ease; if (!stands && Math.hypot(toX - goX, toZ - goZ) < 0.02) { goX = toX; goZ = toZ; }
  const wx = Math.fround(goX), wz = Math.fround(goZ);
  if (m.x !== wx) m.x = wx; if (m.z !== wz) m.z = wz; if (m.y !== 0) m.y = 0;
  if (jump) asked = time.now; if (!m.airborne) stood = time.now;
  if (time.now - asked < EARLY && time.now - stood < LATE) { m.vy = LEAP; asked = stood = -9; } else if (m.airborne) m.vy -= HEAVY * dt;
  move(body, dt);
  const half = body.size ? body.size.y / 2 : 0.9, low = least(body.at.x, body.at.z); if (body.at.y - half < low - 0.25) { body.at.y = low + half; if (m.vy < 0) m.vy = 0; }
  if (body.rotation.y !== turn) body.rotation.y = turn;
  // a door near a player stands open, and shuts behind them
  for (const d of having("door", "at", "rotation")) { const near = !d.door.shut && (d.door.held || Math.hypot(body.at.x - d.at.x, body.at.z - d.at.z) < 3.0) ? 1 : 0; if (d.door.open !== near) d.door.open = near; const to = d.door.swing - near * d.door.wide, go = to - d.rotation.y; if (Math.abs(go) > 0.002) d.rotation.y += go * (1 - Math.exp(-dt * 5)); }
  const fov = canvas.height > canvas.width ? 1.35 : 1.15;
  let ex, ey, ez, up = tilt, yaw = turn;
  // (the eyes of the person themselves: a hand before their head, and further ahead the faster they run and lean)
  const ahead = AHEAD + 0.025 * Math.hypot(wx, wz); ex = body.at.x - sin * ahead; ez = body.at.z - cos * ahead;
  // (a step is a slope to the eye)
  const at = body.at.y + EYE; eyeY += (at - eyeY) * (1 - Math.exp(-dt * 18)); eyeY = Math.max(at - 0.18, Math.min(at + 0.18, eyeY)); ey = eyeY;
  const s = seen(); if (s !== null) { const k = s.k; ex += (s.x - ex) * k; ey += (s.y - ey) * k; ez += (s.z - ez) * k; up += (s.up - up) * k; let d = s.yaw - yaw; d -= 2 * Math.PI * Math.round(d / (2 * Math.PI)); yaw += d * k; }
  if (eye === null) { for (const t of having("view", "at")) eye = t; if (eye === null) eye = spawn({ view: true, camera: fov, at: [1, ex, ey, ez], rotation: [up, yaw, 0] }); }
  if (eye.camera !== fov) eye.camera = fov;
  eye.at.x = ex; eye.at.y = ey; eye.at.z = ez; eye.rotation.x = up; eye.rotation.y = yaw;
}
