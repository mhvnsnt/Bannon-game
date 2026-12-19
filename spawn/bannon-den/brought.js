// brought.js: A TOOL. THE FIRST THING SAVI BRINGS IN: a thing of her files that was not here as her person came and came since she heard them (it may land as her turn has ended already), or, where what she changed was already here, her work come to its end.
import { beat, back, told } from "./beats.js";
// COMES: seconds this device takes the den as it stands. WORKS: seconds of her work that are a change made. PATIENCE: seconds from when she first thinks or works on what they said, with nothing home yet, after which the house
// plays on without it: a first thing that is late, that fails, or that was none, for she only answered, leaves nobody waiting. What lands later is told all the same
const COMES = 4, WORKS = 6, PATIENCE = 90;
// LOOKS: seconds it is in their picture, off its edges, NEAR: no further off than so many metres, after which it was seen
const LOOKS = 2.5, NEAR = 7;
const met = new Set(); let here = 0, worked = 0, waits = 0, state = "idle", seen = false, thing = null, looked = 0;
// unseen(): the first thing made, while the one it was made for has not looked at it yet; null: there is none to look for
// asked(): they have said something to her
export const asked = () => waits > 0;
export const unseen = () => (thing !== null && thing.at !== undefined && looked < LOOKS ? thing : null);
on("savi", (now) => { state = now ? now.state : "idle"; });
const found = (t) => (files.has(t) || files.made(t)) && t.player === undefined && t.text === undefined && t.style === undefined && t.camera === undefined && t["savi/her"] === undefined && t.beat === undefined && t.mark === undefined && t.who === undefined && t.lanegate === undefined;
export function step(dt) {
  if (!me || !me.builds) return;
  let f = null; for (const t of having("first")) f = t; if (f === null) return;
  // (one who comes back on a later day)
  if (!seen) { seen = true; const hour = Math.floor(Date.now() / 3600000); if (f.first.hour > 0 && hour - f.first.hour >= 8) back(); if (f.first.hour !== hour) f.first.hour = hour; }
  if (unseen() !== null && mainCamera !== null) { const dx = thing.at.x - mainCamera.at.x, dz = thing.at.z - mainCamera.at.z, off = Math.atan2(-dx, -dz) - mainCamera.rotation.y; const half = Math.atan(Math.tan(mainCamera.camera / 2) * (canvas.width / canvas.height)); if (Math.hypot(dx, dz) < NEAR && Math.cos(off) > Math.min(0.93, Math.cos(0.85 * half))) looked += dt; }
  if (told("home")) return;
  here += dt; if (state === "working") worked += dt;
  if (waits > 0 || state === "working" || state === "thinking") waits += dt;
  if (here < COMES) { for (const t of having("at")) met.add(t); return; }
  let is = worked > WORKS && state === "idle";
  for (const t of changed("at")) { if (met.has(t) || t.at === undefined) continue; met.add(t); if (waits > 0 && found(t)) { is = true; thing ??= t; } }
  if (is) { f.first.brought = true; beat("home"); } else if (waits > PATIENCE) f.first.brought = true;
}
