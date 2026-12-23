/* ============================================================================
   BANNON_GAMEPAD — lane Q3 (2026-12-23) — Gamepad API input.
   Owner law (lane K, PR #28): the web live-preview buttons ARE the BANNON
   buttons — 6 round face buttons (DODGE/REV, LIGHT ATK, HEAVY ATK,
   FINISHER, STRIKE+, GRAB) + MOVE joystick (left) + APEX LIFT joystick
   (right) + RB/RUN/MOD pills. A physical pad must drive THOSE controls,
   through the SAME dispatch path as touch/mouse — no parallel action
   system. So this module never calls playerAttack/zoneAction/etc. itself:
   it synthesizes the exact mousedown/mousemove/mouseup events the touch
   handlers in setupInput() already listen for, on the exact same elements
   (.act-btn[data-btn], #btnZone/#btnRun/#btnMod, #joystick, #craneStick,
   .taunt-btn). Every position/zone behaviour (ring/corner/ropes/apron/
   floor/running/springboard/grapple/down/airborne — see
   assets/data/controls_input_map.json) therefore inherits unchanged:
   e.g. RB fires btnZone's context logic (pin/climb/whip/springboard),
   APEX flick-release fires craneStick's csEnd -> BANNON_APEX.cmd, block
   press fires heldBtns['block'] + __tryReversal, mash-while-down gate
   (BANNON_CUSTOM.gateDownButton) sees pad presses exactly like taps.

   Standard-mapping pad layout (W3C "standard" mapping; PS / Xbox names):
     left stick  axes 0/1  -> MOVE joystick
     right stick axes 2/3  -> APEX LIFT joystick (flick+release = position cmd)
     btn 2  Square/X   -> jab     LIGHT ATK   (□)
     btn 0  Cross/A    -> cross   HEAVY ATK   (✕)
     btn 1  Circle/B   -> grab    GRAB        (○)
     btn 3  Triangle/Y -> kick    STRIKE+     (△)
     btn 7  R2/RT      -> special FINISHER    (★)  analog, threshold 0.35
     btn 6  L2/LT      -> block   DODGE/REV   (◇)  hold; analog, thr. 0.35
     btn 5  R1/RB      -> zone    RB pill (context: exit/climb/whip/pin/
                                   springboard takeoff) — label is literal
     btn 4  L1/LB      -> run     RUN pill (hold + MOVE direction)
     btn 10 L3         -> mod     MOD pill (hold; power/reposition)
     btn 8  Share/Back -> mod     MOD pill (alternate, refcounted)
     btn 12-15 D-pad   -> taunt cluster up/down/left/right
     btn 9  Options/Start -> pause button click
   Non-standard-mapping pads: same indices are attempted (best effort);
   axes/buttons beyond the standard set are ignored. First connected pad
   drives P1. Disconnect releases everything (no stuck RUN/block/stick).
   Kill switch: window.BANNON_GAMEPAD_OFF = true before this module runs.
   Diagnostics: window.BANNON_GAMEPAD.state.  -- Muse Cape (lane Q3)
   ============================================================================ */
