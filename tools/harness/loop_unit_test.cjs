// Unit-test the patched loop code extracted from BANNON_v150.src.html with
// stubs: accumulator step counts, capture virtual clock/timers, interpolation
// prev-state, legacy stats. Cheap; no browser, no render.
const fs = require('fs'), vm = require('vm'), assert = require('assert');
const src = fs.readFileSync(process.argv[2] || require('path').join(__dirname, '..', '..', 'BANNON_v150.src.html'), 'utf8');
const start = src.indexOf('const LOOP_STEP_MAX');
const end = src.indexOf('function _loopStep(');
assert(start > 0 && end > start, 'loop section found');
const code = src.slice(start, end);

let steps = [], renders = 0;
const fighter = { x: 0, z: 0, root: { position: { x: 0, y: 0, z: 0 }, rotation: { y: 0 } }, model: null };
const sandbox = {
  console, Math, JSON, Set, Map, Promise,
  location: { search: '' },
  performance: { now: () => sandbox.__realNow },
  __realNow: 100000,
  fighters: [fighter],
  gameState: 'fight',
  lastT: 0,
  THREE: undefined, scene: null, camera: null,
  renderer: { render() { renders++; } },
  renderChrom() {}, updateHUD() {}, updateArenaAnim() {},
  requestAnimationFrame() {},
  setTimeout, setInterval, clearTimeout, clearInterval,
  _loopStep(now, dt, render) {
    steps.push({ now, dt, render });
    fighter.x += dt * 60; // 60 units per game-second: x == steps count
    fighter.root.position.x = fighter.x;
    if (render) renders++;
  },
};
sandbox.window = sandbox;
sandbox.globalThis = sandbox;
vm.createContext(sandbox);
vm.runInContext(code, sandbox);

const stats = () => sandbox.BANNON_LOOP_STATS();
// 1. Accumulator: 100ms frame => 6 steps of 1/60 (legacy cap was 0.10 game-s
//    in 2 substeps of 0.05; fixed step must be exactly 1/60).
sandbox.loop(1000); // first frame sets lastT, frameDt 0
steps = [];
sandbox.loop(1100);
assert.strictEqual(steps.length, 6, '100ms => 6 steps, got ' + steps.length);
assert(steps.every(s => Math.abs(s.dt - 1 / 60) < 1e-12), 'fixed dt');
assert.strictEqual(renders >= 1, true, 'rendered once per frame');
// 2. Slow frame 500ms => 30 steps max, game time kept (not 0.10 cap).
steps = []; const g0 = stats().gameTimeS;
sandbox.loop(1600);
assert.strictEqual(steps.length, 30, '500ms => 30 steps, got ' + steps.length);
assert(Math.abs(stats().gameTimeS - g0 - 0.5) < 0.001, 'game time 0.5s kept');
// 3. Interpolation prev = before last step: after 30 steps x advanced 30,
//    alpha ~0 => root drawn at prev (x-1), not batch start (x-30).
assert(Math.abs(fighter.root.position.x - (fighter.x - 1)) < 0.01,
  'interp prev is last-step state, root=' + fighter.root.position.x + ' x=' + fighter.x);
// 4. Legacy kill switch: 500ms frame => 1 step of 0.05, stats counted.
sandbox.LOOP_SUBSTEP = false;
steps = []; const g1 = stats().gameTimeS;
sandbox.loop(2100);
assert.strictEqual(steps.length, 1, 'legacy 1 step');
assert(Math.abs(steps[0].dt - 0.05) < 1e-12, 'legacy dt clamp 0.05');
assert(Math.abs(stats().gameTimeS - g1 - 0.05) < 0.001, 'legacy game time counted');
sandbox.LOOP_SUBSTEP = true;
// 5. Capture: exact 1/30 per frame, virtual timers fire in game time,
//    performance.now virtual, alpha=1 exact root.
sandbox.__realNow = 200000;
assert.strictEqual(sandbox.BANNON_CAPTURE.enable(true), true);
assert.strictEqual(sandbox.performance.now(), 200000, 'virtual clock seeded from real now');
let timerFiredAt = null, intervalCount = 0;
sandbox.setTimeout(() => { timerFiredAt = sandbox.performance.now(); }, 100);
sandbox.setInterval(() => { intervalCount++; }, 1000);
steps = []; const g2 = stats().gameTimeS; const x2 = fighter.x;
const capStats = sandbox.BANNON_CAPTURE.step(30, 1 / 30); // 1 game-second
assert.strictEqual(steps.length, 60, '30 capture frames => 60 steps');
assert(Math.abs(stats().gameTimeS - g2 - 1) < 0.001, 'capture game time exactly 1s');
assert(Math.abs(fighter.x - x2 - 60) < 0.01, 'sim advanced exactly');
assert(Math.abs(fighter.root.position.x - fighter.x) < 0.01, 'capture alpha=1 exact root');
assert(timerFiredAt !== null && Math.abs(timerFiredAt - 200100) <= 17,
  'virtual setTimeout fired at due game time, got ' + timerFiredAt);
assert.strictEqual(intervalCount, 1, 'virtual interval fired once in 1 game-second');
assert.strictEqual(capStats.captureFrames, 30, 'captureFrames counted');
assert.strictEqual(capStats.clockPatched, true, 'clock patched');
// 6. Disable restores real clock/timers.
sandbox.BANNON_CAPTURE.enable(false);
sandbox.__realNow = 300000;
assert.strictEqual(sandbox.performance.now(), 300000, 'real clock restored');
// 7. ?capture=pause semantics are in code (armed vs pause) — check strings.
assert(code.includes('capture=loadpause') && code.includes('capture=pause'), 'pause modes present');
assert(code.includes('_loopCaptureArmed = true'), 'capture arms without freezing');
console.log('LOOP UNIT TEST PASS', JSON.stringify(stats()));

process.exit(0); // virtual interval converted to a real one on disable would hold node open
