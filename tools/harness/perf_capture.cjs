// Bannon CORE FIX lane C (2026-12-17): performance A/B + smooth 30fps capture.
//
// Serves the working tree it lives in (tools/harness/ -> repo root) over
// localhost, boots with ?capture=pause so arena/model loading is not blocked
// by SwiftShader renders, starts a real match, then in ONE session, same
// scene/tier/viewport:
//   A. legacy clamped loop   (window.LOOP_SUBSTEP=false)  - the "before"
//   B. fixed-step accumulator (default)                   - the "after"
//   C. legacy again (drift check)
// measuring render FPS, game-time speed (game s per wall s), sim/render ms.
// Then enables offline capture and steps exactly 1/30 s of game time per
// screenshot (default 150 frames = 5 s), however long each render takes,
// and encodes a 30 fps mp4 with ffmpeg. Arena/models/quality defaults are
// NOT downgraded: no phone-LOD arena, tier pinned to the device class this box is (POTATO, like a phone opening tier), no shadows-off beyond that tier.
// Capture resolution is the viewport choice below and is reported as such.
//
// Usage: node tools/harness/perf_capture.cjs
// Env: CAPTURE_FRAMES=150 VIEW_W=640 VIEW_H=360 AB_SECONDS=25 OUT_DIR=perf-out
//      CHROME=/path/to/chrome PLAYWRIGHT_CORE=/path/to/playwright-core
//      SKIP_AB=1 SKIP_CAPTURE=1 OVERLAY=1
const http = require('http'), fs = require('fs'), path = require('path');
const { execFileSync } = require('child_process');

let chromium;
try { ({ chromium } = require(process.env.PLAYWRIGHT_CORE || 'playwright-core')); }
catch (_) { ({ chromium } = require(path.join(process.env.HOME, 'workspace/bannon/work/tools/node_modules/playwright-core'))); }

const ROOT = process.env.GAME_ROOT || path.resolve(__dirname, '..', '..');
const OUT = process.env.OUT_DIR || path.join(ROOT, 'perf-out');
const FRAMES = +(process.env.CAPTURE_FRAMES || 150);
const VW = +(process.env.VIEW_W || 640), VH = +(process.env.VIEW_H || 360);
const AB_S = +(process.env.AB_SECONDS || 25);
fs.mkdirSync(OUT, { recursive: true });

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript',
  '.json': 'application/json', '.glb': 'model/gltf-binary', '.gltf': 'model/gltf+json',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp',
  '.css': 'text/css', '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.ogg': 'audio/ogg',
  '.m4a': 'audio/mp4', '.svg': 'image/svg+xml', '.wasm': 'application/wasm',
  '.txt': 'text/plain', '.bin': 'application/octet-stream' };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]);
  if (p === '/') p = '/BANNON_v150.html';
  const f = path.join(ROOT, p.replace(/^\//, ''));
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) {
    res.writeHead(404); res.end('nf'); return;
  }
  const size = fs.statSync(f).size;
  const type = MIME[path.extname(f).toLowerCase()] || 'application/octet-stream';
  const range = req.headers.range && req.headers.range.match(/bytes=(\d+)-(\d*)/);
  if (range) {
    const start = +range[1], end = range[2] ? +range[2] : size - 1;
    res.writeHead(206, { 'Content-Type': type, 'Content-Range': `bytes ${start}-${end}/${size}`,
      'Accept-Ranges': 'bytes', 'Content-Length': end - start + 1 });
    fs.createReadStream(f, { start, end }).pipe(res);
  } else {
    res.writeHead(200, { 'Content-Type': type, 'Content-Length': size,
      'Accept-Ranges': 'bytes', 'Cache-Control': 'no-store' });
    fs.createReadStream(f).pipe(res);
  }
});

const t0 = Date.now();
const ts = () => ((Date.now() - t0) / 1000).toFixed(1) + 's';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const log = (...a) => console.log(ts(), ...a);

