#!/usr/bin/env node
/* Lane Q3 gamepad gate — mocked standard-mapping pad, fake DOM recording
 * every event the module dispatches. Proves pad input reaches the SAME
 * elements/events as touch (act-btn/pills/sticks/taunt/pause), edge-only
 * firing, held-state pairs, stick deadzone/rescale, APEX flick release,
 * MOD refcount, disconnect release-all, and (in-repo) src/dist/index/
 * public parity + manifest + controls_input_map.json agreement.
 * No physical pad exists on this machine — that limit is stated, not
 * hidden. Exit 0 PASS. -- Muse Cape (lane Q3) */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = process.argv[2] ? path.resolve(process.argv[2]) : path.dirname(__dirname);
const MODULE = path.join(ROOT, 'src/modules/BANNON_GAMEPAD.js');
let pass = 0, fail = 0; const fails = [];
function ok(name, cond, extra) { if (cond) { pass++; console.log('  ok  ' + name); } else { fail++; fails.push(name); console.log('FAIL  ' + name + (extra ? ' :: ' + extra : '')); } }

// ---------- fake DOM ----------
class FakeMouseEvent { constructor(type, o) { this.type = type; Object.assign(this, o || {}); } }
function makeEl(id, rect) {
  return { id, style: {}, children: [], events: [], _rect: rect || { left: 0, top: 0, width: 60, height: 60 },
    classList: { _s: new Set(), add(c) { this._s.add(c); }, contains(c) { return this._s.has(c); } },
    getBoundingClientRect() { return this._rect; },
    dispatchEvent(ev) { this.events.push(ev); return true; },
    appendChild(c) { this.children.push(c); } };
}
const els = {};
['joystick', 'craneStick', 'btnZone', 'btnRun', 'btnMod', 'pauseBtn'].forEach(id => els[id] = makeEl(id));
els.joystick._rect = { left: 48, top: 448, width: 104, height: 104 };   // centre (100,500)
els.craneStick._rect = { left: 648, top: 248, width: 104, height: 104 }; // centre (700,300)
const actBtns = {}, taunts = {};
['block', 'jab', 'cross', 'special', 'kick', 'grab'].forEach(k => actBtns[k] = makeEl('act:' + k));
['up', 'down', 'left', 'right'].forEach(k => taunts[k] = makeEl('taunt:' + k));
const body = makeEl('body');
const winEvents = [];
const fakeWindow = { MouseEvent: FakeMouseEvent, events: winEvents,
  addEventListener() {}, dispatchEvent(ev) { winEvents.push(ev); return true; } };
const fakeDocument = { body,
  getElementById(id) { return els[id] || body.children.find(c => c.id === id) || null; },
  querySelector(sel) {
    let m = sel.match(/data-btn="(\w+)"/); if (m) return actBtns[m[1]] || null;
    m = sel.match(/data-dir="(\w+)"/); if (m) return taunts[m[1]] || null;
    return null; },
  createElement() { return makeEl(''); } };
const sandbox = { window: fakeWindow, document: fakeDocument, navigator: {}, console, module: { exports: {} } };
sandbox.globalThis = sandbox;
vm.createContext(sandbox);
vm.runInContext(fs.readFileSync(MODULE, 'utf8'), sandbox, { filename: 'BANNON_GAMEPAD.js' });
const GP = fakeWindow.BANNON_GAMEPAD;
ok('module installs window.BANNON_GAMEPAD', !!GP);
ok('no live loop without navigator.getGamepads (node-safe)', !fakeWindow.__BANNON_GAMEPAD_LOOP__);

// ---------- mapping completeness vs lane K owner set ----------
const labels = Object.values(GP.MAP.buttons).map(b => b.label);
for (const lab of ['DODGE/REV', 'LIGHT ATK', 'HEAVY ATK', 'FINISHER', 'STRIKE+', 'GRAB', 'RB', 'RUN', 'MOD'])
  ok('map covers lane-K control ' + lab, labels.includes(lab));
ok('left stick = MOVE axes 0/1', JSON.stringify(GP.MAP.axes.move) === '[0,1]');
ok('right stick = APEX axes 2/3', JSON.stringify(GP.MAP.axes.apex) === '[2,3]');

