#!/usr/bin/env node
/* phone_play.cjs — PLAY IT LIKE THE OWNER PLAYS IT: a phone, a thumb, the buttons on the screen.
 *
 *   node tools/harness/phone_play.cjs --out <dir>                 # full repo served (APK-like)
 *   node tools/harness/phone_play.cjs --out <dir> --pages         # ONLY what pages.yml deploys today
 *   node tools/harness/phone_play.cjs --out <dir> --root <tree>   # play another checkout / worktree
 *   node tools/harness/phone_play.cjs --out <dir> --skip          # tap SKIP ENTRANCES like an impatient player
 *   node tools/harness/phone_play.cjs --out <dir> --seconds 60 --dsf 1
 *   node tools/harness/phone_play.cjs --out <dir> --site <_site dir>  # play a BUILT deploy payload exactly as uploaded
 *   node tools/harness/phone_play.cjs --out <dir> --url http://132.145.194.139/bannon/BANNON_v150.html
 *        # play the HOSTED build the owner plays, through the agent proxy (tools/harness/http_relay.cjs);
 *        # CDNs are allowed in this mode because the hosted game really loads them on the phone
 *
 * Owner, 2026-11-21: "you got to play it like phone taps and stuff not console commands ... press the
 * buttons ... like you're actually playing the game from a phone". Every earlier harness drove the
 * game with synthetic KeyboardEvents, element.click() or a direct call into a game function — none of
 * which is how a phone reaches the game. A tap on glass is a touch at a screen coordinate; whatever
 * element is on top at that coordinate gets it. If an invisible overlay sits over the stick, a
 * console-driven test still "moves" and the owner's thumb does not.
 *
 * THE RULES THIS TOOL KEEPS
 *   * INPUT is only ever CDP Input.dispatchTouchEvent at the on-screen coordinates of a real element
 *     (the browser turns that into touchstart/touchmove/touchend AND the synthesized click, exactly
 *     as a phone does). No KeyboardEvent, no .click(), no call into a game function. Ever.
 *   * Before every tap it records what elementFromPoint() returns AT THAT POINT, so a covered button
 *     is reported as COVERED BY <element>, not as "the game ignored me".
 *   * READING game state is allowed — that is measuring. Driving through state is not.
 *   * Every external request is aborted and LISTED (no CDN, no raw.githubusercontent.com), so the
 *     run shows what actually ships; `--pages` serves only the files pages.yml copies.
 *
 * WHAT IT REPORTS
 *   menu reachable · select reachable · START → first frame of the match · START → the first time
 *   the joystick actually MOVES the player (the owner's "freezes before you can do anything") ·
 *   per attack button: did the player's state change, did the opponent lose HP, did the skeleton move ·
 *   every frame gap over 150 ms with the game state at that moment · long tasks · page errors ·
 *   failed/aborted requests · screenshots at each beat (LOOK at them before believing the numbers).
 */
const { chromium, devices } = require('playwright');
const http = require('http');
const fs = require('fs');
const path = require('path');

function arg(n, d){ const i = process.argv.indexOf('--' + n); return i > 0 && process.argv[i+1] ? process.argv[i+1] : d; }
function has(n){ return process.argv.indexOf('--' + n) > 0; }
const sleep = ms => new Promise(r => setTimeout(r, ms));

const REPO = path.dirname(path.dirname(__dirname));
const REMOTE = arg('url', null);             // --url <http(s) game url>: play a hosted build through the agent proxy
const SITE = arg('site', null);              // --site <dir>: serve a built deploy payload (e.g. what pages.yml uploads) as-is
const ROOT = path.resolve(SITE || arg('root', REPO));
const OUT = path.resolve(arg('out', path.join(require('os').tmpdir(), 'bannon_phone_play')));
const PAGES = has('pages');
const SKIP = has('skip');
const SECONDS = parseFloat(arg('seconds', '45'));
const DSF = parseFloat(arg('dsf', '1'));
const PORT = parseInt(arg('port', '8931'), 10);
const CONTROL_DEADLINE_S = parseFloat(arg('control-deadline', '120'));
fs.mkdirSync(OUT, { recursive: true });

const MIME = { '.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.json':'application/json',
  '.glb':'model/gltf-binary','.gltf':'model/gltf+json','.bin':'application/octet-stream','.png':'image/png',
  '.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.mp3':'audio/mpeg','.wav':'audio/wav',
  '.ogg':'audio/ogg','.css':'text/css','.svg':'image/svg+xml','.txt':'text/plain','.wasm':'application/wasm',
  '.mp4':'video/mp4','.webm':'video/webm','.jgz':'application/octet-stream' };

