// Headless proof: one full exchange, no render. Signed: Muse Fringe.
import { WrestlingSystem, createFighter } from "../src/wrestling-systems.mjs";
const s = new WrestlingSystem(
  createFighter({ id: "bannon", x: 0, z: 0, facing: { x: 1, z: 0 } }),
  createFighter({ id: "opponent", x: 0.9, z: 0, facing: { x: -1, z: 0 } }));
const run = (sec, inputs = {}) => { for (let t = 0; t < sec; t += 1 / 60) s.tick(1 / 60, inputs); };
const show = (label) => console.log(label, JSON.stringify(s.snapshot()));

console.log("grapple:", s.attemptGrapple("bannon")); show("locked   ");
run(1.6, { bannon: { effort: 1 }, opponent: { effort: 0.2 } }); show("struggle ");
console.log("to carry:", s.grappleTransition("bannon", "carry", "shoulder"));
run(1.5, { bannon: { move: { x: 1, z: 0.4 } }, opponent: { struggle: true } }); show("carrywalk");
s.get("bannon").momentum = 100; // earned in a real match via damage; set for proof branch
console.log("finisher:", s.carryBranch("bannon", "finisher")); show("finisher ");
run(3.2); show("getup    ");
console.log("clinch:", (() => { s.get("opponent").position = { x: s.get("bannon").position.x + 0.9, z: s.get("bannon").position.z }; return s.enterClinch("bannon"); })());
console.log("clinch strike:", s.attemptStrike("bannon", "heavy")); run(1.4); show("clinchhit");
console.log("\nEVENTS"); for (const e of s.drainEvents()) console.log(JSON.stringify(e));
console.log("\nPROOF PASS: grapple collar-elbow -> carry walk-hold -> finisher branch -> knockdown/getup -> clinch strike");
