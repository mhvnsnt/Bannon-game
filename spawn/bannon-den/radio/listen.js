// radio/listen.js: A TOOL. WHOEVER STANDS BY A RADIO and looks at it turns it on, along its dial and off. What it plays is the station's own second, so it is the same in every house.
import { STATIONS, song } from "./air.js";
// NEAR: meters a set is worked from
const NEAR = 2.1; let words = [], said = "", noted = 0;
const pill = (x, up, small) => `position:absolute; left:50%; bottom:calc(env(safe-area-inset-bottom) + ${up}vmin); transform:translateX(${x}); padding:${small ? "0.9vmin 2.2vmin" : "1.4vmin 3vmin"}; border-radius:99px; background:rgba(20,12,8,${small ? ".5" : ".72"}); color:${small ? "#f6ddb0" : "#fff"}; font:600 max(${small ? 13 : 15}px,${small ? 1.8 : 2.2}vmin) sans-serif; white-space:nowrap`;
export function step(dt) {
  let body = null, hand = null, keys = null, turn = 0, best = null, near = NEAR; if (!me) return;
  for (const t of having("avatar", "player", "at")) if (t.player === me) body = t; for (const t of having("hand", "player")) if (t.player === me) { hand = t.hand; turn = t.hand.look.turn; } for (const t of having("radio/keys", "player")) if (t.player === me) keys = t.radio.keys;
  if (body === null) return;
  for (const t of having("radio/set", "at")) { const dx = t.at.x - body.at.x, dz = t.at.z - body.at.z, d = Math.hypot(dx, dz, body.at.y - 0.3 - t.at.y); if (d < near && (-Math.sin(turn) * dx - Math.cos(turn) * dz) / (Math.hypot(dx, dz) || 1) > 0.35) { near = d; best = t; } }
  noted -= dt; const on = best !== null && best.radio.set.on, touch = pointer.touch, key = (label, w) => (touch ? w : `${label}   ${w}`), k = on ? best.radio.set.station % STATIONS.length : 0, now = on ? song(k) : null;
  const line = on ? `${STATIONS[k].name}  ${STATIONS[k].dial}${now ? `   ·   ${now.title}${now.by ? `, ${now.by}` : ""}` : ""}` : "", says = best === null ? "" : on ? "on" + touch : "off" + touch;
  if (says !== said) {
    for (const w of words) destroy(w); words = []; said = says;
    if (says !== "") { words.push(spawn({ "radio/own": true, text: key("E", on ? "Next station" : "Turn on the radio"), at: [0, 0, 0, 0], size: [1, 1, 0], style: pill(on ? "-62%" : "-50%", 16), press: {} })); if (on) words.push(spawn({ "radio/own": true, text: key("Q", "Off"), at: [0, 0, 0, 0], size: [1, 1, 0], style: pill("calc(62% + 2.2vmin)", 16), press: {} }), spawn({ "radio/own": true, text: line, at: [0, 0, 0, 0], size: [1, 1, 0], style: pill("-50%", 24, true) })); }
  } else if (on && words.length === 3 && noted <= 0) { noted = 0.5; if (words[2].text !== line) words[2].text = line; }
  if (best === null) return;
  const r = best.radio.set, pressed = (hand !== null && hand.use.pressed) || (words[0] && words[0].press && words[0].press.pressed), stops = on && ((keys !== null && keys.off.pressed) || (words[1] && words[1].press && words[1].press.pressed));
  if (stops) r.on = false; else if (pressed) { if (!r.on) r.on = true; else r.station = (r.station + 1) % STATIONS.length; }
}