// --pages serves exactly what .github/workflows/pages.yml copies into _site today, nothing else.
const PAGES_FILES = new Set(['/index.html', '/manifest.json', '/robots.txt', '/runtime-version.json',
  '/assets/icons/icon-192.png', '/assets/icons/icon-512.png', '/assets/icons/apple-touch-icon.png']);

const served = { ok: 0, missing: {} };
function serve(){
  const srv = http.createServer((req, res) => {
    let p = decodeURIComponent(req.url.split('?')[0]);
    if (p === '/') p = '/index.html';
    let f;
    if (PAGES){
      if (!PAGES_FILES.has(p)){ served.missing[p] = (served.missing[p] || 0) + 1; res.writeHead(404); return res.end('not found'); }
      f = p === '/index.html' ? path.join(ROOT, 'BANNON_v150.html') : path.join(ROOT, p);
    } else {
      f = (p === '/index.html' && !SITE) ? path.join(ROOT, 'BANNON_v150.html') : path.join(ROOT, p);
    }
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()){
      served.missing[p] = (served.missing[p] || 0) + 1; res.writeHead(404); return res.end('not found');
    }
    served.ok++;
    res.writeHead(200, { 'Content-Type': MIME[path.extname(f).toLowerCase()] || 'application/octet-stream',
                         'Access-Control-Allow-Origin': '*', 'Cache-Control': 'no-cache' });
    fs.createReadStream(f).pipe(res);
  });
  return new Promise(r => srv.listen(PORT, '127.0.0.1', () => r(srv)));
}

// ── in-page instrumentation: READ-ONLY. Installed before any game script runs. ─────────────────
function INSTR(){
  const P = window.__PP = { t0: performance.now(), frames: 0, gaps: [], longtasks: [], errors: [],
                            inputs: [], ring: [], maxRing: 2400, poseCalls: 0 };
  const now = () => performance.now() - P.t0;
  const lex = (src) => { try{ return new Function('return (typeof ' + src + '!=="undefined") ? ' + src + ' : undefined')(); }catch(e){ return undefined; } };
  P.lex = lex;
  P.phase = function(){ try{ return window.BANNON_PHASE ? window.BANNON_PHASE.state().combatPhase : null; }catch(e){ return 'ERR'; } };
  const BONES = ['LeftArm','RightArm','LeftForeArm','RightForeArm','LeftUpLeg','RightUpLeg','LeftLeg','RightLeg','Spine1','Hips'];
  const prevQ = new Map();
  function boneTravel(f){
    // Sum of rotation angle change since the previous frame over the bound GLB's key bones, degrees.
    try{
      if (!f || !f.model || !window.__boneOf) return null;
      let sum = 0, n = 0;
      for (const b of BONES){
        const bone = window.__boneOf(f.model, b); if (!bone) continue;
        const q = bone.quaternion, k = f.name + '|' + b, p = prevQ.get(k);
        if (p){ const d = Math.abs(p[0]*q.x + p[1]*q.y + p[2]*q.z + p[3]*q.w); sum += 2 * Math.acos(Math.min(1, d)) * 57.2958; }
        prevQ.set(k, [q.x, q.y, q.z, q.w]); n++;
      }
      return n ? sum : null;
    }catch(e){ return null; }
  }
  // GL draw calls per frame, counted at the GL boundary so shadow passes, the composer's post passes
  // and every material pass are included. renderer.info only ever shows the LAST render() of a frame,
  // which with a composer is one full-screen quad ("calls:1, tris:1") — useless for a phone budget.
  P.draws = { cur: 0, frames: [] };
  ['WebGLRenderingContext', 'WebGL2RenderingContext'].forEach(n => {
    const C = window[n]; if (!C) return;
    ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'drawRangeElements'].forEach(fn => {
      const o = C.prototype[fn]; if (!o) return;
      C.prototype[fn] = function(){ P.draws.cur++; return o.apply(this, arguments); };
    });
  });
  let last = 0;
  (function tick(){
    const t = now();
    P.draws.frames.push(P.draws.cur); P.draws.cur = 0;
    if (P.draws.frames.length > 600) P.draws.frames.shift();
    if (last){
      const dt = t - last;
      if (dt > 150){
        P.gaps.push({ at: +(last/1000).toFixed(2), ms: Math.round(dt), gs: lex('gameState'), phase: P.phase(),
                      frame: P.frames, draws: P.draws.frames[P.draws.frames.length - 1] });
      }
    }
    last = t; P.frames++;
    try{
      const F = lex('fighters');
      if (F && F[0]){
        const a = F[0], b = F[1];
        P.ring.push({ t: +(t/1000).toFixed(3), gs: lex('gameState'), ph: P.phase(),
          x: +(a.x||0).toFixed(3), z: +(a.z||0).toFixed(3), st: a.state, hp: a.hp, mv: a.currentMove ? (a.currentMove.name||a.currentMove.id||'?') : (a.move && (a.move.name||a.move.id)) || null,
          bt: boneTravel(a), model: !!a.model,
          bx: b ? +(b.x||0).toFixed(3) : null, bz: b ? +(b.z||0).toFixed(3) : null, bst: b ? b.state : null, bhp: b ? b.hp : null });
        if (P.ring.length > P.maxRing) P.ring.splice(0, P.ring.length - P.maxRing);
      }
    }catch(e){}
    requestAnimationFrame(tick);
  })();
  try{
    new PerformanceObserver(list => { for (const e of list.getEntries()) P.longtasks.push({ at: +((e.startTime - P.t0)/1000).toFixed(2), ms: Math.round(e.duration) }); })
      .observe({ entryTypes: ['longtask'] });
  }catch(e){}
  window.addEventListener('error', e => P.errors.push({ at: +(now()/1000).toFixed(2), msg: String(e.message || e).slice(0, 240), src: (e.filename||'').split('/').pop() + ':' + (e.lineno||'') }));
  window.addEventListener('unhandledrejection', e => P.errors.push({ at: +(now()/1000).toFixed(2), msg: 'unhandledrejection: ' + String(e.reason && (e.reason.message || e.reason)).slice(0, 240) }));
  // When does a touch actually ARRIVE in the page? (dispatch → arrival gap = main thread was blocked)
  ['touchstart','touchend','click'].forEach(type => window.addEventListener(type, e => {
    const el = e.target; P.inputs.push({ at: +(now()/1000).toFixed(3), type, target: el ? (el.id || el.className || el.tagName) + '' : null });
    if (P.inputs.length > 400) P.inputs.shift();
  }, { capture: true, passive: true }));
  // Count clip pose application on the exported entry point (module call sites). Combat also calls it
  // lexically, so this is a LOWER BOUND; bone travel (bt) is the authority on whether the body moved.
  let wrapped = false;
  const iv = setInterval(() => {
    if (wrapped) return clearInterval(iv);
    if (typeof window.studioApplyClipPose === 'function' && !window.studioApplyClipPose.__pp){
      const o = window.studioApplyClipPose;
      const w = function(){ P.poseCalls++; return o.apply(this, arguments); }; w.__pp = true;
      window.studioApplyClipPose = w; wrapped = true;
    }
  }, 50);
}

