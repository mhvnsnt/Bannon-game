// radio/air.js: WHAT IS ON THE AIR. A station is a long reel of songs, jingles and its host's words, laid end to end once from its library (library.js), and it turns
// by the date alone: every radio of every world plays the same second of it. (The square's and the den's air are this one text.)
import { STATIONS, HOSTS, SONGS, JINGLES } from "./library.js";
export { STATIONS };
// LOW: how loud a song is under somebody who talks. OVER: seconds of a song's end its host may talk over, TAIL: the next song or jingle comes in over.
export const LOW = 0.34;
const OVER = 2.6, TAIL = 0.9, PASSES = 4;
// early(s): seconds before a song's end what follows it may begin: where it falls away slowly, over its fall
const early = (s) => Math.min(7, Math.max(TAIL, 0.85 * (s?.fall ?? 0)));
const dice = (seed) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
function shuffled(list, rnd, last) { const l = [...list]; for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } if (l.length > 1 && l[0] === last) [l[0], l[l.length - 1]] = [l[l.length - 1], l[0]]; return l; }
// a row of a reel: t, the second it begins; d, how long it lasts; file, and the second of it, at; deck: 0 and 1 songs, 2 talk; title, by: a song's; up, down: seconds it fades in and out by
const said = (host, id, t) => { const h = HOSTS[host], l = h && h.lines[id]; return l ? { t, d: l[1], file: h.file, at: l[0], deck: 2, title: "", by: "" } : null; };
function reel(k) {
  const s = STATIONS[k], rnd = dice(7919 * (k + 1)), rows = [], songs = SONGS.filter((x) => x.station === s.id && !x.guest), guests = SONGS.filter((x) => x.station === s.id && x.guest), jingles = JINGLES.filter((x) => x.station === s.id), loose = s.loose;
  let end = 1, deck = 0, was = null, words = [], tunes = [], n = Math.floor(rnd() * 4), last = null;
  const word = () => { if (words.length === 0) words = shuffled(loose, rnd, last); return (last = words.shift()); }, tune = () => { if (tunes.length === 0) tunes = shuffled(jingles, rnd); return tunes.shift(); };
  if (s.id === "report") return reports(k, s, rows, songs, jingles, rnd);
  for (let p = 0; p < PASSES; p++) {
    const list = shuffled(songs, rnd, was); if (guests.length > 0 && p % 2 === 1) list.splice(4 + Math.floor(rnd() * 4), 0, guests[p % guests.length]);
    for (const song of list) {
      // WHAT COMES BETWEEN: what its host says of the song that ended, a jingle, what they say at all, what they say of the song to come, or nothing
      const back = was && was.back, front = song.front; let t = end - early(was);
      const turn = n++ % s.turns.length, kind = s.turns[turn];
      const talks = (id) => { const r = said(s.host, id, end - (was && was.hard ? 0.4 : Math.max(OVER, early(was) + 0.8))); if (r) { rows.push(r); t = Math.max(t, r.t + r.d - 0.35); } };
      const plays = () => { const j = tune(); if (j) { rows.push({ t: end - early(was), d: j.d, file: j.file, at: j.at, deck: 2, title: "", by: "", music: true }); t = end - early(was) + j.d - 0.5; } };
      if (was === null) plays(); else if (kind === "back" && back) talks(back); else if (kind === "jingle") plays(); else if (kind === "line" || kind === "back" || (kind === "front" && !front)) talks(word());
      if (kind === "front" && front) {
        const h = HOSTS[s.host].lines[front];
        if (h && song.intro > h[1] + 1.4) rows.push(said(s.host, front, t + 0.7)); else talks(front);
      }
      rows.push({ t, d: song.d, file: song.file, at: 0, deck, title: song.title, by: song.by }); deck = 1 - deck; end = t + song.d; was = song;
    }
  }
  rows.sort((a, b) => a.t - b.t); return { length: end + 0.6, rows };
}
// THE LAKE REPORT: the interval signal, a bed that never stops under one calm voice, a cello, and again
function reports(k, s, rows, songs, jingles, rnd) {
  const bed = songs.find((x) => x.bed), cello = songs.find((x) => !x.bed); let t = 1, deck = 0;
  for (let p = 0; p < 3; p++) {
    const j = jingles[0]; rows.push({ t, d: j.d, file: j.file, at: j.at, deck: 2, title: "", by: "", music: true }); t += j.d + 0.4;
    const from = t, all = [s.loose[0], ...shuffled(s.loose.slice(1, -1), rnd), s.loose[s.loose.length - 1]]; let w = t + 5;
    for (const id of all) { const r = said(s.host, id, w); if (r) { rows.push(r); w += r.d + 5 + 4 * rnd(); } }
    for (let b = from; b < w + 4; b += bed.d - 8) { const d = Math.min(bed.d, w + 6 - b); if (d > 12) { rows.push({ t: b, d, file: bed.file, at: 0, deck, title: bed.title, by: "", up: 5, down: 6 }); deck = 1 - deck; } }
    t = w + 7; rows.push({ t, d: cello.d, file: cello.file, at: 0, deck, title: cello.title, by: "", up: 1, down: 3 }); deck = 1 - deck; t += cello.d + 2;
  }
  rows.sort((a, b) => a.t - b.t); return { length: t, rows };
}
const reels = [];
export const reelOf = (k) => (reels[k] ??= reel(k));
// now(k): the second of its reel station k is at, by the date
export const second = (k) => (Date.now() / 1000) % reelOf(k).length;
// on(k): the song on the air there now, or null. { title, by, left }
export function song(k) { const p = second(k); let best = null; for (const r of reelOf(k).rows) { if (r.t > p) break; if (r.title && p < r.t + r.d) best = r; } return best; }