// ---------- mocked pad ----------
function pad(buttons, axes) {
  const b = []; for (let i = 0; i < 17; i++) b.push({ pressed: false, value: 0 });
  for (const [i, v] of Object.entries(buttons || {})) b[+i] = typeof v === 'number' ? { pressed: v > 0, value: v } : { pressed: !!v, value: v ? 1 : 0 };
  return { id: 'MockPad (STANDARD GAMEPAD)', index: 0, connected: true, mapping: 'standard', buttons: b, axes: axes || [0, 0, 0, 0] };
}
const types = el => el.events.map(e => e.type).join(',');
function clearAll() { [...Object.values(els), ...Object.values(actBtns), ...Object.values(taunts)].forEach(e => e.events = []); winEvents.length = 0; }

// connect + badge + controls visible
GP.poll(pad());
ok('connect marks controls visible (.touch, lane-K rule)', body.classList.contains('touch'));
ok('connect shows pad badge', !!fakeDocument.getElementById('gamepadBadge'));

// face buttons: edge-only, same element/events as touch
clearAll(); GP.poll(pad({ 2: true })); GP.poll(pad({ 2: true })); GP.poll(pad({ 2: true }));
ok('Square/X -> LIGHT ATK mousedown once while held', types(actBtns.jab) === 'mousedown', types(actBtns.jab));
GP.poll(pad());
ok('release -> mouseup', types(actBtns.jab) === 'mousedown,mouseup', types(actBtns.jab));
for (const [idx, kind] of [[0, 'cross'], [1, 'grab'], [3, 'kick']]) {
  clearAll(); GP.poll(pad({ [idx]: true })); GP.poll(pad());
  ok(`btn${idx} -> ${kind} down/up`, types(actBtns[kind]) === 'mousedown,mouseup', types(actBtns[kind]));
}
// analog triggers: below threshold nothing, above fires, hold pairs
clearAll(); GP.poll(pad({ 7: 0.2 }));
ok('R2 at 0.20 (<0.35) does not fire FINISHER', actBtns.special.events.length === 0);
GP.poll(pad({ 7: 0.9 })); GP.poll(pad({ 7: 0.9 })); GP.poll(pad());
ok('R2 full -> FINISHER down/up once', types(actBtns.special) === 'mousedown,mouseup', types(actBtns.special));
clearAll(); GP.poll(pad({ 6: 0.8 })); GP.poll(pad({ 6: 0.8 }));
ok('L2 held -> DODGE/REV held (mousedown only, heldBtns path)', types(actBtns.block) === 'mousedown', types(actBtns.block));
GP.poll(pad());
ok('L2 release -> mouseup', types(actBtns.block) === 'mousedown,mouseup');
// pills
for (const [idx, id] of [[5, 'btnZone'], [4, 'btnRun']]) {
  clearAll(); GP.poll(pad({ [idx]: true })); GP.poll(pad({ [idx]: true })); GP.poll(pad());
  ok(`btn${idx} -> ${id} held pair`, types(els[id]) === 'mousedown,mouseup', types(els[id]));
}
// MOD refcount: L3 + Share both hold, one releases -> still held
clearAll(); GP.poll(pad({ 10: true })); GP.poll(pad({ 10: true, 8: true })); GP.poll(pad({ 8: true }));
ok('MOD refcount: L3 release while Share held = no mouseup', types(els.btnMod) === 'mousedown', types(els.btnMod));
GP.poll(pad());
ok('MOD refcount: last release = mouseup', types(els.btnMod) === 'mousedown,mouseup', types(els.btnMod));
// dpad taunts + pause
for (const [idx, dir] of [[12, 'up'], [13, 'down'], [14, 'left'], [15, 'right']]) {
  clearAll(); GP.poll(pad({ [idx]: true })); GP.poll(pad());
  ok(`dpad ${dir} -> taunt cluster`, types(taunts[dir]) === 'mousedown,mouseup', types(taunts[dir]));
}
clearAll(); GP.poll(pad({ 9: true })); GP.poll(pad());
ok('Start -> pauseBtn click', types(els.pauseBtn) === 'click', types(els.pauseBtn));