(async () => {
  const srv = await serve();
  const pixel = devices['Pixel 7'] || {};
  const relay = REMOTE ? await require('./http_relay.cjs').start({}) : null;
  const browser = await chromium.launch({ headless: true,
    ...(relay ? { proxy: { server: relay.url, bypass: '127.0.0.1,localhost' } } : {}),
    args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--no-sandbox', '--disable-dev-shm-usage',
           '--autoplay-policy=no-user-gesture-required', '--js-flags=--max-old-space-size=3072',
           // the egress middlebox resets Chromium's TLS 1.3 ClientHello (banked in CLAUDE.md); 1.2 works
           ...(relay ? ['--ssl-version-max=tls1.2'] : [])] });
  const ctx = await browser.newContext({ ...pixel, viewport: { width: 412, height: 915 }, screen: { width: 412, height: 915 },
    deviceScaleFactor: DSF, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  const cdp = await ctx.newCDPSession(page);
  const T0 = Date.now();
  const wall = () => +((Date.now() - T0) / 1000).toFixed(2);
  const beats = [];
  const log = (m, extra) => { const b = { ...(extra || {}), t: wall(), what: m }; beats.push(b); console.log(`[${b.t.toFixed(1)}s] ${m}` + (extra ? ' ' + JSON.stringify(extra) : '')); };
  const pageErrors = [], consoleErrors = [], aborted = {}, failed = [], abortedUrls = {};
  page.on('pageerror', e => pageErrors.push({ t: wall(), msg: String(e.message).split('\n')[0].slice(0, 240) }));
  page.on('console', m => { if (m.type() === 'error') consoleErrors.push({ t: wall(), msg: m.text().slice(0, 240) }); });
  page.on('requestfailed', r => { const u = r.url(); if (u.startsWith('http://127.0.0.1') || REMOTE) failed.push(u.replace(/^http:\/\/127\.0\.0\.1:\d+/, '').slice(0, 160)); });
  const httpErrors = {};
  page.on('response', r => { if (r.status() >= 400){ const k = r.status() + ' ' + r.url().split('?')[0].slice(-90); httpErrors[k] = (httpErrors[k] || 0) + 1; } });
  if (!REMOTE) await page.route('**/*', route => {
    const u = route.request().url();
    if (u.startsWith('http://127.0.0.1:' + PORT) || u.startsWith('data:') || u.startsWith('blob:')) return route.continue();
    let host = u; try{ host = new URL(u).host; }catch(e){}
    aborted[host] = (aborted[host] || 0) + 1;
    const au = u.split('?')[0]; abortedUrls[au] = (abortedUrls[au] || 0) + 1;
    return route.abort();
  });
  await page.addInitScript(INSTR);

  // ── touch primitives: CDP, at screen coordinates, exactly what a finger produces ─────────────
  const fingers = new Map();      // id -> {x,y}
  const pts = () => [...fingers.entries()].map(([id, p]) => ({ x: p.x, y: p.y, id, radiusX: 8, radiusY: 8, force: 1 }));
  async function fDown(id, x, y){ fingers.set(id, { x, y }); await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: pts() }); }
  async function fMove(id, x, y){ fingers.set(id, { x, y }); await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: pts() }); }
  async function fUp(id){ fingers.delete(id); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: pts() }); }

  // Where is it on screen, is it visible, and WHAT IS ACTUALLY ON TOP at its centre?
  async function locate(sel){
    return page.evaluate((s) => {
      const el = typeof s === 'string' ? document.querySelector(s) : null;
      if (!el) return { found: false };
      const r = el.getBoundingClientRect(), cs = getComputedStyle(el);
      const x = r.left + r.width / 2, y = r.top + r.height / 2;
      const top = document.elementFromPoint(x, y);
      const covered = !!top && top !== el && !el.contains(top);
      const desc = n => n ? (n.id ? '#' + n.id : '') + (n.className && typeof n.className === 'string' ? '.' + n.className.trim().split(/\s+/).slice(0, 3).join('.') : '') + '<' + n.tagName.toLowerCase() + '>' : null;
      return { found: true, x, y, w: r.width, h: r.height,
        visible: r.width > 2 && r.height > 2 && cs.visibility !== 'hidden' && cs.display !== 'none' && +cs.opacity > 0.05,
        pointerEvents: cs.pointerEvents, covered, topEl: desc(top) };
    }, sel).catch(e => ({ found: false, err: String(e).slice(0, 120) }));
  }
  async function tap(sel, label){
    const L = await locate(sel);
    if (!L.found || !L.visible){ log(`TAP ${label || sel}: NOT ON SCREEN`, { found: L.found, visible: L.visible }); return { ok: false, L }; }
    if (L.covered) log(`TAP ${label || sel}: COVERED by ${L.topEl}`, { x: Math.round(L.x), y: Math.round(L.y) });
    const t = wall();
    await fDown(9, L.x, L.y); await sleep(60); await fUp(9);
    return { ok: true, L, t, dispatchMs: Math.round((wall() - t) * 1000) };
  }
  const evalSafe = (fn, a) => page.evaluate(fn, a).catch(e => ({ __err: String(e).slice(0, 160) }));
  const snap = async (name) => { try{ await page.screenshot({ path: path.join(OUT, name + '.png'), timeout: 60000 }); }catch(e){ log('screenshot failed ' + name + ': ' + String(e).slice(0, 80)); } };
  const report = { root: ROOT, pages: PAGES, skip: SKIP, dsf: DSF, beats, milestones: {}, attacks: [], moves: [] };
  const M = report.milestones;

  log(REMOTE ? `playing the HOSTED build ${REMOTE}` : `serving ${PAGES ? 'PAGES payload only' : 'full tree'} from ${ROOT}`);
  await page.goto(REMOTE || `http://127.0.0.1:${PORT}/index.html`, { waitUntil: 'commit', timeout: 120000 });
  log('navigated');

  // ── 1. MENU: wait until QUICK FIGHT is on screen AND not covered (a player can tap it) ─────────
  let menuT = null;
  for (let i = 0; i < 240 && menuT === null; i++){
    const L = await locate('#btnFight');
    if (L.found && L.visible && !L.covered){ menuT = wall(); M.menuTappableS = menuT; log('menu tappable (QUICK FIGHT uncovered)'); }
    else { if (i % 10 === 0) log('menu not tappable yet', { found: L.found, visible: L.visible, covered: L.covered, topEl: L.topEl }); await sleep(500); }
  }
  const rs = await evalSafe(() => ({ readyState: document.readyState, webgl: !!document.createElement('canvas').getContext('webgl2') }));
  M.readyStateAtMenu = rs.readyState; M.webgl2 = rs.webgl;
  await snap('01_menu');
  if (menuT === null){ log('FAIL: the menu never became tappable'); return finish(); }

  // ── 2. SELECT: tap QUICK FIGHT like a thumb, wait for the select screen's START ───────────────
  await tap('#btnFight', 'QUICK FIGHT');
  let selT = null;
  for (let i = 0; i < 120 && selT === null; i++){
    const L = await locate('#csStart');
    if (L.found && L.visible){ selT = wall(); M.selectShownS = +(selT - menuT).toFixed(2); log('select screen shown', { covered: L.covered, topEl: L.topEl }); }
    else { if (i % 4 === 0){ const again = await locate('#btnFight'); if (again.found && again.visible && i > 0 && i % 8 === 0){ log('select did not open — tapping QUICK FIGHT again'); await tap('#btnFight', 'QUICK FIGHT (retry)'); } } await sleep(500); }
  }
  await sleep(1500);
  await snap('02_select');
  if (selT === null){ log('FAIL: select screen never appeared'); return finish(); }

  // ── 3. START ───────────────────────────────────────────────────────────────────────────────
  const startTap = await tap('#csStart', 'START');
  // Newer builds put a MATCH SETUP screen between the roster and the bell (#msStart, START MATCH).
  for (let i = 0; i < 20; i++){
    const ms = await locate('#msStart');
    if (ms.found && ms.visible){ await sleep(400); await tap('#msStart', 'START MATCH (match setup)'); break; }
    const gs0 = await evalSafe(() => window.__PP.lex('gameState'));
    if (gs0 === 'fight') break;
    await sleep(500);
  }
  const tStart = wall(); M.startTapS = tStart;
  let fightT = null;
  for (let i = 0; i < 240 && fightT === null; i++){
    const gs = await evalSafe(() => window.__PP.lex('gameState'));
    if (gs === 'fight'){ fightT = wall(); M.startToFightStateS = +(fightT - tStart).toFixed(2); log('gameState = fight'); }
    else await sleep(250);
  }
  await snap('03_match_start');

  // ── 4. HOW LONG UNTIL THE STICK MOVES ME? Probe with the real joystick, like a player would. ───
  const joyL = await locate('#joystick');
  log('joystick', { x: Math.round(joyL.x || 0), y: Math.round(joyL.y || 0), w: joyL.w, visible: joyL.visible, covered: joyL.covered, topEl: joyL.topEl });
  report.joystick = joyL;
  let controlT = null, probes = 0, skipTapped = false;
  const deadline = tStart + CONTROL_DEADLINE_S;
  while (controlT === null && wall() < deadline){
    if (SKIP && !skipTapped){ const s = await locate('#bannonSeqSkipAll'); if (s.found && s.visible){ await tap('#bannonSeqSkipAll', 'SKIP ENTRANCES'); skipTapped = true; M.skipTappedS = +(wall() - tStart).toFixed(2); } }
    const J = await locate('#joystick');
    if (!J.found || !J.visible){ if (probes % 5 === 0) log('joystick not on screen', { found: J.found, visible: J.visible }); probes++; await sleep(1000); continue; }
    // DIFFERENTIAL probe: the same window with NO input first, then with the stick held. During an
    // entrance the walkout moves the body on its own, so raw displacement would credit the stick with
    // the walkout's work (the first version of this tool did exactly that and reported control at 4s).
    const last = () => evalSafe(() => { const r = window.__PP.ring; return r.length ? r[r.length - 1] : null; });
    const s0 = await last(); await sleep(1100); const s1 = await last();
    const dir = probes % 2 ? -1 : 1;
    const tDown = wall();
    await fDown(1, J.x, J.y); await sleep(40); await fMove(1, J.x + dir * 30, J.y); await sleep(30); await fMove(1, J.x + dir * 45, J.y);
    await sleep(1100);
    const s2 = await last();
    await fUp(1);
    probes++;
    const d = (a, b) => (a && b && !a.__err && !b.__err) ? Math.hypot(b.x - a.x, b.z - a.z) / Math.max(0.05, b.t - a.t) : null;
    const idleV = d(s0, s1), pushV = d(s1, s2);
    const moved = (idleV != null && pushV != null) ? pushV - idleV : null;   // m/s attributable to the stick
    const rec = { tSinceStart: +(tDown - tStart).toFixed(2), stickMps: moved == null ? null : +moved.toFixed(2), idleMps: idleV == null ? null : +idleV.toFixed(2),
                  st: s2 && s2.st, gs: s2 && s2.gs, ph: s2 && s2.ph, covered: J.covered, topEl: J.topEl };
    report.moves.push(rec);
    if (probes <= 3 || probes % 5 === 0) log('stick probe', rec);
    if (moved != null && moved > 0.4){ controlT = wall(); M.startToFirstMoveS = +(controlT - tStart).toFixed(2); log('FIRST MOVEMENT FROM THE STICK', rec); }
    else await sleep(400);
  }
  await snap('04_first_control');
  // --profile N: sample the main thread for N seconds of the live match and rank self time by
  // source line. This is what answers "where does the frame go" for the JS half; GPU work in the
  // software rasteriser runs in the GPU process and shows up as main-thread IDLE, which is reported too.
  if (has('profile')){
    const secs = parseFloat(arg('profile', '12'));
    await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 1000 });
    await cdp.send('Profiler.start');
    log(`profiling ${secs}s of the match`);
    await sleep(secs * 1000);
    const { profile } = await cdp.send('Profiler.stop');
    const byId = new Map(profile.nodes.map(n => [n.id, n]));
    const self = new Map(); let total = 0;
    const dts = profile.timeDeltas || [];
    profile.samples.forEach((id, i) => {
      const n = byId.get(id); const dt = (dts[i] || 0) / 1000; total += dt;
      const cf = n.callFrame; const key = (cf.functionName || '(anon)') + ' ' + (cf.url || '').split('/').pop() + ':' + (cf.lineNumber + 1);
      self.set(key, (self.get(key) || 0) + dt);
    });
    const top = [...self.entries()].sort((a, b) => b[1] - a[1]).slice(0, 40).map(([k, ms]) => ({ fn: k, ms: Math.round(ms), pct: +(100 * ms / Math.max(1, total)).toFixed(1) }));
    report.profile = { totalMs: Math.round(total), top };
    console.log('PROFILE (self time, ' + Math.round(total) + ' ms sampled):');
    top.forEach(r => console.log('   ' + String(r.pct).padStart(5) + '%  ' + String(r.ms).padStart(6) + ' ms  ' + r.fn));
  }
  if (controlT === null){ log(`FAIL: the stick never moved the player within ${CONTROL_DEADLINE_S}s of START`); return finish(); }

  // ── 5. FIGHT: steer at the opponent with the stick, then tap the face buttons ───────────────
  const cycle = ['jab', 'cross', 'kick', 'jab', 'grab', 'cross', 'special', 'kick'];
  let ci = 0; const tEnd = wall() + SECONDS; let shot = 0;
  while (wall() < tEnd){
    const s = await evalSafe(() => {
      const r = window.__PP.ring; const c = r.length ? r[r.length - 1] : null;
      let cam = null; try{ const C = window.__PP.lex('camera'); if (C){ C.updateMatrixWorld(); const e = C.matrixWorld.elements; cam = { rx: e[0], rz: e[2], fx: -e[8], fz: -e[10] }; } }catch(err){}
      return { c, cam };
    });
    if (!s || s.__err || !s.c){ await sleep(300); continue; }
    const c = s.c;
    const dx = (c.bx || 0) - c.x, dz = (c.bz || 0) - c.z, dist = Math.hypot(dx, dz);
    const J = await locate('#joystick');
    if (dist > 1.25 && J.found && J.visible){
      // world delta -> screen stick direction through the camera's own basis. The thumb STAYS on the
      // stick between samples (a player does not tap a joystick), only its angle is updated.
      let sx = dx, sy = -dz;
      if (s.cam){ const rl = Math.hypot(s.cam.rx, s.cam.rz) || 1, fl = Math.hypot(s.cam.fx, s.cam.fz) || 1;
        sx = (dx * s.cam.rx + dz * s.cam.rz) / rl; sy = -(dx * s.cam.fx + dz * s.cam.fz) / fl; }
      const n = Math.hypot(sx, sy) || 1;
      if (!fingers.has(1)) await fDown(1, J.x, J.y);
      await fMove(1, J.x + sx / n * 44, J.y + sy / n * 44); await sleep(350);
      continue;
    }
    if (fingers.has(1)) await fUp(1);
    // in range: tap the next face button and watch what it does over the next 900 ms
    const kind = cycle[ci++ % cycle.length];
    const sel = `.act-btn[data-btn="${kind}"]`;
    const pre = await evalSafe(() => { const r = window.__PP.ring; return { i: r.length, last: r[r.length - 1], pose: window.__PP.poseCalls }; });
    const tp = await tap(sel, kind.toUpperCase());
    await sleep(900);
    const post = await evalSafe((i0) => { const r = window.__PP.ring; return { win: r.slice(Math.max(0, r.length - 60)), pose: window.__PP.poseCalls }; }, pre.i);
    const win = (post.win || []).filter(x => x.t >= (pre.last ? pre.last.t : 0));
    const states = [...new Set(win.map(x => x.st))];
    const travel = win.reduce((a, x) => a + (x.bt || 0), 0);
    const hp0 = pre.last ? pre.last.bhp : null, hp1 = win.length ? win[win.length - 1].bhp : null;
    const rec = { t: +(wall() - tStart).toFixed(2), button: kind, tapped: tp.ok, covered: tp.L && tp.L.covered, topEl: tp.L && tp.L.topEl,
      dist: +dist.toFixed(2), playerStates: states, move: (win.find(x => x.mv) || {}).mv || null,
      oppHpDelta: hp0 != null && hp1 != null ? +(hp1 - hp0).toFixed(1) : null, oppStates: [...new Set(win.map(x => x.bst))],
      boneTravelDeg: +travel.toFixed(1), framesInWindow: win.length, poseCallsDelta: (post.pose || 0) - (pre.pose || 0) };
    report.attacks.push(rec);
    log('attack', rec);
    if (shot < 4 && report.attacks.length % 3 === 1){ await snap('05_fight_' + (shot++)); }
  }
  await snap('06_end');
  return finish();

  async function finish(){
    // SCENE CENSUS — what is actually being drawn, grouped by the top-level object that owns it.
    report.census = await evalSafe(() => {
      const scene = window.__PP.lex('scene'); if (!scene) return { err: 'no scene' };
      const visibleChain = o => { for (let n = o; n; n = n.parent){ if (!n.visible) return false; } return true; };
      const groups = {}; const heavy = []; let meshes = 0, skinned = 0, tris = 0, casters = 0, instanced = 0, points = 0;
      scene.traverse(o => {
        if (!(o.isMesh || o.isPoints || o.isLine)) return;
        if (!visibleChain(o)) return;
        // group by the first TWO levels below the scene (everything lives under one arena Group)
        const chain = []; for (let n = o; n && n !== scene; n = n.parent) chain.unshift(n);
        const nm = n => n ? ((n.name || n.type) + (n.userData && n.userData.kind ? ':' + n.userData.kind : '')) : '';
        const key = nm(chain[0]) + (chain.length > 2 ? ' > ' + nm(chain[1]) : '');
        const g = groups[key] || (groups[key] = { meshes: 0, skinned: 0, tris: 0, casters: 0, instanced: 0, mats: {} });
        const geo = o.geometry; let t = 0;
        if (geo){ const idx = geo.index; const cnt = idx ? idx.count : (geo.attributes.position ? geo.attributes.position.count : 0); t = o.isMesh ? cnt / 3 : 0; }
        if (o.isInstancedMesh){ t *= o.count; g.instanced++; instanced++; }
        g.meshes++; meshes++; g.tris += t; tris += t;
        if (o.isSkinnedMesh){ g.skinned++; skinned++; }
        if (o.castShadow){ g.casters++; casters++; }
        if (o.isPoints) points++;
        heavy.push({ tris: Math.round(t), name: o.name || '', type: o.type, parent: o.parent ? (o.parent.name || o.parent.type) : '', skinned: !!o.isSkinnedMesh,
                     mat: (Array.isArray(o.material) ? 'multi' : (o.material && o.material.type)) || '' });
        const mt = Array.isArray(o.material) ? 'multi' : (o.material && o.material.type);
        g.mats[mt] = (g.mats[mt] || 0) + 1;
      });
      const top = Object.entries(groups).sort((a, b) => b[1].tris - a[1].tris).slice(0, 25)
        .map(([k, v]) => ({ k, ...v, tris: Math.round(v.tris) }));
      const R = window.__PP.lex('renderer'); let rinfo = null;
      try{ rinfo = { pr: R.getPixelRatio(), size: [R.domElement.width, R.domElement.height], shadowMap: R.shadowMap && R.shadowMap.enabled, programs: R.info.programs ? R.info.programs.length : null, geometries: R.info.memory.geometries, textures: R.info.memory.textures }; }catch(e){}
      const C = window.__PP.lex('camera'); let cam = null;
      try{ cam = { pos: C.position.toArray().map(v => +v.toFixed(2)), fov: C.fov }; }catch(e){}
      const F = window.__PP.lex('fighters'); let fs = null;
      try{ fs = F.filter(Boolean).map(f => ({ name: f.name, x: +(f.x||0).toFixed(2), z: +(f.z||0).toFixed(2), st: f.state, zone: f.zone, model: !!f.model })); }catch(e){}
      const df = window.__PP.draws.frames.filter(x => x > 0);
      df.sort((a, b) => a - b);
      heavy.sort((a, b) => b.tris - a.tris);
      return { meshes, skinned, instanced, points, tris: Math.round(tris), casters, groups: top, heaviest: heavy.slice(0, 20), renderer: rinfo, camera: cam, fighters: fs,
               drawsPerFrame: df.length ? { median: df[df.length >> 1], p90: df[Math.floor(df.length * 0.9)], max: df[df.length - 1], n: df.length } : null };
    });
    const P = await evalSafe(() => ({ frames: window.__PP.frames, gaps: window.__PP.gaps, longtasks: window.__PP.longtasks,
      errors: window.__PP.errors, inputs: window.__PP.inputs.slice(-60), poseCalls: window.__PP.poseCalls,
      perf: (window.BANNON_PERF && window.BANNON_PERF.report) ? (function(){ try{ return window.BANNON_PERF.report(); }catch(e){ return String(e); } })() : null,
      phaseLog: window.BANNON_PHASE && window.BANNON_PHASE.log ? window.BANNON_PHASE.log().slice(-40) : null }));
    report.page = P; report.pageErrors = pageErrors; report.consoleErrors = consoleErrors.slice(0, 80);
    report.abortedExternal = aborted; report.failedLocal = [...new Set(failed)].slice(0, 120);
    report.missingServed = served.missing; report.abortedUrls = abortedUrls; report.httpErrors = httpErrors;
    const gaps = (P && P.gaps) || [];
    const big = gaps.filter(g => g.ms >= 1000);
    report.summary = {
      menuTappableS: M.menuTappableS ?? null, selectShownS: M.selectShownS ?? null,
      startToFightStateS: M.startToFightStateS ?? null, startToFirstMoveS: M.startToFirstMoveS ?? null,
      attacksTapped: report.attacks.length,
      attacksThatChangedState: report.attacks.filter(a => a.playerStates.some(s => s && !/^(idle|walk|run|stance)$/.test(s))).length,
      attacksThatHurt: report.attacks.filter(a => a.oppHpDelta != null && a.oppHpDelta < 0).length,
      coveredTaps: report.attacks.filter(a => a.covered).length,
      framesTotal: P && P.frames, gapsOver150: gaps.length, gapsOver1s: big.length,
      worstGapMs: gaps.reduce((a, g) => Math.max(a, g.ms), 0),
      worstGaps: gaps.slice().sort((a, b) => b.ms - a.ms).slice(0, 12),
      pageErrors: pageErrors.length, uniquePageErrors: [...new Set(pageErrors.map(e => e.msg))].slice(0, 15),
      failedLocal: report.failedLocal.length, externalAborted: Object.keys(aborted).length,
    };
    fs.writeFileSync(path.join(OUT, 'report.json'), JSON.stringify(report, null, 1));
    console.log('\n===== PHONE PLAYTEST SUMMARY =====');
    console.log(JSON.stringify(report.summary, null, 1));
    console.log('SCENE CENSUS:', JSON.stringify(report.census && { meshes: report.census.meshes, skinned: report.census.skinned, tris: report.census.tris, casters: report.census.casters, draws: report.census.drawsPerFrame, renderer: report.census.renderer, camera: report.census.camera, fighters: report.census.fighters }));
    console.log('TOP DRAW GROUPS (by triangles):'); ((report.census && report.census.groups) || []).slice(0, 15).forEach(g => console.log('  ', JSON.stringify(g)));
    console.log('HEAVIEST MESHES:'); ((report.census && report.census.heaviest) || []).slice(0, 12).forEach(g => console.log('  ', JSON.stringify(g)));
    console.log('aborted external hosts:', JSON.stringify(aborted));
    console.log('missing local files (first 25):', JSON.stringify(Object.keys(served.missing).slice(0, 25)));
    console.log('HTTP >= 400 (first 25):', JSON.stringify(Object.entries(httpErrors).slice(0, 25)));
    console.log('report:', path.join(OUT, 'report.json'));
    await browser.close().catch(() => {}); srv.close(); if (relay) relay.close();
    process.exit(0);
  }
})().catch(e => { console.error('HARNESS ERROR', e); process.exit(2); });
