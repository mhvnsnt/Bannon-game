// hours.js: A TOOL. WHAT THE CLOCK TELLS: the hour it is where one sits. Its hands are each device's own.
// BEFORE: metres before the clock's middle its hands lie, each before the other. LONG: from the pin to a hand's end
const BEFORE = [0.008, 0.014], LONG = [0.12, 0.185], WIDE = [0.02, 0.014];
let clock = null, hands = [], minute = 0, shown = -1;
on("frame", () => { const now = new Date(); minute = now.getHours() * 60 + now.getMinutes(); });
export function step() {
  if (mainCamera === null) return;
  if (clock !== null && clock.at === undefined) { for (const h of hands) destroy(h); clock = null; hands = []; shown = -1; }
  if (clock === null) for (const c of having("clock", "at", "size")) { clock = c; const u = c.size.y / 0.55; hands = LONG.map((l, k) => spawn({ clockhand: true, passable: true, at: [c, 0, 0, -BEFORE[k] * u], rotation: [0, 0, 0], size: [WIDE[k] * u, 2 * l * u, 0.003 * u] })); }
  if (clock === null || shown === minute) return;
  shown = minute; hands[0].rotation.z = (minute / 720) * 2 * Math.PI; hands[1].rotation.z = ((minute % 60) / 60) * 2 * Math.PI;
}
