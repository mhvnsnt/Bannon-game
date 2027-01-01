/* Top Rope menu overlay — transparent over live in-match action.
   Structure: WWE 2K26 HOME/ONLINE tiles. Cursor discipline: AKI/VPG
   virtual pad (one focus for mouse/keyboard/gamepad). Flair: Def Jam
   toasts. Art: named slots only, empty = transparent, never fake art.
   Usage: TopRopeMenu.mount(el, spec, {art:{tile_play:url,...},
     onSelect(tile,screen){}, sfx:{move,confirm,back}}); .show('home')
   Muse Fringe, Jan 1 2027. Zero dependencies. */
(function (global) {
  'use strict';
  var state = { spec: null, screen: 'home', focus: 0, memory: {}, opts: {}, root: null, tiles: [] };

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function sfx(name) {
    var src = state.opts.sfx && state.opts.sfx[name];
    if (src) { try { new Audio(src).play(); } catch (e) {} }
  }
  function tilesOf(screen) {
    var s = state.spec.screens[screen] || {};
    if (s.sections) return s.sections.reduce(function (a, x) { return a.concat(x.tiles); }, []);
    return (s.tiles || []).map(function (t) {
      return typeof t === 'string' ? { id: t.toLowerCase().replace(/\s+/g, '_'), label: t } : t;
    });
  }
  function render() {
    var root = state.root, spec = state.spec, screen = state.screen;
    var s = spec.screens[screen] || {};
    root.innerHTML = '';
    root.appendChild(el('div', 'tr-scrim'));
    var top = el('div', 'tr-topbar');
    var art = state.opts.art || {};
    if (art.logo_main) {
      var img = el('img', 'tr-logo'); img.src = art.logo_main; img.alt = 'TOP ROPE';
      top.appendChild(img);
    } else {
      var lt = el('div', 'tr-logo-text'); lt.innerHTML = 'TOP <b>ROPE</b>';
      top.appendChild(lt);
    }
    top.appendChild(el('div', 'tr-profile', state.opts.profile || 'MARSNETWORK'));
    root.appendChild(top);
    root.appendChild(el('div', 'tr-title', s.title || screen.toUpperCase()));
    if (art.ad_banner) {
      var ad = el('div', 'tr-ad'), ai = el('img');
      ai.src = art.ad_banner; ai.alt = ''; ad.appendChild(ai); root.appendChild(ad);
    }
    var wrap = el('div', 'tr-tiles');
    state.tiles = tilesOf(screen);
    state.focus = Math.min(state.memory[screen] || 0, Math.max(0, state.tiles.length - 1));
    state.tiles.forEach(function (t, i) {
      var tile = el('div', 'tr-tile' + (t.disabled ? ' is-disabled' : ''));
      tile.style.animationDelay = (i * 60) + 'ms';
      tile.dataset.index = i;
      if (t.art && art[t.art]) {
        var im = el('img', 'tr-art'); im.src = art[t.art]; im.alt = '';
        tile.appendChild(im);
      }
      tile.appendChild(el('div', 'tr-label', t.label));
      if (t.sub) tile.appendChild(el('div', 'tr-sub', t.sub));
      tile.addEventListener('mouseenter', function () { setFocus(i); });
      tile.addEventListener('click', function () { setFocus(i); confirm(); });
      wrap.appendChild(tile);
    });
    root.appendChild(wrap);
    root.appendChild(el('div', 'tr-info', ''));
    var bar = el('div', 'tr-promptbar');
    bar.innerHTML = '<span><b>A</b>Confirm</span><span><b>B</b>Back</span>' +
      '<span><b>+</b>Move Cursor</span><span><b>Y</b>Information</span>';
    root.appendChild(bar);
    root.appendChild(el('div', 'tr-toast', ''));
    paintFocus();
  }
  function paintFocus() {
    var nodes = state.root.querySelectorAll('.tr-tile');
    nodes.forEach(function (n, i) { n.classList.toggle('is-focus', i === state.focus); });
    var t = state.tiles[state.focus];
    var info = state.root.querySelector('.tr-info');
    if (info && t) info.textContent = t.sub || t.label || '';
  }
  function setFocus(i) {
    if (!state.tiles.length) return;
    var next = (i + state.tiles.length) % state.tiles.length;
    if (next !== state.focus) { state.focus = next; sfx('move'); }
    state.memory[state.screen] = state.focus;
    paintFocus();
  }
  function move(dx, dy) {
    var cols = Math.max(1, Math.round(Math.min(880, innerWidth * 0.92) / 208));
    setFocus(state.focus + dx + dy * cols);
  }
  function confirm() {
    var t = state.tiles[state.focus];
    if (!t || t.disabled) return;
    var node = state.root.querySelectorAll('.tr-tile')[state.focus];
    if (node) { node.classList.add('is-press'); setTimeout(function () { node.classList.remove('is-press'); }, 160); }
    sfx('confirm');
    if (state.opts.onSelect) state.opts.onSelect(t, state.screen);
    if (t.target && state.spec.screens[t.target]) show(t.target);
  }
  function back() {
    sfx('back');
    if (state.screen !== 'home') show('home');
    else if (state.opts.onBack) state.opts.onBack();
  }
  function show(screen) { state.screen = screen; render(); }
  function toast(text) {
    var n = state.root && state.root.querySelector('.tr-toast');
    if (!n) return;
    n.textContent = text; n.classList.add('show');
    setTimeout(function () { n.classList.remove('show'); }, 3500);
  }
  function onKey(e) {
    var k = e.key.toLowerCase();
    if (k === 'arrowright' || k === 'd') move(1, 0);
    else if (k === 'arrowleft' || k === 'a') move(-1, 0);
    else if (k === 'arrowdown' || k === 's') move(0, 1);
    else if (k === 'arrowup' || k === 'w') move(0, -1);
    else if (k === 'enter' || k === ' ') confirm();
    else if (k === 'escape') back();
    else return;
    e.preventDefault();
  }
  var padPrev = [];
  function pollPad() {
    var pads = navigator.getGamepads ? navigator.getGamepads() : [];
    var p = pads && pads[0];
    if (p) {
      var b = p.buttons.map(function (x) { return x.pressed; });
      var hit = function (i) { return b[i] && !padPrev[i]; };
      if (hit(15)) move(1, 0); if (hit(14)) move(-1, 0);
      if (hit(13)) move(0, 1); if (hit(12)) move(0, -1);
      if (hit(0)) confirm(); if (hit(1)) back();
      padPrev = b;
    }
    requestAnimationFrame(pollPad);
  }
  function mount(root, spec, opts) {
    state.root = root; state.spec = spec; state.opts = opts || {};
    root.classList.add('tr-menu');
    document.addEventListener('keydown', onKey);
    if (navigator.getGamepads) requestAnimationFrame(pollPad);
    show(opts && opts.startScreen || 'home');
    return api;
  }
  var api = { mount: mount, show: show, toast: toast, setFocus: setFocus,
              confirm: confirm, back: back, _state: state };
  global.TopRopeMenu = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