function chromeExe() {
  const cands = [process.env.CHROME,
    process.env.PLAYWRIGHT_BROWSERS_PATH && path.join(process.env.PLAYWRIGHT_BROWSERS_PATH,
      'chromium_headless_shell-1259/chrome-headless-shell-linux64/chrome-headless-shell'),
    path.join(process.env.HOME, 'workspace/bannon-corefix-perf-work/.browsers/chromium_headless_shell-1259/chrome-headless-shell-linux64/chrome-headless-shell'),
    path.join(process.env.HOME, '.cache/ms-playwright/chromium_headless_shell-1259/chrome-headless-shell-linux64/chrome-headless-shell'),
    path.join(process.env.HOME, '.cache/ms-playwright/chromium-1259/chrome-linux64/chrome'),
    '/opt/pw-browsers/chromium-1194/chrome-linux/chrome'];
  return cands.find(c => c && fs.existsSync(c));
}

(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const port = server.address().port;
  const proxy = process.env.https_proxy || process.env.HTTPS_PROXY || process.env.http_proxy;
  const exe = chromeExe();
  log('root', ROOT, 'chrome', exe || '(playwright default)', 'viewport', VW + 'x' + VH);
  const browser = await chromium.launch({
    executablePath: exe, headless: true,
    proxy: proxy ? { server: proxy, bypass: '127.0.0.1,localhost' } : undefined,
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle',
      '--use-angle=swiftshader', '--enable-unsafe-swiftshader',
      '--autoplay-policy=no-user-gesture-required',
      '--js-flags=--max-old-space-size=768']
  });
  const ctx = await browser.newContext({ viewport: { width: VW, height: VH }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  await page.addInitScript(() => {
    // Harness only: shader pre-warm timers fire synchronously inside capture
    // steps and compile the whole scene on SwiftShader (minutes). Capture
    // compiles on its first rendered frame anyway; defaults untouched.
    window.PERF_PREWARM = false;
    // Harness device-tier choice (game default untouched): this GPU-less
    // SwiftShader box is a POTATO-class device, like a phone opening tier.
    // Booting at HIGH measured 7-22 s/frame and tier-drop recompile storms
    // that measure shader compilation, not the loop. Arena/models/crowd
    // stay full default; only the game's own perf tier is pinned, and the
    // tier re-apply after arena attach is still exercised.
    window.BANNON_PERF_TIER = 4;
    // Auto-tier stays ON (hard-stall drops are part of the game); the
    // POTATO->MEDIUM fight-start raise was perf_match, fixed in-game
    // 2026-12-17 to never raise above the opening tier.
    window.__raf = [];
    const meter = now => { window.__raf.push(now); if (window.__raf.length > 40000) window.__raf.shift(); requestAnimationFrame(meter); };
    requestAnimationFrame(meter);
  });
  const pageErrs = [], notFound = [];
  page.on('pageerror', e => pageErrs.push(String(e).slice(0, 300)));
  page.on('response', r => { if (r.status() === 404) notFound.push(new URL(r.url()).pathname); });
  page.on('crash', () => log('PAGE-CRASH'));
  // Diagnostic only (DEBUG_PAUSE_AFTER_MS): interrupt a blocked main thread
  // via CDP Debugger.pause during entrance drive and print the JS stack.
  let cdp = await ctx.newCDPSession(page);
  await cdp.send('Page.enable').catch(() => {});
  if (process.env.DEBUG_PAUSE_AFTER_MS) {
    await cdp.send('Debugger.enable');
    cdp.on('Debugger.paused', ev2 => {
      const frames = (ev2.callFrames || []).slice(0, 30).map(f =>
        `${f.functionName || '(anon)'} @${f.location.scriptId}:${f.location.lineNumber + 1}:${f.location.columnNumber + 1} ${(f.url || '').slice(-80)}`);
      console.log('DEBUG-PAUSED reason', ev2.reason);
      frames.forEach((f, i) => console.log('  #' + i, f));
      setTimeout(() => process.exit(9), 500);
    });
  }
  const ev = async (fn, arg, ms) => Promise.race([page.evaluate(fn, arg),
    sleep(ms || 60000).then(() => 'EVAL-TIMEOUT')])
    .catch(e => 'EVAL-ERR ' + e.message.split('\n')[0]);

  const result = { when: new Date().toISOString(), root: ROOT, viewport: [VW, VH],
    chrome: exe || null, phases: [], ab: [], capture: null };
  const dump = () => fs.writeFileSync(path.join(OUT, 'perf-corefix.json'),
    JSON.stringify({ ...result, pageErrs: [...new Set(pageErrs)].slice(0, 20),
      notFound: [...new Set(notFound)].sort() }, null, 1));
  setInterval(dump, 30000);

  const qs = '?capture=pause' + (process.env.OVERLAY ? '&overlay=1' : '');
  log('goto', qs);
  try { await page.goto(`http://127.0.0.1:${port}/BANNON_v150.html${qs}`,
    { waitUntil: 'commit', timeout: 60000 }); } catch (e) { log('goto note', e.message.split('\n')[0]); }
  result.phases.push({ t: ts(), name: 'goto-commit' });

  // Arena ready: loading is async fetch/parse; capture-pause keeps renders
  // from blocking it. Poll only, no stepping.
  let ready = false;
  const deadline = Date.now() + 900000;
  while (Date.now() < deadline) {
    await sleep(6000);
    const st = await ev(() => ({ preset: window.ARENA_PRESET || null,
      arena2k: window.BANNON_ARENA_2K ? window.BANNON_ARENA_2K.status() : null,
      failed: window.__arenaLoadFailed || null,
      loop: window.BANNON_LOOP_STATS ? window.BANNON_LOOP_STATS() : null }), null, 30000);
    log('ARENA-WAIT', JSON.stringify(st).slice(0, 320));
    if (typeof st === 'string' && /has been closed|Target crashed/.test(st)) { log('PAGE DIED during arena load'); break; }
    if (st && st.arena2k && st.arena2k.ready) { ready = true; break; }
    if (st && st.failed) break;
  }
  result.arenaReady = ready; result.phases.push({ t: ts(), name: 'arena-ready=' + ready });
  dump();
  if (!ready) { log('ARENA NOT READY'); await browser.close(); server.close(); process.exit(2); }

  const census = () => ev(() => {
    const out = { gameState: (typeof gameState !== 'undefined') ? gameState : null,
      official: window.__officialMatch ?? null,
      loop: window.BANNON_LOOP_STATS ? window.BANNON_LOOP_STATS() : null,
      perf: null, gl: null, scene: null, fighters: [] };
    try { const P = window.BANNON_PERF; out.perf = P ? { fps: P.fps(), tier: P.tier(),
      report: P.report ? P.report() : null,
      settle: P.settleStats ? P.settleStats() : null } : null; } catch (e) { out.perf = 'err ' + e.message; }
    try {
      const r = (typeof renderer !== 'undefined') ? renderer : null;
      const s = (typeof scene !== 'undefined') ? scene : null;
      if (r) { const gl = r.getContext(); const dbg = gl.getExtension('WEBGL_debug_renderer_info');
        out.gl = { renderer: dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER),
          pixelRatio: r.getPixelRatio(), size: r.getSize(new THREE.Vector2()).toArray(),
          info: JSON.parse(JSON.stringify(r.info.render)),
          memory: JSON.parse(JSON.stringify(r.info.memory)),
          programs: r.info.programs ? r.info.programs.length : null,
          shadowMapEnabled: r.shadowMap.enabled, shadowMapType: r.shadowMap.type,
          composerPasses: window.__composer ? window.__composer.passes.map(p =>
            ({ name: (p.constructor && p.constructor.name) || '?', enabled: p.enabled !== false })) : null };
      }
      if (s) { let objects = 0, meshes = 0, lights = 0, lit = 0, shadowLights = 0, casters = 0, tris = 0;
        const matTypes = {};
        s.traverse(n => { objects++;
          if (n.isLight) { lights++; if ((n.intensity || 0) > 0 && n.visible) lit++; if (n.castShadow) shadowLights++; }
          if (n.isMesh) { meshes++; if (n.castShadow) casters++;
            const g = n.geometry;
            let t = g ? (g.index ? g.index.count / 3 : (g.attributes.position ? g.attributes.position.count / 3 : 0)) : 0;
            if (n.isInstancedMesh) t *= n.count;
            tris += t;
            (Array.isArray(n.material) ? n.material : [n.material]).forEach(m => { if (m) matTypes[m.type] = (matTypes[m.type] || 0) + 1; });
          } });
        out.scene = { objects, meshes, lights, litLights: lit, shadowLights, casters,
          tris: Math.round(tris), matTypes };
      }
      out.fighters = (typeof fighters !== 'undefined' && fighters) ? fighters.slice(0, 2).map(f => ({
        name: f.name, state: f.state, x: +f.x.toFixed(2), z: +f.z.toFixed(2), hp: Math.round(f.hp),
        url: f.model && f.model.userData ? (f.model.userData.url || null) : null })) : [];
    } catch (e) { out.err = String(e).slice(0, 300); }
    return out;
  }, null, 60000);

  result.censusMenu = await census();
  log('CENSUS menu', JSON.stringify(result.censusMenu).slice(0, 1000)); dump();

  // Start a real match while capture-paused, then drive fixed steps until
  // both models are bound and the bell/official state is reached (skip chip
  // after a few entrance seconds so capture shows entrance -> fight).
  const sr = await ev(() => {
    window.MATCH_SETUP = { p1Name: 'BANNON', p2Name: 'VIPER', p1Control: 'YOU', p2Control: 'CPU' };
    window.MATCH_RULES = { time: 180, rounds: 'SINGLE', koWin: false };
    try { difficulty = 0; } catch (e) {}
    if (typeof window.startFight === 'function') { window.startFight(); return 'startFight preset=' + window.ARENA_PRESET; }
    return 'no-startFight';
  }, null, 120000);
  log('startFight', sr); result.phases.push({ t: ts(), name: String(sr) });

  const state = () => ev(() => {
    const F = (typeof fighters !== 'undefined' && fighters) ? fighters : [];
    return { official: window.__officialMatch ?? null, combat: window.__combatLive ?? null,
      chip: !!document.getElementById('bannonSeqSkipAll'),
      camAngle: (typeof camAngle !== 'undefined') ? camAngle : 0,
      gameState: (typeof gameState !== 'undefined') ? gameState : null,
      timer: (document.getElementById('timer') || {}).textContent || null,
      loop: window.BANNON_LOOP_STATS ? window.BANNON_LOOP_STATS() : null,
      fighters: F.slice(0, 2).map(f => ({ name: f.name, state: f.state, x: f.x, z: f.z,
        hp: Math.round(f.hp), grappling: !!f.grappling, ragdoll: !!f.ragdoll,
        url: f.model && f.model.userData ? (f.model.userData.url || null) : null })) };
  }, null, 60000);

  // Bind: models load async while capture-paused; poll only (stepping here
  // renders at the boot tier, measured 7-11 s/frame at HIGH on SwiftShader,
  // and blocks the very loads we are waiting for). One step every ~30 s in
  // case a bind path needs a frame.
  let bound = false, entranceSteps = 0, polls = 0;
  const bindDeadline = Date.now() + 600000;
  while (Date.now() < bindDeadline) {
    const st = await state();
    polls++;
    log('BIND-WAIT', JSON.stringify(st && st.fighters || st).slice(0, 320),
      'official', st && st.official);
    if (typeof st === 'string' && /has been closed|Target crashed/.test(st)) { log('PAGE DIED during bind'); break; }
    if (st && st.fighters && st.fighters.length === 2 && st.fighters.every(f => f.url)) { bound = true; break; }
    // Drive timer-sequenced binding without rendering (render:false):
    // poll-only stalls binding (virtual timers frozen), rendering steps
    // block loads at the boot tier. Sim+timers only is the middle path.
    await ev(() => window.BANNON_CAPTURE ? window.BANNON_CAPTURE.step(10, 1 / 30, { render: false }) : 'no-capture', null, 120000);
    entranceSteps += 10;
    await sleep(4000);
  }
  result.bound = bound; result.entranceSteps = entranceSteps;
  result.phases.push({ t: ts(), name: 'bound=' + bound });
  dump();
  if (!bound) { log('NOT BOUND'); await browser.close(); server.close(); process.exit(3); }

  // Entrance driven in capture (sim+timers, render:false): realtime entrance
  // on SwiftShader measured 18-22 s/frame while shaders compile, which
  // measures compilation, not the loop. Skip chip when it appears; the
  // rendered capture below compiles shaders at the settled tier first.
  let official = false, driveFrames = 0;
  const entDeadline = Date.now() + 900000;
  while (Date.now() < entDeadline) {
    const st = await state();
    log('ENTRANCE-DRIVE', 'official', st && st.official, 'chip', st && st.chip,
      'driveFrames', driveFrames, 'loop', String(JSON.stringify(st && st.loop) || st).slice(0, 260));
    if (typeof st === 'string' && /has been closed|Target crashed/.test(st)) { log('PAGE DIED during entrance'); break; }
    if (st && st.official) { official = true; break; }
    if (st && st.chip && driveFrames > 2)
      await ev(() => { const c = document.getElementById('bannonSeqSkipAll'); if (c) c.click(); return 1; }, null, 60000);
    const driveN = +(process.env.DRIVE_STEP_FRAMES || 15);
    if (process.env.DEBUG_PAUSE_AFTER_MS) setTimeout(() => { log('DEBUG-PAUSE send'); cdp.send('Debugger.pause').catch(e => log('DEBUG-PAUSE err', e.message)); },
      +process.env.DEBUG_PAUSE_AFTER_MS);
    const driveRes = await ev((n) => { const t = performance.now(); const r = window.BANNON_CAPTURE.step(n, 1 / 30, { render: false }); return { wallMs: Math.round(performance.now() - t), loop: r }; }, driveN, 300000);
    log('DRIVE-STEP', JSON.stringify(driveRes).slice(0, 300));
    if (typeof driveRes === 'string' && /has been closed|Target crashed/.test(driveRes)) { log('PAGE DIED during drive'); break; }
    driveFrames += driveN;
    if (driveFrames > 3600) break;
  }
  result.official = official; result.driveFrames = driveFrames;
  result.phases.push({ t: ts(), name: 'official=' + official + ' driveFrames=' + driveFrames });
  // Virtual timers firing during entrance drive can switch the show arena
  // (BOOK_SHOWS retryApply: BUC_2K -> NWC_2K measured 2026-12-17). Wait for
  // the (full 2K) arena to be ready again before A/B + capture so frames
  // never measure/show a half-loaded arena.
  {
    const dl = Date.now() + 600000; let lastPreset = null;
    while (Date.now() < dl) {
      const a = await ev(() => ({ preset: window.ARENA_PRESET || null,
        arena2k: window.BANNON_ARENA_2K ? window.BANNON_ARENA_2K.status() : null,
        loop: window.BANNON_LOOP_STATS ? window.BANNON_LOOP_STATS() : null }), null, 60000);
      log('ARENA2-WAIT', JSON.stringify(a).slice(0, 360));
      if (a && a.arena2k && a.arena2k.ready) { lastPreset = a.preset; break; }
      if (typeof a === 'string' && /has been closed|Target crashed/.test(a)) break;
      await ev(() => window.BANNON_CAPTURE.step(1, 1 / 30, { render: false }), null, 120000);
      await sleep(4000);
    }
    result.arenaPresetMatch = lastPreset;
    result.phases.push({ t: ts(), name: 'arena2-ready preset=' + lastPreset });
  }
  // Entrance skip leaves both fighters stacked at x~0 (measured run21).
  // Stage them apart for A/B + capture (harness staging, disclosed), then
  // warmup rendered capture frames so shader compilation at the settled
  // tier does not contaminate the realtime A/B windows.
  await ev(() => { try {
      fighters[0].x = -1.5; fighters[0].z = 0; fighters[0].state = 'idle';
      fighters[1].x = 1.5; fighters[1].z = 0; fighters[1].state = 'idle';
    } catch (e) {} return 1; }, null, 60000);
  for (let w = 0; w < 3; w++) {
    const wr = await ev(() => window.BANNON_CAPTURE.step(1, 1 / 30), null, 300000);
    log('WARMUP-RENDER', w, JSON.stringify(wr).slice(0, 320));
  }
  result.censusMatch = await census();
  log('CENSUS match', JSON.stringify(result.censusMatch).slice(0, 1000)); dump();

  // ---- A/B realtime windows, same session/scene/tier/viewport ----
  if (!process.env.SKIP_AB) {
    await ev(() => { window.BANNON_CAPTURE.enable(false); return 1; }, null, 60000);
    await sleep(5000); // settle: tier, shader compiles, GC
    const window_ = async (label, legacy, seconds) => {
      await ev((leg) => { window.LOOP_SUBSTEP = leg ? false : true;
        window.__raf.length = 0; return window.BANNON_LOOP_STATS(); }, legacy, 60000);
      const start = await ev(() => ({ loop: window.BANNON_LOOP_STATS(),
        perfTier: window.BANNON_PERF ? window.BANNON_PERF.tier() : null,
        fighters: fighters.slice(0, 2).map(f => ({ x: f.x, z: f.z, state: f.state })) }), null, 60000);
      const wall0 = Date.now();
      await sleep(seconds * 1000);
      const wallS = (Date.now() - wall0) / 1000;
      const end = await ev(() => { const ts2 = window.__raf.slice();
        const deltas = []; for (let i = 1; i < ts2.length; i++) deltas.push(ts2[i] - ts2[i - 1]);
        deltas.sort((a, b) => a - b);
        const q = p => deltas.length ? +deltas[Math.min(deltas.length - 1, Math.floor(p * deltas.length))].toFixed(1) : null;
        return { rafFrames: ts2.length, frameMsMedian: q(0.5), frameMsP95: q(0.95),
          loop: window.BANNON_LOOP_STATS(),
          perf: window.BANNON_PERF ? { fps: window.BANNON_PERF.fps(), tier: window.BANNON_PERF.tier(),
            report: window.BANNON_PERF.report ? window.BANNON_PERF.report() : null } : null,
          fighters: fighters.slice(0, 2).map(f => ({ x: f.x, z: f.z, state: f.state })) };
      }, null, 120000);
      if (!start || !start.loop || !end || !end.loop) {
        const rec = { label, legacy, wallS: +wallS.toFixed(2), error: 'page died / eval timeout', start: String(JSON.stringify(start)).slice(0,200), end: String(JSON.stringify(end)).slice(0,200) };
        log('AB', JSON.stringify(rec)); result.ab.push(rec); dump(); return rec;
      }
      const rec = { label, legacy, wallS: +wallS.toFixed(2),
        renderFps: +(end.rafFrames / wallS).toFixed(2),
        frameMsMedian: end.frameMsMedian, frameMsP95: end.frameMsP95,
        gameTimeDeltaS: +(end.loop.gameTimeS - start.loop.gameTimeS).toFixed(3),
        gameSpeedRatio: +(((end.loop.gameTimeS - start.loop.gameTimeS)) / wallS).toFixed(3),
        stepsDelta: end.loop.steps - start.loop.steps,
        droppedDeltaS: +(end.loop.droppedTimeS - start.loop.droppedTimeS).toFixed(3),
        simMsPerStepEma: end.loop.simMsPerStepEma, renderMsEma: end.loop.renderMsEma,
        tier: end.perf && end.perf.tier, perfFps: end.perf && end.perf.fps,
        startFighters: start.fighters, endFighters: end.fighters };
      log('AB', JSON.stringify(rec));
      result.ab.push(rec); dump();
      return rec;
    };
    await window_('A-legacy-before', true, AB_S);
    await window_('B-accumulator-after', false, AB_S);
    await window_('C-legacy-drift-check', true, Math.max(10, AB_S / 2));
    await ev(() => { window.LOOP_SUBSTEP = true; return 1; }, null, 30000);
  }

  // ---- smooth offline capture: exactly 1/30 game-second per frame ----
  if (!process.env.SKIP_CAPTURE) {
    const framesDir = path.join(OUT, 'frames-corefix');
    fs.mkdirSync(framesDir, { recursive: true });
    for (const f of fs.readdirSync(framesDir)) fs.unlinkSync(path.join(framesDir, f));
    await ev(() => { try { CAM_CFG.mode = 'broadcast'; CAM_CFG.height = 0; window.__baseFov = 50; } catch (e) {}
      if (window.BANNON_CAPTURE) { if (process.env.OVERLAY) window.BANNON_CAPTURE.overlay(true);
        return window.BANNON_CAPTURE.enable(true); } return 'no-capture-api'; }, null, 60000);
    const held = new Set();
    const setKeys = async want => {
      for (const k of [...held]) if (!want.includes(k)) { await page.keyboard.up(k).catch(() => {}); held.delete(k); }
      for (const k of want) if (!held.has(k)) { await page.keyboard.down(k).catch(() => {}); held.add(k); }
    };
    const keysToward = st => {
      const [a, b] = st.fighters; let dx = b.x - a.x, dz = b.z - a.z;
      const len = Math.hypot(dx, dz) || 1; dx /= len; dz /= len;
      const strafe = dx * Math.sin(st.camAngle) + dz * (-Math.cos(st.camAngle));
      const fwd = dx * (-Math.cos(st.camAngle)) + dz * (-Math.sin(st.camAngle));
      const keys = [];
      if (strafe > 0.3) keys.push('d'); else if (strafe < -0.3) keys.push('a');
      if (fwd > 0.3) keys.push('w'); else if (fwd < -0.3) keys.push('ArrowDown');
      if (!keys.length) keys.push(strafe >= 0 ? 'd' : 'a');
      return keys;
    };
    const camInfo = await ev(() => { try {
        fighters[0].x = -1.5; fighters[0].z = 0; fighters[0].state = 'idle';
        fighters[1].x = 1.5; fighters[1].z = 0; fighters[1].state = 'idle';
        // Entrance broadcast shot can stay latched after skip (measured
        // run26/27: capture frames were a ring-mat closeup). Clear it and
        // snap the broadcast camera to its match framing (harness staging).
        const shot = window.__camShot ? { w: window.__camShot.w, p: [window.__camShot.px, window.__camShot.py, window.__camShot.pz] } : null;
        window.__camShot = null;
        try { camPos.set(0, 3.3, 7.2); camLook.set(0, 1.05, 0); } catch (e) {}
        return { shot, cam: (typeof camera !== 'undefined') ? camera.position.toArray() : null };
      } catch (e) { return 'err ' + e.message; } }, null, 60000);
    log('CAP-CAM', JSON.stringify(camInfo));
    const capStart = await state();
    log('CAP-STAGED', JSON.stringify(capStart && capStart.fighters));
    if (!capStart || !capStart.fighters) throw new Error('page died before capture: ' + JSON.stringify(capStart).slice(0,200));
    const wall = []; let stage = 'approach', stageFrame = 0, struck = false;
    for (let i = 0; i < FRAMES; i++) {
      const fw0 = Date.now();
      if (i % 10 === 0) {
        const st = await state();
        const d = st.fighters.length === 2
          ? Math.hypot(st.fighters[0].x - st.fighters[1].x, st.fighters[0].z - st.fighters[1].z) : 99;
        if (i % 30 === 0) log('CAP', i, stage, 'dist', d.toFixed(2),
          JSON.stringify(st.fighters).slice(0, 200), 'timer', st.timer,
          'loop', JSON.stringify(st.loop));
        if (stage === 'approach') {
          if (d <= 1.2 && ['idle', 'walk'].includes(st.fighters[0].state)) {
            stage = 'strike'; stageFrame = i; await setKeys([]);
          } else await setKeys(keysToward(st));
        } else if (stage === 'strike') {
          await page.keyboard.press(struck ? 'k' : 'j').catch(() => {});
          struck = true; stage = 'recover'; stageFrame = i;
        } else if (stage === 'recover' && i - stageFrame >= 40) {
          stage = 'approach'; stageFrame = i;
        }
      }
      // Step + canvas readback in ONE evaluate: Playwright screenshot
      // (run21) and CDP fromSurface (run24) both hang waiting for a
      // compositor frame while capture mode pauses rAF presentation.
      // toDataURL in the same task as the render reads the drawing buffer
      // before compositing clears it. Canvas only (no DOM HUD) — disclosed
      // in the report; arena/fighters are the proof subject.
      const stepRes = await ev(() => {
        const r = window.BANNON_CAPTURE.step(1, 1 / 30);
        let png = null;
        try { png = renderer.domElement.toDataURL('image/png'); } catch (e) {}
        return { loop: r, png };
      }, null, 180000);
      if (i === 0) log('first capture step', JSON.stringify(stepRes && stepRes.loop),
        'pngBytes', stepRes && stepRes.png ? stepRes.png.length : null);
      if (!stepRes || !stepRes.png) throw new Error('capture frame ' + i + ' no canvas png: ' + JSON.stringify(stepRes).slice(0, 200));
      fs.writeFileSync(path.join(framesDir, 'f' + String(i).padStart(5, '0') + '.png'),
        Buffer.from(stepRes.png.split(',')[1], 'base64'));
      wall.push(Date.now() - fw0);
    }
    await setKeys([]);
    const capEnd = await state();
    const mp4 = path.join(OUT, 'bannon-corefix-30fps.mp4');
    execFileSync('ffmpeg', ['-y', '-framerate', '30', '-i', path.join(framesDir, 'f%05d.png'),
      '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18', '-preset', 'medium',
      '-movflags', '+faststart', mp4], { stdio: 'pipe' });
    const probe = execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0',
      '-count_frames', '-show_entries', 'stream=width,height,r_frame_rate,nb_read_frames,duration',
      '-of', 'json', mp4]).toString();
    result.capture = { frames: FRAMES, fps: 30, gameSeconds: FRAMES / 30,
      framesDir, mp4, probe: JSON.parse(probe),
      wallMsPerFrameAvg: Math.round(wall.reduce((a, b) => a + b, 0) / wall.length),
      wallMsPerFrameMax: Math.max(...wall),
      startLoop: capStart.loop, endLoop: capEnd.loop,
      startTimer: capStart.timer, endTimer: capEnd.timer,
      stageEnd: stage };
    log('CAPTURE DONE', JSON.stringify(result.capture).slice(0, 800));
    result.censusCaptureEnd = await census();
    dump();
    await ev(() => { window.BANNON_CAPTURE.overlay(false); window.BANNON_CAPTURE.enable(false); return 1; }, null, 60000);
  }

  dump();
  log('DONE');
  await ctx.close(); await browser.close(); server.close();
})().catch(e => { console.error('FATAL', e); process.exit(1); });