(function () {
  'use strict';
  if (typeof window !== 'undefined' && window.BANNON_GAMEPAD_OFF) return;
  if (typeof window !== 'undefined' && window.BANNON_GAMEPAD) return; // idempotent

  var DEADZONE = 0.18;      // radial, rescaled so full tilt still reaches 1.0
  var TRIGGER_ON = 0.35;    // analog L2/R2 press threshold
  var MOVE_MAX = 46;        // px — must match jsMove max in setupInput()
  var APEX_MAX = 42;        // px — must match csMove max in setupInput()

  // button index -> dispatch target. kind 'act' = .act-btn[data-btn=<id>],
  // 'pill' = element id, 'taunt' = .taunt-btn[data-dir=<id>], 'pause'.
  var MAP = {
    axes: { move: [0, 1], apex: [2, 3] },
    buttons: {
      0:  { kind: 'act',   id: 'cross',   label: 'HEAVY ATK', pad: 'Cross/A' },
      1:  { kind: 'act',   id: 'grab',    label: 'GRAB',      pad: 'Circle/B' },
      2:  { kind: 'act',   id: 'jab',     label: 'LIGHT ATK', pad: 'Square/X' },
      3:  { kind: 'act',   id: 'kick',    label: 'STRIKE+',   pad: 'Triangle/Y' },
      4:  { kind: 'pill',  id: 'btnRun',  label: 'RUN',       pad: 'L1/LB' },
      5:  { kind: 'pill',  id: 'btnZone', label: 'RB',        pad: 'R1/RB' },
      6:  { kind: 'act',   id: 'block',   label: 'DODGE/REV', pad: 'L2/LT', analog: true },
      7:  { kind: 'act',   id: 'special', label: 'FINISHER',  pad: 'R2/RT', analog: true },
      8:  { kind: 'pill',  id: 'btnMod',  label: 'MOD',       pad: 'Share/Back' },
      9:  { kind: 'pause', id: 'pauseBtn',label: 'PAUSE',     pad: 'Options/Start' },
      10: { kind: 'pill',  id: 'btnMod',  label: 'MOD',       pad: 'L3' },
      12: { kind: 'taunt', id: 'up',      label: 'TAUNT UP',    pad: 'D-pad up' },
      13: { kind: 'taunt', id: 'down',    label: 'TAUNT DOWN',  pad: 'D-pad down' },
      14: { kind: 'taunt', id: 'left',    label: 'TAUNT LEFT',  pad: 'D-pad left' },
      15: { kind: 'taunt', id: 'right',   label: 'TAUNT RIGHT', pad: 'D-pad right' }
    }
  };

  var state = {
    connected: false, padId: null, padIndex: null, mapping: null,
    pressed: {},        // button index -> bool (last poll)
    targetRefs: {},     // target key -> refcount of pad buttons holding it
    moveOwned: false, apexOwned: false,
    moveVec: { x: 0, y: 0 }, apexVec: { x: 0, y: 0 },
    polls: 0, dispatches: 0
  };

  function doc() { return (typeof document !== 'undefined') ? document : null; }
  function win() { return (typeof window !== 'undefined') ? window : null; }

  function elFor(t) {
    var d = doc(); if (!d) return null;
    if (t.kind === 'act') return d.querySelector('.act-btn[data-btn="' + t.id + '"]');
    if (t.kind === 'taunt') return d.querySelector('.taunt-btn[data-dir="' + t.id + '"]');
    return d.getElementById(t.id);
  }

  function fire(el, type, x, y) {
    if (!el) return false;
    var w = win();
    var ev;
    if (w && typeof w.MouseEvent === 'function') {
      ev = new w.MouseEvent(type, { bubbles: true, cancelable: true, clientX: x || 0, clientY: y || 0 });
    } else if (doc() && doc().createEvent) {
      ev = doc().createEvent('MouseEvents');
      ev.initMouseEvent(type, true, true, w, 0, 0, 0, x || 0, y || 0, false, false, false, false, 0, null);
    } else return false;
    state.dispatches++;
    el.dispatchEvent(ev);
    return true;
  }

  // Refcounted press/release so MOD's two pad sources (L3 + Share/Back)
  // cannot release each other; the element sees one mousedown/mouseup pair,
  // exactly like one finger. Action buttons fire once per press (edge),
  // matching the touch handlers + the keyboard e.repeat guard.
  function pressTarget(t) {
    var key = t.kind + ':' + t.id;
    state.targetRefs[key] = (state.targetRefs[key] || 0) + 1;
    if (state.targetRefs[key] > 1) return;
    var el = elFor(t);
    if (t.kind === 'pause') { fire(el, 'click'); return; }
    fire(el, 'mousedown');
  }
  function releaseTarget(t) {
    var key = t.kind + ':' + t.id;
    if (!state.targetRefs[key]) return;
    state.targetRefs[key]--;
    if (state.targetRefs[key] > 0) return;
    if (t.kind === 'pause') return; // click already delivered on press
    fire(elFor(t), 'mouseup');
  }

  function radial(x, y) {
    var mag = Math.hypot(x, y);
    if (!(mag > DEADZONE)) return { x: 0, y: 0, active: false };
    var scaled = Math.min(1, (mag - DEADZONE) / (1 - DEADZONE));
    return { x: (x / mag) * scaled, y: (y / mag) * scaled, active: true };
  }

  // Drive one on-screen stick through its own mouse handlers. Ownership:
  // if a finger/mouse already holds the stick (joy/joy2 active and not
  // pad-owned) the pad does not hijack it; it takes over once free.
  function driveStick(which, vec) {
    var d = doc(), w = win(); if (!d || !w) return;
    var isMove = which === 'move';
    var el = d.getElementById(isMove ? 'joystick' : 'craneStick');
    if (!el) return;
    var owned = isMove ? state.moveOwned : state.apexOwned;
    var joyObj = isMove ? (typeof joy !== 'undefined' ? joy : null)
                        : (typeof joy2 !== 'undefined' ? joy2 : null); // engine lexical globals
    if (!owned && joyObj && joyObj.active) return; // touch/mouse holds it
    var max = isMove ? MOVE_MAX : APEX_MAX;
    if (vec.active) {
      var r = el.getBoundingClientRect();
      var cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      var px = cx + vec.x * max, py = cy + vec.y * max;
      if (!owned) { fire(el, 'mousedown', px, py); if (isMove) state.moveOwned = true; else state.apexOwned = true; }
      else fire(w, 'mousemove', px, py);
    } else if (owned) {
      // Release through window mouseup: jsEnd/csEnd run, including the
      // APEX flick -> BANNON_APEX.cmd path when the flick was decisive.
      fire(w, 'mouseup');
      if (isMove) state.moveOwned = false; else state.apexOwned = false;
    }
    if (isMove) state.moveVec = { x: vec.x, y: vec.y };
    else state.apexVec = { x: vec.x, y: vec.y };
  }

  function releaseAll() {
    Object.keys(MAP.buttons).forEach(function (i) {
      if (state.pressed[i]) { state.pressed[i] = false; releaseTarget(MAP.buttons[i]); }
    });
    driveStick('move', { x: 0, y: 0, active: false });
    driveStick('apex', { x: 0, y: 0, active: false });
  }

  function btnDown(pad, i, spec) {
    var b = pad.buttons && pad.buttons[i];
    if (!b) return false;
    if (spec.analog) return (b.value || 0) >= TRIGGER_ON || !!b.pressed && (b.value === undefined || b.value >= TRIGGER_ON);
    return !!b.pressed;
  }

  // One poll. `padOverride` is for the mocked-pad gate; live path reads
  // navigator.getGamepads() (first connected pad = P1).
  function poll(padOverride) {
    var pad = padOverride || null;
    if (!pad && typeof navigator !== 'undefined' && navigator.getGamepads) {
      var pads = navigator.getGamepads() || [];
      if (state.padIndex != null && pads[state.padIndex] && pads[state.padIndex].connected) pad = pads[state.padIndex];
      else for (var i = 0; i < pads.length; i++) if (pads[i] && pads[i].connected) { pad = pads[i]; break; }
    }
    state.polls++;
    if (!pad) {
      if (state.connected) { releaseAll(); state.connected = false; state.padId = null; state.padIndex = null; badge(null); }
      return state;
    }
    if (!state.connected || state.padIndex !== pad.index) {
      state.connected = true; state.padId = pad.id || 'gamepad';
      state.padIndex = (pad.index != null ? pad.index : 0);
      state.mapping = pad.mapping || '';
      markControlsVisible(); badge(state.padId);
    }
    var ax = pad.axes || [];
    driveStick('move', radial(ax[MAP.axes.move[0]] || 0, ax[MAP.axes.move[1]] || 0));
    driveStick('apex', radial(ax[MAP.axes.apex[0]] || 0, ax[MAP.axes.apex[1]] || 0));
    Object.keys(MAP.buttons).forEach(function (i) {
      var down = btnDown(pad, +i, MAP.buttons[i]);
      if (down && !state.pressed[i]) { state.pressed[i] = true; pressTarget(MAP.buttons[i]); }
      else if (!down && state.pressed[i]) { state.pressed[i] = false; releaseTarget(MAP.buttons[i]); }
    });
    return state;
  }

  function markControlsVisible() {
    // Same visibility contract as first touch (lane K): owner buttons +
    // both joysticks + pills show. Reuses the .touch rules, adds nothing new.
    var d = doc();
    if (d && d.body && d.body.classList) d.body.classList.add('touch');
  }

  function badge(padId) {
    var d = doc(); if (!d || !d.body) return;
    var el = d.getElementById('gamepadBadge');
    if (!padId) { if (el) el.style.display = 'none'; return; }
    if (!el) {
      el = d.createElement('div'); el.id = 'gamepadBadge';
      el.style.cssText = 'position:absolute;left:50%;transform:translateX(-50%);bottom:calc(6px + var(--safe-bot,0px));z-index:21;pointer-events:none;font:700 10px/1.4 Montserrat,sans-serif;letter-spacing:1px;color:#ffd24a;background:rgba(0,0,0,.55);border:1px solid rgba(255,210,74,.5);border-radius:999px;padding:3px 10px;white-space:nowrap;max-width:96vw;overflow:hidden;text-overflow:ellipsis';
      d.body.appendChild(el);
    }
    el.textContent = 'PAD: ' + padId + ' · L-STICK MOVE · R-STICK APEX · L1 RUN · R1 RB · L2 DODGE/REV · R2 FINISHER';
    el.style.display = 'block';
  }

  var api = { MAP: MAP, state: state, poll: poll, releaseAll: releaseAll,
              radial: radial, DEADZONE: DEADZONE, TRIGGER_ON: TRIGGER_ON };
  if (typeof window !== 'undefined') window.BANNON_GAMEPAD = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;

  // Live loop: only in a real browser with the Gamepad API. rAF keeps pad
  // latency at frame rate; polling with no pad connected is one cheap call.
  var w = win();
  if (w && typeof navigator !== 'undefined' && navigator.getGamepads && !w.__BANNON_GAMEPAD_LOOP__) {
    w.__BANNON_GAMEPAD_LOOP__ = true;
    w.addEventListener('gamepadconnected', function (e) {
      state.padIndex = e.gamepad ? e.gamepad.index : state.padIndex;
      markControlsVisible();
    });
    w.addEventListener('gamepaddisconnected', function () { releaseAll(); state.connected = false; state.padId = null; state.padIndex = null; badge(null); });
    var loop = function () { try { poll(); } catch (e) {} w.requestAnimationFrame(loop); };
    if (w.requestAnimationFrame) w.requestAnimationFrame(loop);
    else setInterval(function () { try { poll(); } catch (e) {} }, 16);
  }
})();