// sticks: deadzone, MOVE drive coords, APEX flick release
clearAll(); GP.poll(pad({}, [0.1, -0.1, 0.05, 0]));
ok('sticks inside deadzone dispatch nothing', els.joystick.events.length === 0 && els.craneStick.events.length === 0);
GP.poll(pad({}, [1, 0, 0, 0]));
let ev = els.joystick.events[els.joystick.events.length - 1];
ok('MOVE full right: mousedown at centre+46px (jsMove max)', ev.type === 'mousedown' && Math.abs(ev.clientX - 146) < 0.01 && Math.abs(ev.clientY - 500) < 0.01, JSON.stringify(ev));
GP.poll(pad({}, [0, -1, 0, 0]));
ev = winEvents[winEvents.length - 1];
ok('MOVE full up: window mousemove centre-46px y', ev.type === 'mousemove' && Math.abs(ev.clientY - 454) < 0.01, JSON.stringify(ev));
GP.poll(pad());
ok('MOVE centre: window mouseup (jsEnd path)', winEvents[winEvents.length - 1].type === 'mouseup' && !GP.state.moveOwned);
clearAll(); GP.poll(pad({}, [0, 0, 0, -1])); // APEX flick up
ev = els.craneStick.events[els.craneStick.events.length - 1];
ok('APEX full up: mousedown at centre-42px y (csMove max)', ev.type === 'mousedown' && Math.abs(ev.clientY - 258) < 0.01, JSON.stringify(ev));
GP.poll(pad());
ok('APEX release: window mouseup (csEnd flick -> BANNON_APEX.cmd path)', winEvents[winEvents.length - 1].type === 'mouseup' && !GP.state.apexOwned);
// radial rescale sanity
const r = GP.radial(0.59, 0);
ok('deadzone rescale: 0.59 raw -> ~0.50 out', r.active && Math.abs(r.x - 0.5) < 0.02, JSON.stringify(r));

// disconnect releases everything held
clearAll(); GP.poll(pad({ 4: true, 6: 0.9 }, [1, 0, 0, 1]));
GP.releaseAll();
ok('disconnect: RUN released', types(els.btnRun) === 'mousedown,mouseup', types(els.btnRun));
ok('disconnect: block released', types(actBtns.block) === 'mousedown,mouseup', types(actBtns.block));
ok('disconnect: both sticks released', !GP.state.moveOwned && !GP.state.apexOwned);

// ---------- static parity (in-repo) ----------
const dist = path.join(ROOT, 'BANNON_v150.html');
if (fs.existsSync(dist)) {
  const mod = fs.readFileSync(MODULE, 'utf8');
  for (const rel of ['BANNON_v150.html', 'index.html', 'public/index.html']) {
    const s = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    ok(rel + ' inlines gamepad module verbatim', s.includes(mod));
    for (const lab of ['DODGE/REV', 'LIGHT ATK', 'APEX LIFT', 'BANNON_GAMEPAD'])
      ok(rel + ' carries ' + lab, s.includes(lab));
  }
  const man = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/modules/manifest.json'), 'utf8'));
  ok('manifest lists BANNON_GAMEPAD.js', man.modules.some(m => m.file === 'BANNON_GAMEPAD.js'));
  const src = fs.readFileSync(path.join(ROOT, 'BANNON_v150.src.html'), 'utf8');
  ok('src.html keeps modules marker', src.includes('<!--@BANNON_MODULES@-->'));
  const cmap = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/data/controls_input_map.json'), 'utf8'));
  const gp = cmap.controls && cmap.controls.gamepad;
  ok('controls_input_map.json has gamepad section', !!gp);
  if (gp) {
    ok('input-map gamepad buttons == module MAP', JSON.stringify(gp.buttons) ===
      JSON.stringify(Object.fromEntries(Object.entries(GP.MAP.buttons).map(([i, b]) => [i, b.label]))),
      JSON.stringify(gp.buttons));
    ok('input-map positions still complete (11)', Object.keys(cmap.positions || {}).length === 11);
  }
} else console.log('  (static parity skipped: no dist under ' + ROOT + ')');

console.log(`\nGAMEPAD GATE ${fail ? 'FAIL' : 'PASS'} — ${pass} ok, ${fail} fail`);
if (fail) { console.log('fails:', fails.join('; ')); process.exit(1); }
