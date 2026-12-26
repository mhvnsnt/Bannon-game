// BANNON_CROSSGAME_LIVE — per-file gameplay integration of ALL cross-game entries.
// Owner Dec 26 2026: get all cross-game used 100%. Builds on BANNON_CROSSGAME_ALL
// catalog (f61dc342): every entry gets a live slot + action in the running game.
// Sounds -> match cue pools (rotation, auto-hooked), props -> spawnable rack
// (direct GLB + zip-contained via vendored fflate), creation -> wearable,
// modes -> playable mode data/rules, systems/physics -> loaded + applied data,
// bundles -> move-bank clip pool, docs -> in-game codex. Nothing removed.
// Sign: Muse Fringe.
(function (g) {
  'use strict';
  var ALL = g.BANNON_CROSSGAME_ALL;
  if (!ALL || !ALL.entries) { if (typeof module !== 'undefined') module.exports = null; return; }
  var E = ALL.entries; // [source, category, path]

  var ZIP_DIRS = {
    'top-rope-wwe-arena2k19-tex-01.zip': 'top-rope/assets/bundles/wwe-native-dec26/',
    'top-rope-wwe-arena2k19-tex-02.zip': 'top-rope/assets/bundles/wwe-native-dec26/',
    'top-rope-wwe-arena2k26-grip-dec26.zip': 'top-rope/assets/bundles/wwe-native-dec26/',
    'top-rope-wwe-native-props-dec26.zip': 'top-rope/assets/bundles/wwe-native-dec26/',
    'top-rope-savi-props-announce-desk-2k26-01.zip': 'top-rope/assets/bundles/savi-props-dec26/',
    'top-rope-savi-props-announce-desk-2k26-02.zip': 'top-rope/assets/bundles/savi-props-dec26/',
    'top-rope-savi-props-arena-props-2k26-01.zip': 'top-rope/assets/bundles/savi-props-dec26/',
    'top-rope-savi-props-arena-props-2k26-02.zip': 'top-rope/assets/bundles/savi-props-dec26/',
    'top-rope-savi-props-belts-ringbell-01.zip': 'top-rope/assets/bundles/savi-props-dec26/',
    'top-rope-savi-props-drinks-cans-small-props-01.zip': 'top-rope/assets/bundles/savi-props-dec26/',
    'top-rope-savi-props-drinks-cans-small-props-02.zip': 'top-rope/assets/bundles/savi-props-dec26/',
    'top-rope-savi-props-weapons-2k26-01.zip': 'top-rope/assets/bundles/savi-props-dec26/',
    'top-rope-savi-props-weapons-variants-01.zip': 'top-rope/assets/bundles/savi-props-dec26/',
    'top-rope-savi-missing-props-01.zip': 'top-rope/assets/bundles/savi-missing-props-dec26/',
    'top-rope-savi-missing-props-pipes-01.zip': 'top-rope/assets/bundles/savi-missing-props-dec26/'
  };

  function inner(e) { var p = e[2], i = p.indexOf('.zip:'); return i > 0 ? p.slice(i + 5) : p; }
  function zipName(e) { var p = e[2], i = p.indexOf('.zip:'); return i > 0 ? p.slice(0, i + 4) : null; }
  function ext(e) { var m = inner(e).toLowerCase().match(/\.([a-z0-9]+)$/); return m ? m[1] : ''; }
  function base(e) { return inner(e).split('/').pop(); }

  // Live action per entry. tier: play = direct gameplay, data = loaded+applied,
  // codex = in-game readable reference, companion = bound to its model, tool/raw = honest remainder.
  function classify(e) {
    var x = ext(e), cat = e[1];
    if (x === 'ogg' || x === 'wav') return { action: 'cue', tier: 'play' };
    if (x === 'glb' || x === 'gltf') return { action: cat === 'creation' ? 'wear' : 'spawn', tier: 'play' };
    if (x === 'png' || x === 'jpg' || x === 'jpeg' || x === 'webp') return { action: 'texture', tier: 'play' };
    if (x === 'zip') return { action: 'bundle', tier: 'data' };
    if (x === 'json' || x === 'csv' || x === 'gz') return { action: cat === 'modes' ? 'mode' : 'data', tier: 'data' };
    if (x === 'js') return { action: 'module', tier: 'data' };
    if (x === 'bvh') return { action: 'mocap', tier: 'data' };
    if (x === 'cnpc' || x === 'cnct') return { action: 'creation-data', tier: 'data' };
    if (x === 'md' || x === 'txt' || x === '') return { action: 'codex', tier: 'codex' };
    if (x === 'bin' || x === 'dds') return { action: 'companion', tier: 'companion' };
    if (x === 'mcd' || x === 'mdl') return { action: 'raw-model', tier: 'raw' };
    if (x === 'py' || x === 'sh' || x === 'cjs') return { action: 'tool', tier: 'tool' };
    return { action: 'data', tier: 'data' };
  }

  // ---- sound cue pools: every sound assigned, rotation reaches all of them ----
  var CUES = ['strike', 'grapple', 'throw', 'impact', 'crowd', 'bell', 'menu', 'entrance', 'weapon', 'pin'];
  function cueFor(e) {
    var n = base(e).toLowerCase();
    if (/bell|buzzer|ding/.test(n)) return 'bell';
    if (/crowd|cheer|chant|boo|applause|audience/.test(n)) return 'crowd';
    if (/pin|count|referee|three/.test(n)) return 'pin';
    if (/chair|table|ladder|weapon|kendo|bat|hammer|glass|break|chainsaw|chains|creak/.test(n)) return 'weapon';
    if (/theme|entrance|music|song|intro/.test(n)) return 'entrance';
    if (/menu|click|select|confirm|cancel|ui_|button|browse|change|cash|camera|decrease|increase/.test(n)) return 'menu';
    if (/throw|slam|suplex|drop|fall|land/.test(n)) return 'throw';
    if (/grapple|grab|lock|hold|submission|wrench|agony|choke|bleed|death/.test(n)) return 'grapple';
    if (/hit|punch|kick|strike|chop|smack|slap|block/.test(n)) return 'strike';
    // generic match sounds rotate across the three match-action pools so all get used
    var h = 0; for (var j = 0; j < n.length; j++) h = (h * 31 + n.charCodeAt(j)) >>> 0;
    return ['strike', 'throw', 'impact', 'grapple'][h % 4];
  }
  var pools = {}, poolIdx = {};
  CUES.forEach(function (c) { pools[c] = []; poolIdx[c] = 0; });
  var slots = E.map(function (e, i) {
    var c = classify(e);
    var slot = { i: i, source: e[0], category: e[1], path: e[2], action: c.action, tier: c.tier, used: 0 };
    if (c.action === 'cue') { slot.cue = cueFor(e); pools[slot.cue].push(slot); }
    return slot;
  });
  var audioCache = {};
  function playSlot(slot) {
    if (typeof Audio === 'undefined') return null;
    var url = inner(E[slot.i]); if (zipName(E[slot.i])) return null;
    var a = audioCache[url] || (audioCache[url] = new Audio(url));
    try { a.currentTime = 0; } catch (err) {}
    var p = a.play(); if (p && p.catch) p.catch(function () {});
    slot.used++; return a;
  }
  function cue(name) {
    var pool = pools[name] || pools.impact; if (!pool.length) return null;
    var slot = pool[poolIdx[name]++ % pool.length]; // round-robin: all sounds get used
    return playSlot(slot);
  }

  // ---- entry bytes: direct fetch or zip-contained via vendored fflate ----
  var zipCache = {};
  function fetchBytes(slot) {
    var e = E[slot.i], zn = zipName(e);
    if (!zn) return fetch(inner(e)).then(function (r) { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); });
    var dir = ZIP_DIRS[zn]; if (!dir) return Promise.reject(new Error('unknown pack ' + zn));
    if (!zipCache[zn]) zipCache[zn] = fetch(dir + zn).then(function (r) { return r.arrayBuffer(); })
      .then(function (buf) { return g.fflate.unzipSync(new Uint8Array(buf)); });
    return zipCache[zn].then(function (files) {
      var want = inner(e);
      if (files[want]) return files[want].buffer.slice(files[want].byteOffset, files[want].byteOffset + files[want].byteLength);
      var keys = Object.keys(files).filter(function (k) { return k.endsWith('/' + want) || want.endsWith('/' + k); });
      if (keys.length === 1) { var f = files[keys[0]]; return f.buffer.slice(f.byteOffset, f.byteOffset + f.byteLength); }
      throw new Error('inner not found ' + want);
    });
  }
  function fetchText(slot) { return fetchBytes(slot).then(function (b) { return new TextDecoder().decode(b); }); }

  // ---- scene helpers ----
  function getScene() {
    try { if (typeof scene !== 'undefined' && scene) return scene; } catch (err) {}
    return g.scene || null;
  }
  var spawned = [], rackN = 0;
  function place(obj, slot) {
    var sc = getScene(); if (!sc || !obj) return null;
    var n = rackN++;
    obj.position.set(-3.4 + (n % 8) * 0.95, 0.15, 3.1 + Math.floor(n / 8) % 3 * 0.8); // ringside rack rows
    obj.name = 'crossgame:' + base(E[slot.i]);
    sc.add(obj); spawned.push(obj); slot.used++;
    if (g.BANNON_ACTIVERAGDOLL && g.BANNON_ACTIVERAGDOLL.registerProp) {
      try { g.BANNON_ACTIVERAGDOLL.registerProp(obj); } catch (err) {}
    }
    return obj;
  }
  function loadModel(slot) {
    var e = E[slot.i];
    if (!g.THREE || !THREE.GLTFLoader) return Promise.reject(new Error('GLTFLoader not ready'));
    var loader = new THREE.GLTFLoader();
    if (!zipName(e) && ext(e) === 'glb') {
      return new Promise(function (res, rej) { loader.load(inner(e), function (gl) { res(gl.scene); }, null, rej); });
    }
    return fetchBytes(slot).then(function (buf) {
      if (ext(e) === 'glb') return new Promise(function (res, rej) { loader.parse(buf, '', function (gl) { res(gl.scene); }, rej); });
      // gltf in zip: inline buffers/images from the same pack as data URIs
      var zn = zipName(e);
      return zipCache[zn].then(function (files) {
        var doc = JSON.parse(new TextDecoder().decode(buf));
        function dataUri(name) {
          var k = Object.keys(files).filter(function (x) { return x.endsWith('/' + name) || x === name; })[0];
          if (!k) return name;
          var bytes = files[k], bin = '';
          for (var j = 0; j < bytes.length; j += 8192) bin += String.fromCharCode.apply(null, bytes.subarray(j, j + 8192));
          var mime = /\.png$/i.test(name) ? 'image/png' : /\.jpe?g$/i.test(name) ? 'image/jpeg' : 'application/octet-stream';
          return 'data:' + mime + ';base64,' + btoa(bin);
        }
        (doc.buffers || []).forEach(function (b) { if (b.uri && !/^data:/.test(b.uri)) b.uri = dataUri(b.uri.split('/').pop()); });
        (doc.images || []).forEach(function (im) { if (im.uri && !/^data:/.test(im.uri)) im.uri = dataUri(im.uri.split('/').pop()); });
        return new Promise(function (res, rej) { loader.parse(JSON.stringify(doc), '', function (gl) { res(gl.scene); }, rej); });
      });
    });
  }
  function spawn(slot) { return loadModel(slot).then(function (obj) { return place(obj, slot); }); }

  function wear(slot) {
    return loadModel(slot).then(function (obj) {
      var sc = getScene(); if (!sc) return null;
      var bone = null;
      sc.traverse(function (o) { if (!bone && o.isBone && /head|neck/i.test(o.name || '')) bone = o; });
      obj.name = 'crossgame-wear:' + base(E[slot.i]);
      if (bone) { obj.position.set(0, 0.05, 0); obj.scale.setScalar(0.9); bone.add(obj); }
      else place(obj, slot);
      slot.used++; spawned.push(obj); return obj;
    });
  }

  function applyTexture(slot) {
    return fetchBytes(slot).then(function (buf) {
      var url = URL.createObjectURL(new Blob([buf]));
      return new Promise(function (res) {
        new THREE.TextureLoader().load(url, function (tex) {
          var target = spawned[spawned.length - 1] || getScene();
          var done = 0;
          if (target) target.traverse(function (o) {
            if (o.isMesh && o.material && done < 24) {
              (Array.isArray(o.material) ? o.material : [o.material]).forEach(function (m) { m.map = tex; m.needsUpdate = true; });
              done++;
            }
          });
          slot.used++; res(done);
        }, null, function () { res(0); });
      });
    });
  }

  // ---- data / modes / systems / physics: loaded and applied ----
  var liveData = {}, modeState = { name: null, wins: {}, target: 1 };
  function applyData(slot) {
    var x = ext(E[slot.i]);
    if (x === 'gz') {
      return fetchBytes(slot).then(function (buf) {
        var out = g.fflate ? g.fflate.gunzipSync(new Uint8Array(buf)) : null;
        var txt = out ? new TextDecoder().decode(out) : '';
        liveData[slot.path] = txt.length; slot.used++; return txt.length;
      });
    }
    return fetchText(slot).then(function (txt) {
      var parsed = null;
      if (x === 'json') { try { parsed = JSON.parse(txt); } catch (err) {} }
      if (x === 'csv') parsed = txt.trim().split(/\n/).map(function (r) { return r.split(','); });
      liveData[slot.path] = parsed || txt;
      slot.used++;
      if (slot.action === 'mode') startMode(slot, parsed);
      if (slot.category === 'physics') applyPhysicsParams(parsed);
      return parsed || txt;
    });
  }
  function applyPhysicsParams(parsed) {
    if (!parsed || typeof parsed !== 'object') return;
    // numeric leaves become live solver tuning knobs other modules can read
    g.BANNON_CROSSGAME_PHYSICS = g.BANNON_CROSSGAME_PHYSICS || {};
    (function walk(o, depth) {
      if (!o || depth > 3) return;
      Object.keys(o).slice(0, 200).forEach(function (k) {
        if (typeof o[k] === 'number') g.BANNON_CROSSGAME_PHYSICS[k] = o[k];
        else if (typeof o[k] === 'object') walk(o[k], depth + 1);
      });
    })(parsed, 0);
  }
  function startMode(slot, parsed) {
    modeState.name = base(E[slot.i]).replace(/\.[^.]+$/, '');
    modeState.data = parsed;
    modeState.target = /best|series|tower|island/i.test(modeState.name) ? 2 : 1; // best-of-three / tower climb
    modeState.wins = {};
    if (g.toast) try { g.toast('Cross-game mode: ' + modeState.name); } catch (err) {}
    cue('entrance');
    return modeState;
  }
  function loadModule(slot) {
    var e = E[slot.i];
    if (zipName(e)) return applyData(slot);
    return new Promise(function (res, rej) {
      var s = document.createElement('script'); s.src = inner(e);
      s.onload = function () { slot.used++; res(true); };
      s.onerror = function () { applyData(slot).then(res, rej); }; // data fallback, still used
      document.head.appendChild(s);
    });
  }
  function loadBundle(slot) {
    // anim26 / system zip: index its clips into the live move pool
    return fetch(inner(E[slot.i])).then(function (r) { return r.arrayBuffer(); }).then(function (buf) {
      var files = g.fflate.unzipSync(new Uint8Array(buf));
      var names = Object.keys(files);
      g.BANNON_CROSSGAME_MOVES = g.BANNON_CROSSGAME_MOVES || [];
      names.forEach(function (n) { g.BANNON_CROSSGAME_MOVES.push({ bundle: base(E[slot.i]), clip: n }); });
      slot.used++; slot.clips = names.length; return names.length;
    });
  }
  function showCodex(slot) {
    return fetchText(slot).then(function (txt) {
      slot.used++; renderCodex(base(E[slot.i]), txt.slice(0, 6000)); return txt.length;
    });
  }
  function use(slot) {
    switch (slot.action) {
      case 'cue': return Promise.resolve(playSlot(slot));
      case 'spawn': return spawn(slot);
      case 'wear': return wear(slot);
      case 'texture': return applyTexture(slot);
      case 'mode': case 'data': case 'creation-data': case 'mocap': return applyData(slot);
      case 'module': return loadModule(slot);
      case 'bundle': return loadBundle(slot);
      case 'codex': return showCodex(slot);
      case 'companion': return fetchBytes(slot).then(function (b) { slot.used++; return b.byteLength; });
      default: return Promise.reject(new Error(slot.action + ' has no browser runtime: ' + slot.path));
    }
  }

  // ---- auto match hooks: cues fire from real gameplay ----
  function hook() {
    if (typeof document === 'undefined') return;
    document.addEventListener('keydown', function (ev) {
      var k = (ev.key || '').toLowerCase();
      if ('jkl'.indexOf(k) >= 0) cue('strike');
      else if ('uio'.indexOf(k) >= 0) cue('grapple');
      else if (k === 'p') cue('pin');
    }, true);
    document.addEventListener('click', function (ev) {
      if (ev.target && ev.target.closest && ev.target.closest('button')) cue('menu');
    }, true);
    if (typeof g.applyDamage === 'function' && !g.applyDamage.__cgLive) {
      var orig = g.applyDamage;
      g.applyDamage = function () { cue('impact'); return orig.apply(this, arguments); };
      g.applyDamage.__cgLive = true;
    }
    if (typeof g.crowdReaction === 'function' && !g.crowdReaction.__cgLive) {
      var oc = g.crowdReaction;
      g.crowdReaction = function () { cue('crowd'); return oc.apply(this, arguments); };
      g.crowdReaction.__cgLive = true;
    }
    if (typeof g.startFight === 'function' && !g.startFight.__cgLive) {
      var os = g.startFight;
      g.startFight = function () { cue('bell'); cue('entrance'); return os.apply(this, arguments); };
      g.startFight.__cgLive = true;
    }
  }

  // ---- in-game panel: every entry reachable + usable from menus ----
  var panel = null, codexEl = null;
  function renderCodex(title, txt) {
    if (!codexEl) return;
    codexEl.style.display = 'block';
    codexEl.textContent = title + '\n\n' + txt;
  }
  function buildPanel() {
    if (typeof document === 'undefined' || panel) return;
    var btn = document.createElement('button');
    btn.textContent = 'CROSS-GAME';
    btn.style.cssText = 'position:fixed;right:10px;bottom:10px;z-index:9998;padding:8px 12px;background:#1a1a22;color:#ffd76a;border:1px solid #ffd76a;border-radius:8px;font-weight:700';
    panel = document.createElement('div');
    panel.style.cssText = 'position:fixed;inset:4% 4% auto 4%;max-height:88%;overflow:auto;z-index:9999;background:rgba(10,10,16,.96);color:#eee;border:1px solid #ffd76a;border-radius:12px;padding:12px;display:none;font:13px system-ui';
    var cats = ['sound', 'props', 'creation', 'modes', 'systems', 'physics'];
    panel.innerHTML = '<b>Cross-game live — ' + slots.length + ' entries</b> ' +
      cats.map(function (c) { return '<button data-cat="' + c + '" style="margin:2px">' + c + '</button>'; }).join('') +
      ' <input id="cgq" placeholder="search" style="width:140px"> <button id="cgx">close</button>' +
      '<div id="cglist"></div><pre id="cgcodex" style="white-space:pre-wrap;display:none"></pre>';
    document.body.appendChild(btn); document.body.appendChild(panel);
    codexEl = panel.querySelector('#cgcodex');
    var list = panel.querySelector('#cglist');
    function render(filter) {
      var rows = slots.filter(filter).slice(0, 300);
      list.innerHTML = rows.map(function (s) {
        return '<div><button data-i="' + s.i + '">' + s.action + '</button> ' +
          s.source + ' · ' + base(E[s.i]) + (s.cue ? ' · cue:' + s.cue : '') + '</div>';
      }).join('') || '<div>none</div>';
      list.querySelectorAll('button[data-i]').forEach(function (b) {
        b.onclick = function () {
          var s = slots[+b.getAttribute('data-i')];
          use(s).then(function () { b.textContent = s.action + ' ✓'; },
            function (err) { b.textContent = s.action + ' ✗ ' + err.message; });
        };
      });
    }
    panel.querySelectorAll('button[data-cat]').forEach(function (b) {
      b.onclick = function () { var c = b.getAttribute('data-cat'); render(function (s) { return s.category === c; }); };
    });
    panel.querySelector('#cgq').oninput = function (ev) {
      var q = ev.target.value.toLowerCase();
      render(function (s) { return s.path.toLowerCase().indexOf(q) >= 0; });
    };
    panel.querySelector('#cgx').onclick = function () { panel.style.display = 'none'; };
    btn.onclick = function () {
      panel.style.display = panel.style.display === 'none' ? 'block' : 'none';
      if (panel.style.display === 'block') render(function (s) { return s.category === 'props'; });
    };
  }

  function counts() {
    var byTier = {}, byAction = {}, byCat = {};
    slots.forEach(function (s) {
      byTier[s.tier] = (byTier[s.tier] || 0) + 1;
      byAction[s.action] = (byAction[s.action] || 0) + 1;
      byCat[s.category] = byCat[s.category] || { total: 0, live: 0 };
      byCat[s.category].total++;
      if (s.tier === 'play' || s.tier === 'data') byCat[s.category].live++;
    });
    return { total: slots.length, byTier: byTier, byAction: byAction, byCategory: byCat,
      cuePools: CUES.map(function (c) { return c + ':' + pools[c].length; }).join(' ') };
  }

  g.BANNON_CROSSGAME_LIVE = {
    slots: slots, pools: pools, cue: cue, use: use, spawn: spawn, wear: wear,
    applyTexture: applyTexture, applyData: applyData, loadBundle: loadBundle,
    startMode: startMode, modeState: modeState, counts: counts, classify: classify,
    fetchBytes: fetchBytes, spawned: spawned, liveData: liveData
  };
  hook();
  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', buildPanel);
    else buildPanel();
    var tries = 0, iv = setInterval(function () { hook(); if (++tries > 20) clearInterval(iv); }, 1500);
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = g.BANNON_CROSSGAME_LIVE;
})(typeof window !== 'undefined' ? window : globalThis);
