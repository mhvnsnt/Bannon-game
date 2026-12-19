// asks.js: THE WORDS THAT SAY WHAT CAN BE DONE HERE, a plate on this device's own glass: what a key does, or a button to press for a hand. One way to ask, and one to hear the answer.
// One plate stands at a time, and it is of whoever asked first (`who`) until they hide it.
const LAID = "position:absolute; left:50%; transform:translateX(-50%); border-radius:99px; background:rgba(20,12,8,.72); color:#fff; white-space:nowrap; box-shadow:0 .4vmin 2vmin #0006; ";
export const style = LAID + "bottom:calc(env(safe-area-inset-bottom) + 16vmin); padding:1.4vmin 3vmin; font:600 max(15px,2.2vmin) sans-serif";
// (under a thumb it is a button: wider than one, and over the stick and the pad)
const THUMB = LAID + "bottom:calc(env(safe-area-inset-bottom) + 44vmin); padding:3.6vmin 8vmin; font:600 max(18px,4.6vmin) sans-serif";
let plate = null, said = "", by = "";
// shows(text, touch, who): the plate reads `touch` where a finger is, else `text`; hides(who) takes it away; answered(me, who) is true in the frame it is pressed
export function shows(text, touch, who) { if (plate !== null && by !== who) return; const t = pointer.touch ? touch : text; if (plate !== null && said !== t) hides(who); if (plate === null) { plate = spawn({ ask: true, text: t, at: [0, 0, 0, 0], size: [1, 1, 0], style: pointer.touch ? THUMB : style, press: {} }); said = t; by = who; } }
export function hides(who) { if (plate !== null && by === who) { destroy(plate); plate = null; said = by = ""; } }
export function answered(me, who) { if (plate === null || by !== who) return false; if (plate.press && plate.press.pressed) return true; for (const h of having("hand", "player")) if (h.player === me && h.hand.use.pressed) return true; return false; }
