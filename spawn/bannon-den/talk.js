// talk.js: A TOOL. WHO WOULD TALK TO SAVI taps her, or presses Tab (the page's own key for her, which her first words say): her chat opens, ready to type in or to speak to.
// TAP: seconds and pixels a tap may last and move
const TAP = [0.35, 14];
const down = new Map();
const hers = (t) => !!t && t["savi/her"] !== undefined;
export function step(dt) {
  if (!me || !me.builds) return;
  // a tap on her
  for (let i = 0; i < 3; i++) {
    const p = pointers[i]; if (!p) continue; const d = down.get(i);
    if (p.down) { if (d === undefined) down.set(i, { t: 0, x: p.x, y: p.y, far: 0, hers: hers(p.thing) }); else { d.t += dt; d.far = Math.max(d.far, Math.hypot(p.x - d.x, p.y - d.y)); if (hers(p.thing)) d.hers = true; } }
    else if (d !== undefined) { down.delete(i); if (d.hers && d.t < TAP[0] && d.far < TAP[1]) { open("spawn:savi"); return; } }
  }
}
