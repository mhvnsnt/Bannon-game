// radio/carries.js: A TOOL. WHAT A RADIO SENDS THROUGH THE HOUSE. A set that plays in the great room is heard in the wing from its two archways, as a room full of music is: each archway has a receiver
// (sound/mix.js) that is tuned as the set is, a thing of this device's own, and is heard once the ear is past it.
import { focusPlace } from "lib/eye";
import { tune } from "./tuner.js";
import { CX, CZ, SC, denAt, uOf } from "../plan.js";
// WAYS: the archways: their receivers, how loud each is, where it stands. IN: metres of the plan past the wing's wall, from where an archway is heard to where it is heard whole
const WAYS = [["radioArch", 0.6, [1, -5.8, 7.3, 1.34]], ["radioNook", 0.55, [1, -8.1, 7.3, -1.0]]], IN = [-0.4, 0.9], ways = [];
const plan = (x, z) => [(CX - x) / SC, (CZ - z) / SC];
export function step() {
  let k = -1; for (const t of having("radio/set", "at")) if (t.radio.set.on && denAt(...plan(t.at.x, t.at.z)) > 0) k = t.radio.set.station;
  const u = (uOf(...plan(focusPlace[1], focusPlace[3])) - IN[0]) / (IN[1] - IN[0]), past = u < 0 ? 0 : u > 1 ? 1 : u * u * (3 - 2 * u);
  WAYS.forEach(([name, gain, at], i) => {
    if (k >= 0 && ways[i] === undefined) ways[i] = spawn({ "radio/own": true, passable: true, "sound/source": { name, gain: 0, front: 0.6 }, at, rotation: [0, 2.3562, 0] });
    tune(name, k);
    const s = ways[i]?.sound?.source, to = gain * past; if (s && Math.abs(s.gain - to) > 0.004) s.gain = to;
  });
}
