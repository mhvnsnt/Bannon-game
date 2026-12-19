// play.js: A TOOL. WHAT CAN BE PLAYED WITH in the house: the ball, which a person kicks by walking into it. Each device kicks with its own feet alone; the room rolls it.
import { sound } from "lib/sound";
// REACH: metres from a person's middle at which a ball is touched; PACE: how fast they must go to kick; AGAIN: seconds between two kicks of one ball
const REACH = 0.62, PACE = 0.7, AGAIN = 0.28;
let last = -9, was = null;
export function step(dt) {
  if (!me) return;
  let body = null; for (const t of having("avatar", "player", "at")) if (t.player === me) body = t; if (body === null) return;
  const vx = was === null ? 0 : (body.at.x - was[0]) / Math.max(dt, 1e-3), vz = was === null ? 0 : (body.at.z - was[1]) / Math.max(dt, 1e-3); was = [body.at.x, body.at.z];
  if (Math.hypot(vx, vz) < PACE || time.now - last < AGAIN) return;
  for (const b of having("ball", "at", "velocity")) {
    const dx = b.at.x - body.at.x, dz = b.at.z - body.at.z, d = Math.hypot(dx, dz), dy = body.at.y - 0.9 - b.at.y;
    if (d > REACH || d < 0.02 || Math.abs(dy) > 0.9) continue;
    const way = 1 / d, s = Math.min(6.5, 2.2 + 1.1 * Math.hypot(vx, vz)), up = 1.1 + 0.25 * s;
    b.velocity.x = dx * way * s + vx * 0.35; b.velocity.z = dz * way * s + vz * 0.35; b.velocity.y = up; last = time.now;
    sound("cdn/value.a65433a71dca469d73b7b1eb4947d431bd26b26cc57152d6bdfac91273b4306c.mp3", b, { gain: Math.min(1, s / 5) });
    break;
  }
}
