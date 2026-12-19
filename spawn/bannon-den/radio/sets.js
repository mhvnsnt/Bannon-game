// radio/sets.js: A TOOL. WHAT A DEVICE DOES WITH THE RADIOS AND SPEAKERS NEAR IT: it hears each through its own tuner (tuner.js), moves a set's needle, lights its lamp by its host's
// voice, and keeps a stream, and a place among the sounds it can hold, only for what is near enough to be heard. (The square's and the den's are this one text.)
import { sound } from "lib/sound";
import { focusPlace } from "lib/eye";
import { tune, wants, glow, hush } from "./tuner.js";
import { STATIONS } from "./air.js";
import { SPEAKERS } from "./speakers.js";
// REACH: meters past which a set is let go, for each one of its gain
const REACH = 110, CLICK = "cdn/value.68ccd365efb320aeeab2419440775a8e88de253f5a5c88158aa0ae436be27074.mp3", sets = new Map(), stood = [];
// where the needle points for a station: the half moon's angle from its right hand to its left (a set's face looks along its -z: its left is +x). UP, LONG: the glass's middle and the needle, in shares of a set 1.42 m high
const UP = 0.215, LONG = 0.185, along = (k) => Math.PI * (5 / 6 - ((2 / 3) * k) / Math.max(1, STATIONS.length - 1));
const of = (t) => { let s = sets.get(t); if (s === undefined) { const u = t.size.y / 1.42; sets.set(t, (s = { k: -2, u, x: along(0), name: t.sound.source.name, lit: 0, needle: spawn({ "radio/own": true, "radio/needle": true, passable: true, at: [t, 0, UP * u, -0.238 * u], size: [0.005 * u, LONG * u, 0.003 * u], rotation: [0, 0, 0] }), lamp: spawn({ "radio/own": true, "light/lamp": { intensity: 0, range: 2.6 * u, castShadow: false }, color: [0.92, 0.11, 66], at: [t, 0, 0.36 * u, -0.46 * u], size: [0.1, 0.1, 0.1] }) })); } return s; };
const far = (x, y, z) => Math.hypot(focusPlace[1] - x, focusPlace[2] - y, focusPlace[3] - z);
export function step(dt) {
  let talks = false; for (const v of having("voice")) if (v.voice.player !== me && v.voice.player?.talking) talks = true; hush(talks);
  for (const t of having("radio/set", "sound/source", "at")) {
    const r = t.radio.set, s = of(t), k = r.on ? r.station % STATIONS.length : -1;
    if (s.k !== k) { const first = s.k === -2; tune(s.name, k); s.k = k; if (!first) sound(CLICK, t, { gain: 0.35, rate: k < 0 ? 0.86 : 0.95 + 0.1 * Math.random() }); }
    if (t.use !== undefined) { const w = k < 0 ? "turn on the radio" : k < STATIONS.length - 1 ? `${STATIONS[k].name}: next station` : `${STATIONS[k].name}: turn it off`; if (t.word !== w) t.word = w; }
    if (k >= 0 && far(t.at.x, t.at.y, t.at.z) < REACH * Math.min(2.5, t.sound.source.gain)) wants(k);
    const x = along(Math.max(0, k)); s.x += (x - s.x) * (1 - Math.exp(-dt * 6)); if (s.shown === undefined || Math.abs(s.shown - s.x) > 0.002) { s.shown = s.x; s.needle.at.x = -Math.cos(s.x) * 0.5 * LONG * s.u; s.needle.at.y = (UP + Math.sin(s.x) * 0.5 * LONG) * s.u; s.needle.rotation.z = Math.PI / 2 - s.x; }
    const to = k < 0 ? 0 : (0.45 + 0.6 * glow(k)) * s.u; s.lit += (to - s.lit) * (1 - Math.exp(-dt * 14)); if (Math.abs(s.lamp.light.lamp.intensity - s.lit) > 0.02) s.lamp.light.lamp.intensity = s.lit;
  }
  for (const t of gone("radio/set")) { const s = sets.get(t); if (s) { tune(s.name, -1); destroy(s.needle); destroy(s.lamp); sets.delete(t); } }
  // (a speaker's sound is this device's own thing, and is here while its speaker is near)
  SPEAKERS.forEach((p, i) => {
    const d = far(...p.at), here = stood[i] !== undefined && stood[i] !== null;
    if (!here && d < p.reach) stood[i] = spawn({ "radio/own": true, passable: true, "sound/source": { name: p.name, gain: p.gain, front: p.front ?? 0 }, at: [1, ...p.at], rotation: [0, p.turn ?? 0, 0], ...(p.size ? { size: p.size } : {}) });
    else if (here && d > p.reach * 1.12) { destroy(stood[i]); stood[i] = null; }
    if (d < p.reach * 1.12 && p.station !== undefined) wants(p.station);
  });
}
// turned(r): what the one button of a set does: on, along, and off behind the last
export function turned(r) { if (!r.on) { r.station = 0; r.on = true; } else if (r.station >= STATIONS.length - 1) r.on = false; else r.station += 1; }
