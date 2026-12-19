// radio/tuner.js: A STATION ON THIS DEVICE: one stream of it, however many radios and speakers it is heard from, so they are one sound to the sample. Each set hears it through
// a box of its own: a small wooden set, a horn on a post, a pair of cabinets, a hand's-breadth tin. (The square's and the den's tuner are this one text.)
import { STATIONS, LOW, reelOf, second } from "./air.js";
let C = null;
const sets = [], AHEAD = 7;
// A DECK: an Audio that plays a row of a reel. `row`: which; on: it plays; next: when it is asked again whether it is where the date is.
function deck(into) { const audio = new Audio(), src = C.createMediaElementSource(audio), gain = C.createGain(); gain.gain.value = 0; src.connect(gain); gain.connect(into); return { audio, gain, row: null, on: false, next: 0, tries: 0 }; }
function rests(d) { if (d.on) { d.gain.gain.cancelScheduledValues(0); d.gain.gain.setTargetAtTime(0, C.currentTime, 0.02); d.audio.pause(); } d.row = null; d.on = false; }
function cues(d, row, at) { d.audio.src = row.file; d.audio.currentTime = row.at + Math.max(0, at); d.row = row; d.on = false; d.tries = 0; }
function station(k) {
  if (sets[k]) return sets[k];
  const out = C.createGain(), songs = C.createGain(), talk = C.createGain(), ear = C.createAnalyser(); ear.fftSize = 512; songs.connect(out); talk.connect(out); talk.connect(ear);
  return (sets[k] = { k, out, songs, talk, ear, decks: [deck(songs), deck(songs), deck(talk)], till: 0, runs: false, low: false, wave: new Float32Array(512), at: -1 });
}
// hush(on): a friend talks: every station is half as loud
let hushed = false;
export function hush(on) { if (on === hushed || C === null) return; hushed = on; for (const s of sets) if (s) s.out.gain.setTargetAtTime(on ? 0.5 : 1, C.currentTime, on ? 0.06 : 0.4); }
// wants(k): somebody here may hear station k: it runs on for two seconds. (asked each frame by whoever has a set)
export function wants(k) { if (C !== null && k >= 0 && k < STATIONS.length) station(k).till = performance.now() + 2000; }
function turns(s, dt) {
  const wall = performance.now();
  if (wall > s.till) { if (s.runs) { s.runs = false; for (const d of s.decks) rests(d); } return; }
  if (C.state !== "running") return;
  s.runs = true;
  const R = reelOf(s.k), p = second(s.k), now = C.currentTime, want = [null, null, null]; let talks = false;
  // (what each deck should hold: the row that is on, else the next within AHEAD)
  for (let turn = 0; turn < 2; turn++) for (const r of R.rows) { const t = r.t + turn * R.length; if (t - AHEAD > p) break; if (p < t + r.d && want[r.deck] === null) want[r.deck] = r; if (r.deck === 2 && !r.music && p > t - 0.25 && p < t + r.d - 0.1) talks = true; }
  s.decks.forEach((d, n) => {
    const r = want[n]; if (r !== d.row) { rests(d); if (r !== null) { let off = p - r.t; if (off < -R.length / 2) off += R.length; else if (off > R.length / 2) off -= R.length; cues(d, r, off > 0.3 ? off + 0.4 : 0); } }
    if (r === null) return;
    let off = p - r.t; if (off < -R.length / 2) off += R.length; else if (off > R.length / 2) off -= R.length;
    if (off < 0) return;
    if (!d.on) { d.on = true; d.next = wall + 1500; if (off > 0.3) d.audio.currentTime = r.at + off + 0.35; d.audio.play(); const g = d.gain.gain; g.cancelScheduledValues(0); g.value = r.up && off < r.up ? 0 : 1; if (r.up && off < r.up) g.setTargetAtTime(1, now, r.up / 3); else if (off > 0.3) { g.value = 0; g.setTargetAtTime(1, now, 0.15); } }
    if (r.down && off > r.d - r.down && !d.fades) { d.fades = r; d.gain.gain.setTargetAtTime(0, now, r.down / 4); } else if (d.fades && d.fades !== r) d.fades = null;
    // (brought back to the date where a link stalled: gently, and no more than a few times)
    if (wall > d.next) { d.next = wall + 4000; const behind = r.at + off - d.audio.currentTime; if (Math.abs(behind) > 0.3 + 0.2 * d.tries && r.d - off > 6) { d.tries++; d.audio.currentTime = r.at + off + 0.3; } }
  });
  if (talks !== s.low) { s.low = talks; s.songs.gain.setTargetAtTime(talks ? LOW : 1, now, talks ? 0.12 : 0.5); }
}
on("frame", (now, dt) => { if (C !== null) for (const s of sets) if (s) turns(s, dt); });
// glow(k): how loudly station k's host speaks now, 0 to 1: the little light behind the numbers
export function glow(k) { const s = sets[k]; if (!s || !s.runs) return 0; s.ear.getFloatTimeDomainData(s.wave); let e = 0; for (let i = 0; i < 512; i += 2) e += s.wave[i] * s.wave[i]; return Math.min(1, Math.sqrt(e / 256) * 6); }
// THE BOXES a station is heard through: where its low and its high notes end, what stands out of it, how hard it is driven
const BOXES = {
  set: { low: 130, high: 6800, at: 1150, by: 3.5, q: 0.8, drive: 1.5 },
  cabinet: { low: 55, high: 12000, at: 240, by: 2, q: 0.7, drive: 1 },
  horn: { low: 380, high: 4600, at: 1750, by: 6, q: 0.9, drive: 2.2 },
  tin: { low: 480, high: 3900, at: 2100, by: 5, q: 1.1, drive: 2 },
  far: { low: 260, high: 2600, at: 900, by: 2, q: 0.7, drive: 1.2 },
};
function shape(drive) { const n = 513, c = new Float32Array(n); for (let i = 0; i < n; i++) { const x = (i / (n - 1)) * 2 - 1; c[i] = Math.tanh(drive * x) / Math.tanh(drive); } return c; }
function box(kind) {
  const b = BOXES[kind] ?? BOXES.set, into = C.createGain(), low = C.createBiquadFilter(), high = C.createBiquadFilter(), at = C.createBiquadFilter(); low.type = "highpass"; low.frequency.value = b.low; low.Q.value = -3; high.type = "lowpass"; high.frequency.value = b.high; high.Q.value = -3; at.type = "peaking"; at.frequency.value = b.at; at.Q.value = b.q; at.gain.value = b.by;
  into.connect(low); low.connect(at); at.connect(high); let out = high;
  if (b.drive > 1) { const s = C.createWaveShaper(), pre = C.createGain(), post = C.createGain(); pre.gain.value = 1; post.gain.value = 1 / Math.max(1, 0.75 * b.drive); s.curve = shape(b.drive); high.connect(pre); pre.connect(s); s.connect(post); out = post; }
  return [into, out];
}
// speaker(c, name, k, kind, side): a speaker that always plays station k (side: "left", "right" or both). A name has one node, however often its voice comes and goes.
const nodes = new Map();
export function speaker(c, name, k, kind, side = "both") {
  C = c; if (nodes.has(name)) return nodes.get(name);
  const [into, out] = box(kind), s = station(k);
  if (side === "both") s.out.connect(into); else { const two = C.createChannelSplitter(2); s.out.connect(two); two.connect(into, side === "left" ? 0 : 1); }
  nodes.set(name, out); return out;
}
// A RECEIVER: a set with a dial. tune(name, k): it goes to station k through the noise between; -1: off.
const receivers = new Map(); let hissing = null;
function hiss() { if (hissing === null) { const n = 3 * C.sampleRate, b = C.createBuffer(1, n, C.sampleRate), d = b.getChannelData(0); let a = 0; for (let i = 0; i < n; i++) { const w = 2 * Math.random() - 1; a += 0.35 * (w - a); d[i] = 0.5 * a + (Math.random() < 0.0004 ? w : 0); } hissing = C.createBufferSource(); hissing.buffer = b; hissing.loop = true; hissing.start(); } return hissing; }
export function receiver(c, name, kind = "set") {
  C = c; let r = receivers.get(name);
  if (r === undefined) { const [into, out] = box(kind), noise = C.createGain(), tone = C.createGain(), sings = C.createOscillator(); noise.gain.value = 0; tone.gain.value = 0; sings.type = "sine"; sings.frequency.value = 900; sings.start(); sings.connect(tone); hiss().connect(noise); noise.connect(into); tone.connect(into); receivers.set(name, (r = { into, out, noise, tone, sings, taps: [], k: -1 })); const was = early.get(name); if (was !== undefined) { early.delete(name); tune(name, was, true); } }
  return r.out;
}
const early = new Map();
export function tune(name, k, still = false) {
  const r = receivers.get(name); if (r === undefined) { early.set(name, k); return; }
  if (r.k === k) return;
  const now = C.currentTime, was = r.k, to = (p, v, t, at = now) => p.setTargetAtTime(v, at, t), off = k < 0, first = was < 0; r.k = k;
  for (let i = 0; i < STATIONS.length; i++) { const t = r.taps[i]; if (t) { t.gain.cancelScheduledValues(now); if (i !== k) to(t.gain, 0, off ? 0.02 : 0.07); } }
  for (const p of [r.noise.gain, r.tone.gain, r.sings.frequency]) p.cancelScheduledValues(now);
  if (off) { to(r.noise.gain, 0, 0.02); to(r.tone.gain, 0, 0.02); return; }
  let t = r.taps[k]; if (!t) { t = r.taps[k] = C.createGain(); t.gain.value = 0; station(k).out.connect(t); t.connect(r.into); }
  if (still) { to(t.gain, 1, 0.5); return; }
  // (a cold set warms; a warm one runs along the dial: noise, a whistle that falls, and the next one comes up out of it)
  const long = first ? 0.75 : 0.55; to(r.noise.gain, first ? 0.09 : 0.16, first ? 0.25 : 0.05); to(r.noise.gain, 0.004, 0.22, now + long); to(t.gain, 1, first ? 0.5 : 0.22, now + long * 0.8);
  if (!first) { r.sings.frequency.setValueAtTime(1500 + 900 * Math.random(), now); r.sings.frequency.exponentialRampToValueAtTime(260 + 200 * Math.random(), now + long); to(r.tone.gain, 0.02, 0.05); to(r.tone.gain, 0, 0.1, now + long * 0.7); }
}
