// way.js: THE WAY ROUND AND THROUGH THE HOUSE: what one goes to first on the way to a place, by the doors that are open and round the corners, never through a wall (next.js shows it).
import { houseD } from "./land/ground.js";
import { uOf, SC, CX, CZ } from "./plan.js";
import { AT, OUT, before } from "./front.js";
// PLACES: within and without each door, and off the house's corners (east, south). CLEAR: metres off its walls one walks by, ENDS: metres of either end of a walk in which its walls are not asked for. HERE: metres of a place one is at it. KEEPS: metres that another way must be shorter by than the one that is gone. WIDE: half of what a door lets by
const CLEAR = 0.35, ENDS = 0.8, HERE = 0.5, KEEPS = 1, WIDE = 0.5, S = Math.SQRT1_2;
const PLACES = [before(1.6), before(-1.6), [-0.9, 2.3], [-0.9, 5.2], [-0.9, 7.6], [-5.15, 0.68], [-6.15, 1.68], [-12.7, 1.47], [-15, 3.8], [5.4, -6.2], [5.6, 8.8], [-7.3, 11.3], [-18, 0.8], [-11.6, -6.6], [-5.6, -7]];
// DOORS: the place within it, the place without, its middle, the way it looks out, and whether it lets one by as the night is (first.js): the front one, the back one, the porch's step, the arch to the wing, the wing's own door
const DOORS = [[1, 0, AT, OUT, (f) => f.stage >= 2], [2, 3, [-0.9, 3.6], [0, 1], (f) => f.stage > 2 || f.fire === 2], [3, 4, [-0.9, 6.75], [0, 1], () => true], [5, 6, [-5.63, 1.16], [-S, S], () => true], [7, 8, [-13.8, 2.5], [-S, S], (f) => f.stage >= 2]];
// what a place is in: 0 out of doors, 1 the room, 2 the wing, 3 the porch
export const inside = (x, z) => (x > -2.2 && x < 3.5 && z > 3.6 ? (z < 6.75 ? 3 : 0) : houseD(x, z) >= 0 ? 0 : uOf((CX - x) / SC, (CZ - z) / SC) > 0 ? 2 : 1);
const IN = PLACES.map((p) => inside(p[0], p[1])), far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
// clear(a, b): nothing of the house stands between two places out of doors
function clear(a, b) { const l = far(a, b); for (let d = ENDS; d < l - ENDS; d += 0.2) if (houseD(a[0] + ((b[0] - a[0]) * d) / l, a[1] + ((b[1] - a[1]) * d) / l) < CLEAR) return false; return true; }
const straight = (a, ia, b, ib) => ia === ib && (ia !== 0 || clear(a, b));
// by(a, b, door): the straight line from one to the other goes by that door's opening, or begins in it
function by(a, b, [, , c, n]) { const s = (p) => (p[0] - c[0]) * n[0] + (p[1] - c[1]) * n[1], off = (x, z) => Math.abs((z - c[1]) * n[0] - (x - c[0]) * n[1]), sa = s(a), sb = s(b); if (Math.abs(sa) < 0.5 && off(a[0], a[1]) < WIDE) return true; if (sa * sb >= 0) return false; const t = sa / (sa - sb); return off(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t) < WIDE; }
const open = PLACES.map((a, i) => PLACES.map((b, j) => i !== j && straight(a, IN[i], b, IN[j])));
// way(b, to, f, was) -> the place to go to first (its east and south), or `to` itself. f: how far the night has come; was: what it was a moment ago
export function way(b, to, f, was = null) {
  const at = [b.x, b.z], ia = inside(b.x, b.z), knocks = far(to, AT) < 0.2, goal = knocks ? PLACES[0] : to, sill = knocks ? before(0.7) : to, ig = inside(goal[0], goal[1]), n = PLACES.length;
  const lets = DOORS.filter((d) => d[4](f)), left = PLACES.map((p, i) => (straight(p, IN[i], goal, ig) ? far(p, goal) : Infinity)), done = new Array(n).fill(false);
  const pass = (i, j) => open[i][j] || lets.some((d) => (d[0] === i && d[1] === j) || (d[0] === j && d[1] === i));
  for (;;) {
    let i = -1; for (let k = 0; k < n; k++) if (!done[k] && left[k] < Infinity && (i < 0 || left[k] < left[i])) i = k;
    if (i < 0) break; done[i] = true;
    for (let j = 0; j < n; j++) if (!done[j] && pass(i, j)) left[j] = Math.min(left[j], left[i] + far(PLACES[i], PLACES[j]));
  }
  // (before a door one is at it)
  if (ia === 0 && ig === 0 && far(at, goal) < 2.2) return to;
  let is = straight(at, ia, sill, ig) ? to : null, least = is === null ? Infinity : far(at, goal) - (was === null ? KEEPS : 0);
  for (let i = 0; i < n; i++) {
    const p = PLACES[i], d = far(at, p); if (d < HERE || !(left[i] < Infinity)) continue;
    // (a door that is before one is gone through, not up to)
    if (!straight(at, ia, p, IN[i]) && !lets.some((g) => ((g[1] === i && ia === IN[g[0]]) || (g[0] === i && ia === IN[g[1]])) && by(at, p, g))) continue;
    const c = d + left[i] - (p === was ? KEEPS : 0); if (c < least) { least = c; is = p; }
  }
  return is ?? to;
}
