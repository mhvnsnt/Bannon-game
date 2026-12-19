// Bannon SELF-AUDIT proof (2026-12-17): same scripted match as corefix_proof2
// (idle -> walk -> strafe -> run -> punch combo -> collar-and-elbow grapple ->
// lift -> throw, real BANNON vs VIPER, default 2K arena, HUD + captions,
// fixed-step 1/30 capture disclosed on screen) BUT with zero harness writes
// during capture and per-frame telemetry fed to the permanent gate
// (tools/harness/self_audit_gate.cjs): joint discontinuity/reset, clip phase
// restart, state restart, blend weights, root jumps, foot slide, facing
// snap, bone stretch, below-floor, harness resets.
//
// What corefix_proof2 did that this harness must never do (measured in code):
// every idle frame it rewrote fighters' x/z/root to the staged spots, every
// frame it re-dispatched keydown for the held key, press() dispatched keydown
// twice (real + synthetic), and every non-grapple frame it forced the
// opponent back to idle. Those harness resets masked (and caused) game
// resets. Here: staging happens ONCE before capture (disclosed), keys go
// through the real keyboard once per press/hold, the opponent is held only
// by the one-time isPlayer flag (AI never drives a player-flagged fighter),
// and the camera midpoint is smoothed, never snapped.
// HUD bars/names/timer are composited from live game state (canvas readback
// cannot include DOM); captions are harness labels, not game UI.
//
// Usage: node tools/harness/selfaudit_proof.cjs  Env: VIEW_W/VIEW_H/OUT_DIR
//        P1_NAME/P2_NAME (default BANNON/VIPER)
// CAPTURE ROUTE v2 (2026-12-19, after 13x OOM/starve under VM contention):
// measured root causes were (1) REALTIME_BOOT rendered SwiftShader through
// the whole load/entrance (renderMsEma 8-10s/frame, evals starving 36s,
// arena attach OOM PAGE-CRASH x5) and (2) --max-old-space-size=384 crashing
// the renderer during GLB/clip parse. Fixes, all disclosed in proof.json:
//  * BOOT_MODE=loadpause (default): ?capture=loadpause — game pauses
//    render/sim at boot but keeps timers REAL (its own designed load route),
//    so binding/entrance sequencing progresses without paying a SwiftShader
//    frame; virtual clock installs on first capture step. BOOT_MODE=realtime
//    restores the old route; =pause is the virtual-clock boot (known bad).
//  * HEAP_MB default 1024 (was 384). Segmented runs keep one browser per
//    segment so peak memory is one short route, not the full match.
//  * SEGMENT=idle-walk|strafe-run|punch|grapple|throw-pin|full (default
//    full): starts the phase machine at that segment with disclosed staging
//    gap and a hard frame cap, ends after its last phase. Run segments in
//    separate processes via tools/harness/capture_segments.cjs, which also
//    gates on VM contention (load/MemAvailable) before each launch.
//  * Telemetry streams to telemetry.jsonl per frame (crash-survivable,
//    gate runs on the partial segment instead of losing everything);
//    telemetry.json is still written at the end for the gate/evidence hash.
//  * FRAME_WALL_MAX_MS watchdog: a starved frame aborts the segment cleanly
//    (exit 6, telemetry preserved) instead of 3x240s eval retries.
//  * Chromium: extensions/background-networking/sync off, one renderer
//    process, muted. FRAME_Q jpeg quality (default 0.82).
// Exit code = gate verdict (0 PASS / 1 FAIL).
// REALTIME_BOOT defaults ON (2026-12-18, measured): capture-paused boot
// never reaches official match (entrance timers starve under the virtual
// clock), fighters get entrance-teleported mid-route and go NaN — the
// route then audits a broken staging, not the game. Same default the
// grapple-flush harness already carries.
const http = require('http'), fs = require('fs'), path = require('path');
const { execFileSync } = require('child_process');
let chromium;
try { ({ chromium } = require(process.env.PLAYWRIGHT_CORE || 'playwright-core')); }
catch (_) { ({ chromium } = require(path.join(process.env.HOME, 'workspace/bannon/work/tools/node_modules/playwright-core'))); }
const BOOT_MODE = process.env.BOOT_MODE || (process.env.REALTIME_BOOT === '1' ? 'realtime' : 'loadpause');
const SEGMENTS = { 'idle-walk': { start: 'idle', end: 'walk', cap: 260, gap: null },
  'strafe-run': { start: 'strafe', end: 'run', cap: 340, gap: 2.2 },
  'punch': { start: 'settle', end: 'punch', cap: 160, gap: 1.15 },
  'grapple': { start: 'walk2', end: 'lift', cap: 560, gap: 1.6 },
  'throw-pin': { start: 'walk2', end: 'pin', cap: 900, gap: 1.6 },
  'full': { start: 'idle', end: 'pin', cap: 1400, gap: null } };
const SEGMENT = SEGMENTS[process.env.SEGMENT || 'full'];
// GATE2 deterministic seed (2026-12-19): full-route gate must be
// reproducible — same seed, same route, same gate numbers. Math.random
// is replaced by mulberry32 in the init script (before any game code)
// and RESEEDED at the one-time staging point, so variable boot/entrance
// RNG consumption cannot change the captured route. Seed disclosed in
// proof.json; SEED env overrides for variance sweeps (never to cherry-
// pick a pass: the default seed is the gate).
const SEED = +(process.env.SEED || 20261219);
if (!SEGMENT) { console.error('unknown SEGMENT', process.env.SEGMENT); process.exit(2); }
const ROOT = process.env.GAME_ROOT || path.resolve(__dirname, '..', '..');
const OUT = process.env.OUT_DIR || path.join(ROOT, 'proof-selfaudit');
const { analyze } = require('./self_audit_gate.cjs');
const cleanliness = require('./model_cleanliness_gate.cjs'); // referee-clean gate, wired into capture (owner 22:07)
const VW = +(process.env.VIEW_W || 640), VH = +(process.env.VIEW_H || 360);
fs.mkdirSync(path.join(OUT, 'frames'), { recursive: true });
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json',
  '.glb': 'model/gltf-binary', '.gltf': 'model/gltf+json', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.css': 'text/css', '.mp3': 'audio/mpeg', '.wav': 'audio/wav',
  '.ogg': 'audio/ogg', '.m4a': 'audio/mp4', '.svg': 'image/svg+xml', '.wasm': 'application/wasm', '.txt': 'text/plain' };
const server = http.createServer((req, res) => {
  const p = decodeURIComponent(req.url.split('?')[0]);
  const f = path.join(ROOT, (p === '/' ? '/BANNON_v150.html' : p).replace(/^\//, ''));
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end('nf'); return; }
  const size = fs.statSync(f).size;
  const range = req.headers.range && req.headers.range.match(/bytes=(\d+)-(\d*)/);
  res.setHeader('Content-Type', MIME[path.extname(f).toLowerCase()] || 'application/octet-stream');
  res.setHeader('Accept-Ranges', 'bytes'); res.setHeader('Cache-Control', 'no-store');
  if (range) { const s = +range[1], e = range[2] ? +range[2] : size - 1;
    res.writeHead(206, { 'Content-Range': `bytes ${s}-${e}/${size}`, 'Content-Length': e - s + 1 });
    fs.createReadStream(f, { start: s, end: e }).pipe(res);
  } else { res.writeHead(200, { 'Content-Length': size }); fs.createReadStream(f).pipe(res); }
});
const t0 = Date.now(), ts = () => ((Date.now() - t0) / 1000).toFixed(1) + 's';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const log = (...a) => console.log(ts(), ...a);
function chromeExe() {
  const cands = [process.env.CHROME,
    path.join(process.env.HOME, 'workspace/bannon-corefix-perf-work/.browsers/chromium_headless_shell-1259/chrome-headless-shell-linux64/chrome-headless-shell'),
    path.join(process.env.HOME, '.cache/ms-playwright/chromium_headless_shell-1259/chrome-headless-shell-linux64/chrome-headless-shell'),
    '/opt/pw-browsers/chromium-1194/chrome-linux/chrome'];
  const found = cands.find(c => c && fs.existsSync(c));
  if (found) return found;
  try { // any installed playwright headless shell, newest first
    const base = path.join(process.env.HOME, '.cache/ms-playwright');
    for (const d of fs.readdirSync(base).filter(d => d.startsWith('chromium_headless_shell-')).sort().reverse())
      for (const sub of ['chrome-headless-shell-linux64/chrome-headless-shell', 'chrome-linux/headless_shell'])
        { const c = path.join(base, d, sub); if (fs.existsSync(c)) return c; }
  } catch (_) {}
  return undefined; // playwright-core default
}
// VISUAL ASSET PREFLIGHT (owner 2026-12-19): referee/arena must be in the
// proof asset set on disk before launch. A sparse capture tree omitted
// referee_00_2019/base.glb, it 404'd, and the game silently fell back to
// the stick proxy in shown proof. Missing visual asset = fail loud here,
// never a proxy in footage. Arena LOD pinned (phone tier, disclosed).
const VISUAL_ASSETS = ['assets/models/2k26/referee_00_2019/base.glb',
  'assets/models/2k26/arena/arena2k26_lod.glb',
  'assets/ring/bannon_ring.glb'];
const visualAssets = VISUAL_ASSETS.map(p => ({ path: p,
  bytes: fs.existsSync(path.join(ROOT, p)) ? fs.statSync(path.join(ROOT, p)).size : null }));
const missingVisual = visualAssets.filter(a => !a.bytes);
if (missingVisual.length && !process.env.BLOCK_HEAVY) {
  console.error('VISUAL ASSET PREFLIGHT FAIL — missing from proof tree:',
    missingVisual.map(a => a.path).join(', '),
    '(sparse checkout? add the path; proxy fallback is not proof)');
  fs.mkdirSync(OUT, { recursive: true });
  fs.writeFileSync(path.join(OUT, 'proof.json'), JSON.stringify(
    { when: new Date().toISOString(), visualAssets, visualPreflight: 'FAIL' }, null, 1));
  process.exit(7);
}
(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const port = server.address().port;
  const proxy = process.env.https_proxy || process.env.HTTPS_PROXY || process.env.http_proxy;
  const browser = await chromium.launch({ executablePath: chromeExe(), headless: true,
    proxy: proxy ? { server: proxy, bypass: '127.0.0.1,localhost' } : undefined,
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader',
      '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required',
      '--disable-extensions', '--disable-background-networking', '--disable-sync',
      '--mute-audio', '--no-first-run', '--renderer-process-limit=1',
      '--disable-features=Translate,MediaRouter,OptimizationHints',
      '--js-flags=--max-old-space-size=' + (process.env.HEAP_MB || 640)] });
  const ctx = await browser.newContext({ viewport: { width: VW, height: VH }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  if (process.env.BLOCK_CROWD && !process.env.BLOCK_HEAVY) {
    // Segment route tier (disclosed in proof.json): crowd/audience/reference
    // geometry + standalone textures never load; 2K arena, 2K ring kit,
    // fighters and referee still load and the no-procedural gate still must
    // PASS. Crowd dressing is not what segment gate evidence is about, and
    // its parse is a measured boot-OOM contributor under contention.
    await page.route('**/*', route => {
      const u = route.request().url();
      // 2K ring kit lives under assets/reference/wwe2k26/glb/arena/ — never block it
      if (/reference\/wwe2k26\/glb\/arena\//i.test(u)) return route.continue();
      if (/assets\/(reference|models\/2k26\/crowd)|crowd|audience/i.test(u) ||
          /\.(png|jpe?g|webp)(\?|$)/i.test(u)) return route.abort();
      return route.continue();
    });
  }
  if (process.env.BLOCK_HEAVY || process.env.BLOCK_AUDIENCE || process.env.BLOCK_TEXTURES) {
    // Low-memory routes (disclosed in proof.json leanRoutes):
    // BLOCK_HEAVY = telemetry-only (arena/crowd/reference + textures never
    // load; NOT arena/ring proof). BLOCK_AUDIENCE / BLOCK_TEXTURES = lean
    // proof routes for contended VM: real 2K arena + ring kit + fighters
    // still load and NO-PROCEDURAL gate still must PASS, but audience GLBs
    // and/or standalone textures are aborted to fit SwiftShader memory.
    // A lean run must be named as such; crowd/mat dressing claims only
    // stand for what the tile actually shows.
    await page.route('**/*', route => {
      const u = route.request().url();
      if (process.env.BLOCK_HEAVY &&
          (/assets\/(reference|models\/2k26\/arena|models\/2k26\/crowd)|crowd|audience/i.test(u) ||
           /\.(png|jpe?g|webp)(\?|$)/i.test(u))) return route.abort();
      if (process.env.BLOCK_AUDIENCE && /audience|crowd/i.test(u)) return route.abort();
      if (process.env.BLOCK_TEXTURES && /\.(png|jpe?g|webp)(\?|$)/i.test(u)) return route.abort();
      return route.continue();
    });
  }
  // NOTE: init script runs in the page; env values must arrive as the arg
  // (process.env inside it throws and silently kills the whole pin).
  await page.addInitScript(cfg => { window.PERF_PREWARM = false; window.BANNON_PERF_TIER = 4;
    // GATE2 seeded RNG (mulberry32). __reseedRng resets the stream; the
    // harness calls it at staging so the captured route is reproducible
    // regardless of how much randomness boot/entrance consumed.
    window.__BANNON_SEED = cfg.seed;
    window.__reseedRng = function(seed){ let a = (seed >>> 0) || 1;
      Math.random = function(){ a |= 0; a = (a + 0x6D2B79F5) | 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
      return seed; };
    window.__reseedRng(cfg.seed);
    window.__NO_RENDER = !!cfg.noRender;
    // Pin one 2K arena (disclosed): menu show-cycling rebuilds RAW->BUC->NWC
    // arenas and OOMs SwiftShader (measured x5 under lane contention).
    // NWC_2K = real 2K26 arena; phone LOD shell (what phones get, 5.2MB vs
    // 14MB raw) so the capture fits this GPU-less box's memory.
    Object.defineProperty(window, 'ARENA_PRESET', { configurable: true,
      get: () => cfg.preset, set: () => {} }); // pin: show rotation rebuilds arenas + OOMs capture (disclosed)
    try { localStorage.setItem('bannon_ring_show', 'none');
          localStorage.setItem('bannon_arena_2k26_lod', cfg.lod);
          // P1_MODEL/P2_MODEL: the game's own user-pick route (localStorage
          // bannonCharModels wins over CHAR_MODEL_DEFAULTS), disclosed.
          if (cfg.models) localStorage.setItem('bannonCharModels', JSON.stringify(cfg.models));
        } catch (e) {}
    window.__raf = []; const m = n => { window.__raf.push(n); requestAnimationFrame(m); }; requestAnimationFrame(m); },
    { seed: SEED, preset: process.env.ARENA_PRESET || 'NWC_2K', lod: process.env.ARENA_LOD || 'phone', noRender: !!process.env.NO_RENDER,
      models: (process.env.P1_MODEL || process.env.P2_MODEL) ? Object.assign({},
        process.env.P1_MODEL ? { [process.env.P1_NAME || 'BANNON']: { url: process.env.P1_MODEL, name: process.env.P1_NAME || 'BANNON' } } : {},
        process.env.P2_MODEL ? { [process.env.P2_NAME || 'VIPER']: { url: process.env.P2_MODEL, name: process.env.P2_NAME || 'VIPER' } } : {}) : null });
  const pageErrs = [], notFound = [];
  page.on('crash', () => { log('PAGE-CRASH'); dump(); process.exit(4); });
  page.on('pageerror', e => pageErrs.push(String(e).slice(0, 300)));
  page.on('response', r => { if (r.status() === 404) notFound.push(new URL(r.url()).pathname); });
  const ev = async (fn, arg, ms) => Promise.race([page.evaluate(fn, arg),
    sleep(ms || 60000).then(() => 'EVAL-TIMEOUT')]).catch(e => 'EVAL-ERR ' + e.message.split('\n')[0]);
  const result = { when: new Date().toISOString(), seed: SEED, viewport: [VW, VH], phases: [], bootMode: BOOT_MODE, segment: process.env.SEGMENT || 'full', heapMb: +(process.env.HEAP_MB || 640), crowdBlocked: !!process.env.BLOCK_CROWD,
    visualAssets, arenaLod: process.env.ARENA_LOD || 'phone',
    leanRoutes: { BLOCK_AUDIENCE: !!process.env.BLOCK_AUDIENCE,
      BLOCK_TEXTURES: !!process.env.BLOCK_TEXTURES, HEAP_MB: +(process.env.HEAP_MB || 384),
      SKIP_REALTIME: !!process.env.SKIP_REALTIME },
    telemetryOnly: !!(process.env.BLOCK_HEAVY || process.env.NO_RENDER),
    telemetryNote: (process.env.BLOCK_HEAVY || process.env.NO_RENDER) ? 'BLOCK_HEAVY/NO_RENDER run: pose telemetry only, NOT arena/ring proof' : null };
  const dump = () => fs.writeFileSync(path.join(OUT, 'proof.json'),
    JSON.stringify({ ...result, pageErrs: [...new Set(pageErrs)].slice(0, 20), notFound: [...new Set(notFound)].sort() }, null, 1));

  await page.goto(`http://127.0.0.1:${port}/BANNON_v150.html${BOOT_MODE === 'realtime' ? '' : '?capture=' + BOOT_MODE}`, { waitUntil: 'commit', timeout: 60000 }).catch(e => log('goto', e.message.split('\n')[0]));
  let ready = false;
  for (let dl = Date.now() + 900000; Date.now() < dl;) {
    await sleep(6000);
    const st = await ev(() => ({ preset: window.ARENA_PRESET || null, canFight: typeof window.startFight === 'function',
      arena2k: window.BANNON_ARENA_2K ? window.BANNON_ARENA_2K.status() : null }), null, 90000);
    log('ARENA-WAIT', JSON.stringify(st).slice(0, 200));
    if (typeof st === 'string' && /crashed|closed/.test(st)) { log('PAGE DIED arena load'); dump(); process.exit(4); }
    if (st && st.arena2k && st.arena2k.ready) { ready = true; result.arenaPresetBoot = st.preset; break; }
    // Menu show-cycling rebuilds arenas and OOMs SwiftShader (measured x2);
    // start the match as soon as a 2K preset is live — arena-ready is still
    // awaited after the entrance before any capture frame.
    if (st && st.canFight && (process.env.BLOCK_HEAVY || /_2K$/.test(st.preset || ''))) { // early startFight always: menu arena cycling OOMs SwiftShader; arena-ready still awaited post-entrance
      ready = true; result.arenaPresetBoot = st.preset + ' (early startFight)'; break; }
  }
  if (!ready) { log('ARENA NOT READY'); dump(); process.exit(2); }
  for (let attempt = 0; attempt < 3; attempt++) {
    const sr = await ev(names => {
    window.MATCH_SETUP = { p1Name: names[0], p2Name: names[1], p1Control: 'YOU', p2Control: 'YOU' };
    window.MATCH_RULES = { time: 'INF', rounds: 'SINGLE', koWin: false }; // game default: no countdown
    try { difficulty = 0; } catch (e) {}
    if (window.__proofFightStarted) return 'already preset=' + window.ARENA_PRESET;
    window.__proofFightStarted = true;
    window.startFight(); return 'preset=' + window.ARENA_PRESET; },
    [process.env.P1_NAME || 'BANNON', process.env.P2_NAME || 'VIPER'], 240000);
    log('startFight', sr);
    if (typeof sr === 'string' && sr.indexOf('preset=') >= 0) break;
    await sleep(10000);
  }
  const state = () => ev(() => { const F = fighters || [];
    return { official: window.__officialMatch ?? null, chip: !!document.getElementById('bannonSeqSkipAll'),
      preset: window.ARENA_PRESET || null,
      arenaReady: !!(window.BANNON_ARENA_2K && window.BANNON_ARENA_2K.status().ready),
      timer: (document.getElementById('timer') || {}).textContent || null,
      loop: window.BANNON_LOOP_STATS ? window.BANNON_LOOP_STATS() : null,
      animfix: window.BANNON_ANIMFIX ? window.BANNON_ANIMFIX.version || true : null,
      sourceIK: !!window.BANNON_SOURCE_IK, gripIK: !!window.BANNON_GRIPIK,
      fighters: F.slice(0, 2).map(f => ({ name: f.opts && f.opts.name, state: f.state, x: +f.x.toFixed(3), z: +f.z.toFixed(3),
        hp: Math.round(f.hp), grappling: !!f.grappling, stage: f.grappleStage || 0,
        url: f.model && f.model.userData ? (f.model.userData.url || null) : null })) }; }, null, 60000);
  let bound = false;
  for (let dl = Date.now() + 600000; Date.now() < dl;) {
    const st = await state(); log('BIND-WAIT', typeof st === 'string' ? st : String(JSON.stringify(st && st.fighters)).slice(0, 260)); if (typeof st === 'string' && /crashed|closed/.test(st)) { log('STATE LOST bind'); dump(); process.exit(4); } if (!st || typeof st !== 'object') { await sleep(4000); continue; }
    if (st && st.fighters.length === 2 && st.fighters.every(f => f.url)) { bound = true; break; }
    if (BOOT_MODE === 'pause') await ev(() => window.BANNON_CAPTURE.step(10, 1 / 30, { render: false }), null, 120000);
    await sleep(4000);
  }
  if (!bound) { log('NOT BOUND'); dump(); process.exit(3); }
  let official = false, drive = 0;
  if (BOOT_MODE !== 'pause') { // loadpause/realtime: entrance timers are real
    const entStart = Date.now();
    for (let dl = Date.now() + 600000; Date.now() < dl;) {
      await sleep(3000);
      // loadpause: sim is paused, so the entrance sequence cannot progress
      // on real timers alone (measured: official null, no skip chip, 100s+).
      // Drive it with render-free capture steps — virtual clock installs on
      // first step, entrance timers then advance in game time, no SwiftShader.
      if (BOOT_MODE === 'loadpause') await ev(() => window.BANNON_CAPTURE.step(30, 1 / 30, { render: false }), null, 120000);
      const st = await state();
      log('ENTRANCE-RT', 'official', st && st.official, 'chip', st && st.chip,
        'fighters', String(JSON.stringify(st && st.fighters)).slice(0, 220));
      if (typeof st === 'string' && /crashed|closed/.test(st)) { log('STATE LOST entrance-rt'); dump(); process.exit(4); } if (!st || typeof st !== 'object') { await sleep(4000); continue; }
      if (st.official) { official = true; break; }
      if (Date.now() - entStart > 45000) { log('ENTRANCE bound: proceeding to staging (official/chip never arrived)'); break; }
      if (Date.now() - entStart > (BOOT_MODE === 'loadpause' ? 8000 : 25000) && st.chip) {
        await ev(() => { const c = document.getElementById('bannonSeqSkipAll'); if (c) c.click(); return 1; }, null, 60000);
        await sleep(8000);
        const st2 = await state();
        log('ENTRANCE-RT after skip', st2 && st2.official, String(JSON.stringify(st2 && st2.fighters)).slice(0, 220));
        official = !!(st2 && st2.official); break;
      }
    }
    await sleep(5000);
  }
  for (let dl = Date.now() + (official ? 0 : 60000); Date.now() < dl;) { // GATE2 bound
    const st = await state();
    log('ENTRANCE', 'official', st && st.official, 'chip', st && st.chip, 'drive', drive, 'preset', st && st.preset);
    if (typeof st === 'string' && /crashed|closed/.test(st)) { log('STATE LOST (page crash?)'); dump(); process.exit(4); } if (!st || typeof st !== 'object') { await sleep(4000); continue; }
    if (st.official) { official = true; break; }
    if (st && st.chip && drive >= 15) // skip entrances at first chip: long virtual-time drives cycle arenas and OOM SwiftShader await ev(() => { const c = document.getElementById('bannonSeqSkipAll'); if (c) c.click(); return 1; }, null, 60000);
    await ev(n => window.BANNON_CAPTURE.step(n, 1 / 30, { render: false }), 15, 300000);
    drive += 15; if (drive > 3600) break;
  }
  result.official = official; result.driveFrames = drive;
  // Pause realtime rendering while the arena attaches (SwiftShader OOM x4
  // measured when arena parse + realtime render run together); loaders and
  // virtual timers still progress via capture steps without render.
  await ev(() => { if (window.BANNON_CAPTURE) window.BANNON_CAPTURE.enable(true); return 1; }, null, 60000);
  for (let dl = Date.now() + (+(process.env.ARENA_WAIT_MS || 150000)); Date.now() < dl;) {
    const st = await state();
    if (st && (process.env.BLOCK_HEAVY || st.arenaReady)) { result.arenaPresetMatch = st.preset; break; }
    log('ARENA2-WAIT', st && st.preset);
    await ev(() => window.BANNON_CAPTURE.step(1, 1 / 30, { render: false }), null, 120000);
    await sleep(4000);
  }
  // NO-PROCEDURAL GATE (owner 2026-12-18): capture may not proceed as
  // proof unless the real 2K ring kit + 2K arena are attached and the
  // procedural ring is hidden. BLOCK_HEAVY/NO_RENDER = telemetry only.
  let noProc = null;
  for (let dl = Date.now() + (+(process.env.NOPROC_WAIT_MS || 180000)); Date.now() < dl;) {
    noProc = await ev(() => window.__NO_PROCEDURAL_GATE ? window.__NO_PROCEDURAL_GATE() : null, null, 60000);
    if (noProc && noProc.pass) break;
    if (process.env.BLOCK_HEAVY) break;
    log('NO-PROC-WAIT', JSON.stringify(noProc && noProc.fails));
    await ev(() => window.BANNON_CAPTURE.step(1, 1 / 30, { render: false }), null, 120000);
    await sleep(4000);
  }
  result.noProceduralGate = noProc;
  log('NO-PROCEDURAL GATE', noProc && noProc.pass ? 'PASS' : 'FAIL', JSON.stringify(noProc && noProc.fails));
  if (!process.env.BLOCK_HEAVY && !(noProc && noProc.pass)) {
    log('NO-PROCEDURAL GATE FAIL — capture aborted, procedural fallback is not proof');
    dump(); await ctx.close(); await browser.close(); server.close(); process.exit(3);
  }
  // Fail loud if a visual asset 404'd in-page despite preflight (proxy
  // fallback must never reach footage).
  const visual404 = notFound.filter(p => VISUAL_ASSETS.some(a => p.endsWith(a)));
  result.visual404 = visual404;
  if (visual404.length && !process.env.BLOCK_HEAVY) {
    log('VISUAL ASSET 404 FAIL —', visual404.join(', '), 'proxy fallback is not proof');
    dump(); await ctx.close(); await browser.close(); server.close(); process.exit(7);
  }
  log('MATCH READY', JSON.stringify(await state()).slice(0, 500)); dump();
  // GATE2 deterministic clip residency: await ANIMFIX preloadAll before
  // staging so writer ownership cannot depend on fetch timing. Real
  // async fetch resolves without capture steps; poll, fail loud on timeout.
  await ev(() => { window.__preloadDone = null;
    if (window.BANNON_ANIMFIX && window.BANNON_ANIMFIX.preloadAll)
      window.BANNON_ANIMFIX.preloadAll().then(r => { window.__preloadDone = r; },
        e => { window.__preloadDone = { error: String(e && e.message || e) }; });
    else window.__preloadDone = { error: 'no preloadAll' };
    return 1; }, null, 60000);
  for (let dl = Date.now() + 240000; Date.now() < dl;) {
    const pr = await ev(() => window.__preloadDone, null, 60000);
    if (pr) { result.preload = pr; log('PRELOAD', JSON.stringify(pr).slice(0, 300)); break; }
    await sleep(2000);
  }
  if (!result.preload || result.preload.error) {
    log('PRELOAD FAIL', JSON.stringify(result.preload)); dump();
    await ctx.close(); await browser.close(); server.close(); process.exit(8);
  }


  log('DIAG nan', JSON.stringify(await ev(() => fighters.slice(0,2).map(f => {
    const bad=[]; for (const j in f.J||{}) { const jp=f.J[j];
      if (jp&&jp.pos&&(!Number.isFinite(jp.pos.x+jp.pos.y+jp.pos.z)||!Number.isFinite(jp.tgt.x+jp.tgt.y+jp.tgt.z))) bad.push(j); }
    return {name:f.opts&&f.opts.name, state:f.state, x:f.x, z:f.z, bad,
      pelvis: f.worldJoint ? f.worldJoint('pelvis') : null,
      root: f.root ? [f.root.position.x, f.root.position.y, f.root.position.z] : null,
      model: f.model ? [f.model.position.x, f.model.position.y, f.model.position.z] : null,
      afx: f._afx ? {mode:f._afx.mode, clip:f._afx.clip||null} : null}; }), null, 60000)));
  log('ROPES', JSON.stringify(await ev(() => (window.__ringRopes||[]).slice(0,4).map(r =>
    ({ry:r.ry, n:r.chain&&r.chain.nodes?r.chain.nodes.length:0,
      first:r.chain&&r.chain.nodes?[r.chain.nodes[0].x,r.chain.nodes[0].y,r.chain.nodes[0].z]:null,
      mid:r.chain&&r.chain.nodes?(()=>{const m=r.chain.nodes[r.chain.nodes.length>>1];return [m.x,m.y,m.z];})():null})),
    null, 60000)));
  // Stage + warmup renders (shader compile at settled tier).
  const stage = () => ev(arg => { const SEGMENT_GAP = arg.gap;
    if (window.__reseedRng) window.__reseedRng(arg.seed); // GATE2: route RNG stream starts here, every run
    window.__camShot = null;
    // Entrance-skip in capture leaves both fighters zone=FLOOR stacked at x~0
    // (measured); a FLOOR-zone wrapper snaps staged positions back. Put them
    // in the ring properly: zone/zoneY/root all consistent (disclosed staging).
    fighters.forEach((f, i) => { f.state = 'idle'; f.stateTime = 0;
      f.zone = 'RING'; f.zoneY = 0; f._entering = false;
      f.ragdoll = false; f.grappling = false; f.grappleStage = 0;
      // GATE2 staging normalization (disclosed): entrance/boot leftovers
      // (clip phase, airLift, pin/grab links, momentum) differed run to
      // run and changed the seeded route. Staging is the one disclosed
      // reset; make it complete so the route starts from the same state.
      f.airLift = 0; f.spin = 0; f._airPitch = 0; f.climbT = 0;
      f.perchCorner = null; f.diveType = null; f._airLiftEase = false;
      f.grabbedBy = null; f.grabTarget = null; f._pinTarget = null; f._pinBy = null;
      f.vx = 0; f.vz = 0; f._afx = null; f._afxNat = null; f._afxAction = null;
      f._causeAt = 0; f._causeKindLive = null;
      f._physBlend = 0; f.traumaBuffer = null; f._cornerAimHoldT = 0;
      f.ropeEdge = null; f.ropeGripT = 0; f.ropeClimbT = 0;
      if (f.wob) for (const k in f.wob) { const w = f.wob[k];
        if (w) { w.x = w.y = w.z = w.vx = w.vy = w.vz = 0; } }
      if (f.model && f.model.userData) { const U = f.model.userData;
        U.__dp = null; U.__driven = {};
        if (U.mapped) U.mapped.forEach(mp => { if (mp) mp._pt = null; }); }
      f._physBlend = 0; f.traumaBuffer = null; f._cornerAimHoldT = 0;
      f.ropeEdge = null; f.ropeGripT = 0; f.ropeClimbT = 0;
      if (f.wob) for (const k in f.wob) { const w = f.wob[k];
        if (w) { w.x = w.y = w.z = w.vx = w.vy = w.vz = 0; } }
      if (f.model && f.model.userData) { const U = f.model.userData;
        U.__dp = null; U.__driven = {};
        if (U.mapped) U.mapped.forEach(mp => { if (mp) mp._pt = null; });
        f.model.traverse(o => { if (o.isSkinnedMesh && o.skeleton) o.skeleton.pose(); }); }
      if (f.J) for (const k in f.J) { const j = f.J[k];
        if (j && j.snap && j.tgt) j.snap(j.tgt.x, j.tgt.y, j.tgt.z); }
      f.hp = i === 0 ? 10000 : 9000; f.facing = i === 0 ? 0 : Math.PI; f.dir = i === 0 ? 1 : -1;
      // GATE2: entrance fighting left damage/stamina/momentum state that
      // changed pin/getup/AI decisions run to run.
      f.hpPerm = 0; f.parts = null; f.stamina = 100; f.momentum = 0;
      f.poise = 100; f.adrenaline = 0; f.invuln = 0; f.flash = 0;
      f.squash = 1; f.hurtZ = 0; f._sinceHit = 99; f.isBleeding = false;
      f._cutValue = 0; f.walkMag = 0; f.wantMove = 0; f.running = false;
      f.runCharge = 0; f.reboundT = 0; f.aiState = 'neutral';
      if (f.vel) { f.vel.x = 0; f.vel.z = 0; }
      // capture-paused entrance-skip stacks both at centre; place apart at the
      // same spots the realtime entrance leaves them (disclosed staging)
      const gap = SEGMENT_GAP; f.x = i === 0 ? -gap / 2 : gap / 2; f.z = 0;
      if (f.root) f.root.position.set(f.x, 0, f.z); });
    fighters[1].aiTimer = 9999; fighters[1].isPlayer = true; // hold opponent: AI never drives a player-flagged fighter (disclosed)
    // GATE2 root tracer: setter trap naming the writer of any root step
    // >0.15m in one write (teleport forensics; disclosed, TRACE_ROOT=1).
    if (arg.traceRoot && !window.__rootTrace) { window.__rootTrace = [];
      fighters.slice(0, 2).forEach(f => { for (const k of ['x', 'z']) {
        let v = f[k];
        Object.defineProperty(f, k, { configurable: true, enumerable: true,
          get() { return v; },
          set(nv) { if (Math.abs(nv - v) > 0.15 && window.__rootTrace.length < 40)
              window.__rootTrace.push({ who: f.opts && f.opts.name, k, from: +v.toFixed(3),
                to: +nv.toFixed(3), state: f.state,
                stack: (new Error().stack || '').split('\n').slice(2, 6).join(' | ').slice(0, 500) });
            v = nv; } }); } }); }
    if (fighters[2]) { const r = fighters[2]; // referee to his corner (disclosed)
      r.x = 2.35; r.z = -2.35; r.state = 'idle'; r.stateTime = 0;
      r.zone = 'RING'; r.zoneY = 0; r.ragdoll = false; r.grappling = false;
      r.airLift = 0; r.vx = 0; r.vz = 0; r._afx = null; r.aiTimer = 0.5;
      if (r.root) r.root.position.set(2.35, 0, -2.35); }
    return fighters.map(f => [f.x, f.z, f.zone]); }, { gap: SEGMENT.gap || 2.76, seed: SEED, traceRoot: !!process.env.TRACE_ROOT }, 60000);
  log('WARMUP-STAGE', JSON.stringify(await stage()));
  await ev(() => { window.__camShot = null;
    try { camPos.set(0, 3.3, 7.2); camLook.set(-0.3, 1.05, 0); } catch (e) {}
    return 1; }, null, 60000);
  for (let w = 0; w < 1; w++) log('WARMUP', w, JSON.stringify(await ev(() => window.BANNON_CAPTURE.step(1, 1 / 30, window.__NO_RENDER ? { render: false } : undefined), null, 300000)).slice(0, 200));
  // staging is ONCE, after warmup renders, before the bell; never repeated
  log('STAGED-ONCE', JSON.stringify(await stage()));
  // Bell condition is met (entrances done, both in ring) but the phase poll
  // starves under the capture virtual clock (combat:false measured) — ring it
  // through the game's own manual bell, disclosed.
  log('BELL', JSON.stringify(await ev(() => { const before = window.BANNON_PHASE ? window.BANNON_PHASE.state() : null;
    if (window.BANNON_PHASE && !window.BANNON_PHASE.officialMatch()) window.BANNON_PHASE.ringBell();
    return { before, after: window.BANNON_PHASE ? window.BANNON_PHASE.state() : null }; }, null, 60000)));
  log('DIAG2', JSON.stringify(await ev(() => ({ gameState: typeof gameState !== 'undefined' ? gameState : null,
    combat: window.__combatLive, official: window.__officialMatch,
    fighters: fighters.map(f => (f.opts && f.opts.name) + ':' + f.state + ':p' + (f.isPlayer ? 1 : 0)),
    keys: typeof keys !== 'undefined' ? Object.keys(keys).filter(k => keys[k]) : null }), null, 60000)));
  await ev(() => { window.BANNON_CAPTURE.enable(true); return 1; }, null, 60000);
  // Settle OBSERVE (no writes): if the game itself resets staged fighters
  // toward centre after the bell, that is a game reset to fix in the game,
  // not something the harness may paper over by re-staging every step
  // (corefix_proof2 re-staged up to 40 times here). Record the drift.
  const settle = [];
  for (let si = 0; si < 12; si++) {
    const chk = await ev(() => { window.BANNON_CAPTURE.step(1, 1 / 30, { render: false });
      return fighters.slice(0, 2).map(f => [+f.x.toFixed(3), +f.z.toFixed(3), f.state, f.zone]); }, null, 180000);
    settle.push(chk);
    if (si % 10 === 0) log('SETTLE-OBSERVE', si, JSON.stringify(chk));
  }
  result.settleDrift = { first: settle[0], last: settle[settle.length - 1] };
  log('SETTLE-DRIFT', JSON.stringify(result.settleDrift));


  if (process.env.PROBE) {
    for (let i=0;i<2;i++){ const r=await ev(() => { const before=fighters.slice(0,2).map(f=>[f.x,f.z,f.state]);
        window.BANNON_CAPTURE.step(1,1/30,{render:false});
        return {before, after:fighters.slice(0,2).map(f=>{ const bad=[];
          for (const j in f.J||{}){const jp=f.J[j]; if(jp&&jp.pos&&(!Number.isFinite(jp.pos.x+jp.pos.y+jp.pos.z)||!Number.isFinite(jp.tgt.x+jp.tgt.y+jp.tgt.z)))bad.push(j);}
          return {x:f.x,z:f.z,state:f.state,bad,root:f.root?[f.root.position.x,f.root.position.z]:null};}),
          afx: window.BANNON_ANIMFIX?window.BANNON_ANIMFIX.stats():null}; }, null, 120000);
      log('PROBE', i, JSON.stringify(r).slice(0,700)); }
    await browser.close(); server.close(); process.exit(0);
  }
  // ---- scripted proof timeline, one capture frame per iteration ----
  const framesDir = path.join(OUT, 'frames');
  for (const f of fs.readdirSync(framesDir)) fs.unlinkSync(path.join(framesDir, f));
  const rows = []; let phase = SEGMENT.start, phaseFrame = 0, frame = 0, heldKey = null;
  const teleStream = fs.createWriteStream(path.join(OUT, 'telemetry.jsonl'));
  const PHASE_ORDER = ['idle','walkAway','walk','strafe','strafeBack','runAway','run','settle','punch','recover','walk2','grapple','lift','throw','pinWalk','pin'];
  const endIdx = PHASE_ORDER.indexOf(SEGMENT.end);
  const captions = { recover: 'RECOVER — opponent back on his feet', idle: 'IDLE — upright 2K26 idle', walkAway: 'WALK — distance-matched steps',
    walk: 'WALK — distance-matched steps', strafe: 'STRAFE — opponent-facing circle',
    strafeBack: 'STRAFE — opponent-facing circle', runAway: 'RUN — real run clip',
    run: 'RUN — real run clip', settle: 'PUNCH COMBO — jab, cross, jab',
    punch: 'PUNCH COMBO — jab, cross, jab', walk2: 'GRAPPLE — collar & elbow lockup',
    grapple: 'GRAPPLE — collar & elbow lockup', lift: 'GRAPPLE — lift', throw: 'THROW — grapple delivery', pinWalk: 'PIN — cover the downed opponent', pin: 'PIN — cover, referee counts' };
  // Real keyboard only, exactly once per press/hold. Synthetic re-dispatch
  // (proof2) double-fired attacks and, with no e.repeat guard in the game,
  // restarted strikes/grapples. inputMark tells the gate a real input landed
  // on this frame (legal state re-entry).
  let inputMark = null;
  const setKey = async k => { if (heldKey && heldKey !== k) { await page.keyboard.up(heldKey); heldKey = null; }
    if (k && heldKey !== k) { await page.keyboard.down(k); heldKey = k; inputMark = k; } };
  const wall = [];
  let pressCount = 0;
  const press = async k => { // GATE2: reseed before press so move-variant picks are reproducible
    const s = (SEED ^ Math.imul(++pressCount, 0x9E3779B1)) >>> 0;
    await ev(sd => { if (window.__reseedRng) window.__reseedRng(sd); return 1; }, s, 60000);
    await page.keyboard.press(k); inputMark = k; };
  // State-driven route (2026-12-18 core-fix lane). Measured defects in the
  // old timed route: 's' is block-hold (strafeBack was 55 block frames,
  // captioned strafe); the strike combo downs VIPER and the timed walk2
  // then walked past him into the ropes (ropegrab/vault/dive captioned
  // grapple, lockup never engaged, VIPER down 234 frames). Now: ArrowDown
  // strafes back without blocking, the route waits for VIPER to stand,
  // approaches closed-loop to his actual position, presses G only from
  // idle/walk in range with him upright, and lift/throw advance only on
  // grapple state proof (J = position/lift, K = deliver, as the
  // grapple-flush harness measured). Engagement is asserted in proof.json.
  if (phase === 'strafe') await setKey('w'); // segment entry key (full route sets it on transition)
  const engagement = { lockupFrames: 0, liftFrames: 0, throwDownFrames: 0, grapplePresses: 0, pinFrames: 0, pinCoverFrames: 0 };
  const upright = st => ['idle', 'walk', 'run', 'block', 'guard'].includes(st);
  const MAX_FRAMES = +(process.env.MAX_FRAMES || SEGMENT.cap); // segment cap; full route 1400
  while (frame < MAX_FRAMES) {
    if (PHASE_ORDER.indexOf(phase) > endIdx) break; // segment done
    const last = rows[rows.length - 1];
    const dist = last ? Math.hypot(last.f[0].x - last.f[1].x, last.f[0].z - last.f[1].z) : 2.3;
    const pf = frame - phaseFrame;
    if (phase !== (globalThis.__lastPhase || null)) { globalThis.__lastPhase = phase;
      let _h = SEED >>> 0; for (const c of phase) _h = (Math.imul(_h, 31) + c.charCodeAt(0)) >>> 0;
      await ev(s => { if (window.__reseedRng) window.__reseedRng(s); return 1; }, _h, 60000); }
    const px = last ? last.f[0].x : 0, pz = last ? last.f[0].z : 0;
    const go = async (ph, key) => { phase = ph; phaseFrame = frame; await setKey(key); };
    if (last && last.f[0].grappling && last.f[0].stage === 1) engagement.lockupFrames++;
    if (last && last.f[0].grappling && last.f[0].stage >= 2) engagement.liftFrames++;
    if (phase === 'throw' && last && ['falling', 'down'].includes(last.f[1].state)) engagement.throwDownFrames++;
    if (last && last.f[1].state === 'pinnedDown') engagement.pinFrames++;
    if (last && last.f[0].state === 'pinCover') engagement.pinCoverFrames++;
    if (phase === 'idle' && pf >= 45) await go('walkAway', 'a');
    else if (phase === 'walkAway' && (px <= -1.85 || pf >= 70)) await go('walk', 'd');
    else if (phase === 'walk' && (dist <= 1.9 || pf >= 80)) await go('strafe', 'w');
    else if (phase === 'strafe' && (pz <= -0.85 || pf >= 55)) await go('strafeBack', 'ArrowDown');
    else if (phase === 'strafeBack' && (pz >= -0.1 || pf >= 55)) { await go('runAway', 'a'); await press('r'); }
    else if (phase === 'runAway' && (px <= -2.2 || pf >= 70)) await go('run', 'd');
    else if (phase === 'run' && (dist <= 1.15 || pf >= 90)) { await go('settle', null);
      await page.keyboard.up('r'); }
    else if (phase === 'settle' && pf >= 8) { phase = 'punch'; phaseFrame = frame; }
    else if (phase === 'punch') {
      if (pf === 0) await press('j'); else if (pf === 22) await press('k'); else if (pf === 46) await press('j');
      else if (pf >= 78) await go('recover', null);
    }
    else if (phase === 'recover') {
      // wait until VIPER is standing SUSTAINED (measured: 1 idle frame then
      // back down -> G became a pin, grapple never engaged) and attacker free
      engagement._up = (last && upright(last.f[1].state) && upright(last.f[0].state)) ? (engagement._up || 0) + 1 : 0;
      // back away while he is down: standing over a downed opponent auto-pins
      // (measured route4: pinnedDown 654f, grapple never engaged)
      if (last && dist < 1.9 && !upright(last.f[1].state)) {
        const dx = last.f[0].x - last.f[1].x, dz = last.f[0].z - last.f[1].z;
        await setKey(Math.abs(dx) >= Math.abs(dz) ? (dx > 0 ? 'd' : 'a') : (dz > 0 ? 'ArrowDown' : 'w'));
      } else if (heldKey) await setKey(null);
      if (engagement._up >= 20) { engagement._up = 0; await go('walk2', null); }
      else if (pf >= 600) await go('walk2', null);
    }
    else if (phase === 'walk2') {
      if (last && dist <= 1.05 && upright(last.f[1].state)) { await go('grapple', null); }
      else if (pf >= 240) { await go('grapple', null); }
      else if (last) {
        const dx = last.f[1].x - last.f[0].x, dz = last.f[1].z - last.f[0].z;
        const key = Math.abs(dx) >= Math.abs(dz) ? (dx > 0 ? 'd' : 'a') : (dz > 0 ? 'ArrowDown' : 'w');
        await setKey(key);
      }
    }
    else if (phase === 'grapple') {
      if (last && (['pinnedDown','down','falling','getup'].includes(last.f[1].state) || last.f[0].state === 'pinCover') && pf >= 30) {
        await go('recover', null); // G became a pin / he went back down: wait for standing, retry
      }
      else if (last && ['pinnedDown','down','falling'].includes(last.f[0].state) && pf >= 30) {
        await go('recover', null); // GATE3: VIPER countered and downed/pinned BANNON (run4 grapple loop to OOM): wait for both standing, retry
      }
      else if (last && last.f[0].grappling && last.f[0].stage === 1 && pf >= 20) {
        phase = 'lift'; phaseFrame = frame; await press('j');
      } else if (pf >= 300) { if (last && last.f[0].grappling) { phase = 'lift'; phaseFrame = frame; await press('j'); } else await go('recover', null); }
      else if (last && !last.f[0].grappling && upright(last.f[0].state) && upright(last.f[1].state)) {
        if (dist > 1.25) { // step back into range, closed-loop
          const dx = last.f[1].x - last.f[0].x, dz = last.f[1].z - last.f[0].z;
          await setKey(Math.abs(dx) >= Math.abs(dz) ? (dx > 0 ? 'd' : 'a') : (dz > 0 ? 'ArrowDown' : 'w'));
        } else if (pf % 20 === 0) { await setKey(null); engagement.grapplePresses++; await press('g'); }
      }
    }
    else if (phase === 'lift') {
      if (last && last.f[0].grappling && last.f[0].stage >= 2 && pf >= 24) {
        phase = 'throw'; phaseFrame = frame; await press('k');
      } else if (pf >= 120) { phase = 'throw'; phaseFrame = frame; await press('k'); }
      else if (pf > 0 && pf % 25 === 0 && last && last.f[0].grappling && last.f[0].stage === 1) await press('j');
    }
    else if (phase === 'throw') {
      // deliver press can be refused while _liftMinT (hoist time) runs out;
      // keep pressing K until the delivery actually happens or time is up
      if (pf > 0 && pf % 20 === 0 && last && last.f[0].grappling) await press('k');
      // GATE3: advance the moment the throw has landed (opponent down/
      // falling, attacker free and upright, sustained 3 capture frames).
      // The old fixed pf>=110 wait outlasted the down window (~54 telemetry
      // frames measured run2): VIPER got up, walked to the corner, and the
      // pinWalk chase climbed the turnbuckle instead of pinning.
      engagement._downFree = (last && ['down', 'falling'].includes(last.f[1].state) &&
        !last.f[0].grappling && upright(last.f[0].state)) ? (engagement._downFree || 0) + 1 : 0;
      if (engagement._downFree >= 3) { engagement._downFree = 0; await go('pinWalk', null); }
      else if (pf >= 110) await go('pinWalk', null);
    }
    else if (phase === 'pinWalk') {
      // CONVERGENCE Wave 1: pin proof. Walk closed-loop to the downed
      // opponent and press G (game: standing over downed opp = pin cover;
      // kb-hints ZONE context pin / G grapple). No harness writes.
      if (last && (last.f[0].state === 'pinCover' || last.f[1].state === 'pinnedDown')) await go('pin', null);
      // GATE3: pin window missed (opponent upright sustained) -> recover
      // and retry the grapple route; never chase an upright opponent into
      // the corner (measured run2: chase -> climb/midrope/perch, no pin).
      else if (last && upright(last.f[1].state) && (engagement._pinUp = (engagement._pinUp || 0) + 1) >= 25) {
        engagement._pinUp = 0; await go('recover', null);
      }
      else if (pf >= 240) await go('recover', null); // GATE3 pinWalk grab/getup loop ran to frame cap with no pin: retry route
      else if (last && dist <= 1.0 && ['down','pinnedDown','falling'].includes(last.f[1].state)) {
        engagement._pinUp = 0;
        await setKey(null); if (pf % 10 === 0) await press('g');
      } else if (last) {
        if (!upright(last.f[1].state)) engagement._pinUp = 0;
        const dx = last.f[1].x - last.f[0].x, dz = last.f[1].z - last.f[0].z;
        await setKey(Math.abs(dx) >= Math.abs(dz) ? (dx > 0 ? 'd' : 'a') : (dz > 0 ? 'ArrowDown' : 'w'));
      }
    }
    else if (phase === 'pin') { if (pf >= 120) break; }
    const fw0 = Date.now();
    let r = null;
    for (let attempt = 0; attempt < 3 && (!r || !r.png); attempt++) {
    r = await ev(arg => {
      const [caption, phaseName, FRAME_Q] = arg;
      // NO harness writes to fighters here. Camera only: smoothed midpoint
      // (directed close broadcast shot via the game's __camShot override).
      const midX = (fighters[0].x + fighters[1].x) / 2;
      if (window.__auditCamX == null) window.__auditCamX = midX;
      window.__auditCamX += (midX - window.__auditCamX) * 0.08;
      const cx = window.__auditCamX;
      window.__camShot = { px: cx, py: 1.75, pz: 3.35, lx: cx, ly: 0.95, lz: 0, w: 1, speed: 60 }; window.__baseFov = 40;
      const sampleTele = () => {
      // per-frame telemetry for the self-audit gate (read-only sampling)
      // J_ keys are the gate's vocabulary; Mixamo bodies (BANNON/VIPER) map
      // onto them — without this the gate was blind to every joint on the
      // two proof bodies (joints:{} measured 2026-12-17).
      const JOINT_MAP = { J_Root: ['J_Root'], J_Hips: ['J_Hips', 'mixamorigHips'],
        J_Spine1: ['J_Spine1', 'mixamorigSpine'], J_Spine2: ['J_Spine2', 'mixamorigSpine1'],
        J_Chest: ['J_Chest', 'mixamorigSpine2'], J_Neck: ['J_Neck', 'mixamorigNeck'],
        J_Head: ['J_Head', 'mixamorigHead'],
        J_Shoulder_L: ['J_Shoulder_L', 'J_Bicep_L', 'mixamorigLeftArm'],
        J_Elbow_L: ['J_Elbow_L', 'mixamorigLeftForeArm'], J_Wrist_L: ['J_Wrist_L', 'mixamorigLeftHand'],
        J_Shoulder_R: ['J_Shoulder_R', 'J_Bicep_R', 'mixamorigRightArm'],
        J_Elbow_R: ['J_Elbow_R', 'mixamorigRightForeArm'], J_Wrist_R: ['J_Wrist_R', 'mixamorigRightHand'],
        J_Leg_L: ['J_Leg_L', 'J_Thigh_L', 'mixamorigLeftUpLeg'], J_Knee_L: ['J_Knee_L', 'mixamorigLeftLeg'],
        J_Foot_L: ['J_Foot_L', 'mixamorigLeftFoot'], J_Toe_L: ['J_Toe_L', 'mixamorigLeftToeBase'],
        J_Leg_R: ['J_Leg_R', 'J_Thigh_R', 'mixamorigRightUpLeg'], J_Knee_R: ['J_Knee_R', 'mixamorigRightLeg'],
        J_Foot_R: ['J_Foot_R', 'mixamorigRightFoot'], J_Toe_R: ['J_Toe_R', 'mixamorigRightToeBase'] };
      const JOINTS = Object.keys(JOINT_MAP);
      const slot = P => P ? { hash: P.hash, kind: P.kind, act: P.act == null ? null : P.act, t: +P.t.toFixed(4), w: +P.w.toFixed(4),
        rate: P.rate, dur: +P.dur.toFixed(3), win: P.win, loop: !!P.loop, out: !!P.out, lock: !!P.lock } : null;
      return fighters.slice(0, 2).map(f => {
        if (!f.__auditBones) { f.__auditBones = {}; const byName = {};
          if (f.model) f.model.traverse(o => { if (o.isBone && o.name && !byName[o.name]) byName[o.name] = o; });
          for (const j of JOINTS) for (const n of JOINT_MAP[j]) if (byName[n]) { f.__auditBones[j] = byName[n]; break; } }
        if (!f.__auditBind) { f.__auditBind = {};
          const SEG = [['candy-twist-upperarm-l','J_Shoulder_L','J_Elbow_L'],
            ['candy-twist-upperarm-r','J_Shoulder_R','J_Elbow_R'],
            ['candy-twist-forearm-l','J_Elbow_L','J_Wrist_L'],
            ['candy-twist-forearm-r','J_Elbow_R','J_Wrist_R'],
            ['candy-twist-thigh-l','J_Leg_L','J_Knee_L'],
            ['candy-twist-thigh-r','J_Leg_R','J_Knee_R']];
          const bindQ = bone => { let M = null;
            if (f.model) f.model.traverse(o => { if (M || !o.isSkinnedMesh || !o.skeleton) return;
              const i = o.skeleton.bones.indexOf(bone);
              if (i >= 0 && o.skeleton.boneInverses[i]) M = o.skeleton.boneInverses[i].clone().invert(); });
            if (!M) return null;
            const qq = new THREE.Quaternion();
            M.decompose(new THREE.Vector3(), qq, new THREE.Vector3()); return qq; };
          for (const [kind, a, b] of SEG) {
            const qa = f.__auditBones[a] && bindQ(f.__auditBones[a]);
            const qb = f.__auditBones[b] && bindQ(f.__auditBones[b]);
            if (qa && qb) { const rel = qa.invert().multiply(qb).invert();
              f.__auditBind[kind] = [+rel.x.toFixed(4), +rel.y.toFixed(4), +rel.z.toFixed(4), +rel.w.toFixed(4)]; } } }
        const joints = {}, jointQuats = {}, v = new THREE.Vector3(), q = new THREE.Quaternion();
        for (const j of JOINTS) { const b = f.__auditBones[j]; if (!b) continue;
          b.getWorldPosition(v); joints[j] = [+v.x.toFixed(4), +v.y.toFixed(4), +v.z.toFixed(4)];
          b.getWorldQuaternion(q); jointQuats[j] = [+q.x.toFixed(4), +q.y.toFixed(4), +q.z.toFixed(4), +q.w.toFixed(4)]; }
        return { name: f.opts && f.opts.name, state: f.state, stateTime: +(f.stateTime || 0).toFixed(4),
          x: +f.x.toFixed(4), z: +f.z.toFixed(4), zoneY: f.zoneY || 0, facing: f.facing,
          hp: Math.round(f.hp), grappling: !!f.grappling, stage: f.grappleStage || 0,
          url: f.model && f.model.userData ? (f.model.userData.url || null) : null,
          attackKey: f.attackData ? (f.attackData.name || f.attackData.key || 'atk') : null,
          model: f.model ? [+f.model.position.x.toFixed(4), +f.model.position.y.toFixed(4), +f.model.position.z.toFixed(4)] : null,
          modelYaw: f.model ? +f.model.rotation.y.toFixed(4) : null,
          clip: slot(f._afx && f._afx.cur), prevClip: slot(f._afx && (f._afx.prev || (f._afx.olds && f._afx.olds[f._afx.olds.length-1]))), joints, jointQuats, bindRelInv: f.__auditBind, volMaxDeg: f._volMaxDeg || 0,
          // cause ledger + layer-stack + twist distribution (gate v2)
          cause: (f._causeAt && performance.now() - f._causeAt < 700) ? (f._causeKind || 'engine-cause')
            : (f._causeKindLive || null),
          ghostBlocked: f._ghostBlocked ? f._ghostBlocked.st : null,
          layers: f._layers ? Object.values(f._layers) : null,
          twistHelpers: f._twistAngles ? Object.fromEntries(Object.entries(f._twistAngles).map(([k, v]) => [k, v.frac])) : null,
          locoChanges: f._afx ? (f._afx.locoChanges || 0) : 0,
          locoFlicker: f._afx ? (f._afx.locoFlicker || 0) : 0 };
      });
      };
      // 60Hz audit (owner 2026-12-18): two 1/60 substeps per 30fps video
      // frame, telemetry sampled after EACH substep; screenshot on 2nd.
      const loop1 = window.BANNON_CAPTURE.step(1, 1 / 60, { render: false });
      const tele1 = sampleTele();
      const loop = window.BANNON_CAPTURE.step(1, 1 / 60, window.__NO_RENDER ? { render: false } : undefined);
      const F = fighters.slice(0, 2);
      if (window.__NO_RENDER) { /* telemetry-only: no canvas readback */ }
      const src = renderer.domElement, W = src.width, H = src.height;
      if (!window.__proofCanvas) window.__proofCanvas = document.createElement('canvas');
      const c = window.__proofCanvas; c.width = W; c.height = H;
      const g = c.getContext('2d'); g.drawImage(src, 0, 0);
      const s = W / 640;
      g.fillStyle = 'rgba(0,0,0,0.55)'; g.fillRect(0, 0, W, 46 * s);
      F.forEach((f, i) => { const bw = W * 0.36, x = i === 0 ? 14 * s : W - 14 * s - bw;
        g.fillStyle = '#fff'; g.font = `bold ${15 * s}px sans-serif`; g.textAlign = i === 0 ? 'left' : 'right';
        g.fillText((f.opts && f.opts.name) || ('P' + (i + 1)), i === 0 ? x : x + bw, 20 * s);
        g.fillStyle = '#333'; g.fillRect(x, 26 * s, bw, 9 * s);
        g.fillStyle = i === 0 ? '#e33' : '#36c';
        const frac = Math.max(0, Math.min(1, f.hp / 10000));
        g.fillRect(i === 0 ? x : x + bw * (1 - frac), 26 * s, bw * frac, 9 * s); });
      g.fillStyle = '#fff'; g.font = `bold ${17 * s}px sans-serif`; g.textAlign = 'center';
      g.fillText((document.getElementById('timer') || {}).textContent || '', W / 2, 24 * s);
      // small broadcast lower-third only (presentation standard: no centre text)
      g.font = `bold ${13 * s}px sans-serif`; g.textAlign = 'left';
      const tw = g.measureText(caption).width;
      g.fillStyle = 'rgba(0,0,0,0.62)'; g.fillRect(12 * s, H - 34 * s, tw + 18 * s, 22 * s);
      g.fillStyle = '#ffd75e'; g.fillText(caption, 21 * s, H - 19 * s);
      // Labeled touch buttons (game's own labels: LIGHT ATK/HEAVY ATK/GRAB/
      // STRIKE+/DODGE-REV/FINISHER/RUN/RB-pin; DOM cannot be canvas-read,
      // so composited from the same label set, active phase highlighted).
      const btns = [['LIGHT ATK','punch'],['HEAVY ATK','punch'],['GRAB','grapple'],['STRIKE+','punch'],['DODGE/REV',''],['FINISHER',''],['RUN','run'],['RB PIN','pin']];
      btns.forEach((b, bi) => { const bw2 = 62 * s, bh = 20 * s, bx = W - 10 * s - bw2, by = H - 44 * s - (btns.length - bi) * (bh + 4 * s);
        const on = b[1] && phaseName && phaseName.indexOf(b[1]) === 0;
        g.fillStyle = on ? 'rgba(255,180,40,0.92)' : 'rgba(10,14,24,0.72)'; g.fillRect(bx, by, bw2, bh);
        g.strokeStyle = 'rgba(255,255,255,0.65)'; g.strokeRect(bx, by, bw2, bh);
        g.fillStyle = on ? '#111' : '#fff'; g.font = `bold ${10 * s}px sans-serif`; g.textAlign = 'center';
        g.fillText(b[0], bx + bw2 / 2, by + 14 * s); });
      g.fillStyle = 'rgba(255,255,255,0.75)'; g.font = `${9 * s}px sans-serif`; g.textAlign = 'right';
      g.fillText('fixed-step capture 30fps video / 60Hz audit — realtime FPS measured separately', W - 10 * s, H - 8 * s);
      const tele = sampleTele();
      return { loop, loop1, png: window.__NO_RENDER ? 'data:,' : c.toDataURL('image/jpeg', FRAME_Q), f: tele, f1: tele1 };
    }, [captions[phase], phase, +(process.env.FRAME_Q || 0.82)], +(process.env.FRAME_EVAL_MS || 120000));
    if (!r || !r.png) log('CAP-RETRY', frame, phase, 'attempt', attempt, JSON.stringify(r).slice(0, 120));
    }
    if (!r || !r.png) { teleStream.end(); dump();
      console.error('SEGMENT ABORT frame', frame, phase, JSON.stringify(r).slice(0, 200), 'telemetry.jsonl preserved');
      await browser.close().catch(() => {}); server.close(); process.exit(6); }
    if (!process.env.NO_RENDER) fs.writeFileSync(path.join(framesDir, 'f' + String(frame).padStart(5, '0') + '.jpg'),
      Buffer.from(r.png.split(',')[1], 'base64'));
    const row1 = { frame: frame * 2, phase, input: inputMark, harnessWrites: [], f: r.f1, gameTimeS: r.loop1 && r.loop1.gameTimeS };
    const row2 = { frame: frame * 2 + 1, phase, input: null, harnessWrites: [], f: r.f, gameTimeS: r.loop && r.loop.gameTimeS };
    rows.push(row1, row2); teleStream.write(JSON.stringify(row1) + '\n' + JSON.stringify(row2) + '\n'); inputMark = null;
    if (Date.now() - fw0 > +(process.env.FRAME_WALL_MAX_MS || 180000)) { teleStream.end(); dump();
      console.error('SEGMENT ABORT frame wall', Date.now() - fw0, 'ms at frame', frame, phase, 'telemetry.jsonl preserved');
      await browser.close().catch(() => {}); server.close(); process.exit(6); }
    wall.push(Date.now() - fw0);
    if (frame % 15 === 0) log('CAP', frame, phase, 'dist', dist.toFixed(2), r.f.map(f => f.name + ':' + f.state).join(','), 'wallMs', wall[wall.length - 1]);
    frame++;
  }
  await setKey(null);
  const teleJson = JSON.stringify(rows);
  fs.writeFileSync(path.join(OUT, 'telemetry.json'), teleJson);
  const gate = analyze(rows);
  // MODEL-CLEANLINESS GATE wired into capture: telemetry audit (crush/
  // cross/stretch) + GLB audit of the two fighter bodies actually bound.
  try {
    const ct = cleanliness.auditTelemetry(rows); // per-fighter array
    const ctPass = ct.every(r => r.pass);
    result.cleanlinessTelemetry = { pass: ctPass, perFighter: ct };
    log('CLEANLINESS telemetry', ctPass ? 'PASS' : 'FAIL', JSON.stringify(ct.map(r => r.fails.slice(0, 3))));
    if (!ctPass) { gate.pass = false; gate.fails.push({ kind: 'model-cleanliness-telemetry', frame: -1, who: '-', detail: JSON.stringify(ct.map(r => [r.who, r.fails.slice(0, 3)])) }); gate.failCount++; }
  } catch (e) { log('CLEANLINESS telemetry ERROR', e.message); result.cleanlinessTelemetry = { pass: false, error: e.message }; gate.pass = false; }
  try {
    const urls = [...new Set(rows.flatMap(r => r.f.map(f => f.url)).filter(Boolean))];
    result.cleanlinessGlb = urls.map(u => {
      const fp = path.join(ROOT, decodeURIComponent(String(u).split('?')[0]).replace(/^\//, ''));
      if (!fs.existsSync(fp)) return { url: u, pass: false, error: 'not on disk' };
      const a = cleanliness.auditGlb(fp);
      return { url: u, pass: a.pass, fails: a.fails, warns: a.warns, stats: a.stats };
    });
    log('CLEANLINESS glb', JSON.stringify(result.cleanlinessGlb).slice(0, 300));
  } catch (e) { log('CLEANLINESS glb ERROR', e.message); result.cleanlinessGlb = [{ pass: false, error: e.message }]; }
  // evidence binding (audit A): gate verdict is bound to THIS telemetry;
  // mp4 hash added after encode below. Reused footage cannot carry PASS.
  const crypto = require('crypto');
  gate.evidence = { telemetrySha256: crypto.createHash('sha256').update(teleJson).digest('hex'),
    telemetryFrames: rows.length, sampleHz: gate.stats.sampleHz, videoFps: 30,
    commit: (() => { for (const d of [ROOT, path.resolve(__dirname, '..', '..')]) {
      try { return require('child_process').execFileSync('git', ['-C', d, 'rev-parse', 'HEAD']).toString().trim(); } catch (_) {} }
      return null; })(), seed: SEED };
  fs.writeFileSync(path.join(OUT, 'gate.json'), JSON.stringify(gate, null, 1));
  result.evidence = gate.evidence;
  result.engagement = engagement;
  if (process.env.TRACE_ROOT) result.rootTrace = await ev(() => window.__rootTrace || null, null, 60000);
  result.engaged = (process.env.SEGMENT || 'full') === 'grapple' || (process.env.SEGMENT || 'full') === 'throw-pin' || (process.env.SEGMENT || 'full') === 'full'
    ? engagement.lockupFrames > 0 && engagement.liftFrames > 0 : true; // loco/punch segments assert via gate+phases
  if ((process.env.SEGMENT || '') === 'throw-pin') result.engaged = result.engaged && engagement.pinCoverFrames > 0;
  log('ENGAGEMENT', JSON.stringify(engagement), result.engaged ? 'ENGAGED' : 'NEVER-ENGAGED');
  result.gate = { pass: gate.pass && result.engaged, failCount: gate.failCount, warnCount: gate.warnCount,
    fails: gate.fails.slice(0, 40), warns: gate.warns.slice(0, 20), stats: gate.stats };
  log('SELF-AUDIT GATE', gate.pass ? 'PASS' : 'FAIL', gate.failCount, 'fail events,', gate.warnCount, 'warn events');
  for (const e of gate.fails.slice(0, 30)) log(' GATE-FAIL', e.kind, '@' + e.frame, e.who, e.detail, e.count ? 'x' + e.count : '');
  const mp4 = path.join(OUT, 'bannon-selfaudit-proof.mp4');
  if (process.env.NO_RENDER) { result.capture = { frames: frame, fps: 30, noRender: true,
      phases: [...new Set(rows.map(r => r.phase))] };
    log('TELEMETRY DONE (NO_RENDER)', JSON.stringify(result.capture)); dump();
    await ctx.close(); await browser.close(); server.close();
    process.exit(result.gate && result.gate.pass && (result.telemetryOnly || (result.noProceduralGate && result.noProceduralGate.pass)) ? 0 : 1); }
  execFileSync('ffmpeg', ['-y', '-framerate', '30', '-i', path.join(framesDir, 'f%05d.jpg'),
    '-vf', 'scale=960:540:flags=lanczos', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '17',
    '-preset', 'medium', '-movflags', '+faststart', mp4], { stdio: 'pipe' });
  const probe = JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-count_frames',
    '-show_entries', 'stream=width,height,r_frame_rate,nb_read_frames,duration', '-of', 'json', mp4]).toString());
  result.evidence.mp4Sha256 = require('crypto').createHash('sha256').update(fs.readFileSync(mp4)).digest('hex');
  gate.evidence.mp4Sha256 = result.evidence.mp4Sha256;
  fs.writeFileSync(path.join(OUT, 'gate.json'), JSON.stringify(gate, null, 1));
  result.capture = { frames: frame, fps: 30, telemetryFrames: rows.length, sampleHz: 60, gameSeconds: +(frame / 30).toFixed(2), mp4, probe,
    wallMsPerFrameAvg: Math.round(wall.reduce((a, b) => a + b, 0) / wall.length),
    phases: [...new Set(rows.map(r => r.phase))],
    hpStart: rows[0].f.map(f => f.hp), hpEnd: rows[rows.length - 1].f.map(f => f.hp) };
  log('CAPTURE DONE', JSON.stringify(result.capture)); dump();

  if (process.env.SKIP_REALTIME) { await ctx.close(); await browser.close(); server.close(); log('DONE (realtime skipped)'); process.exit(result.gate && result.gate.pass && (result.telemetryOnly || (result.noProceduralGate && result.noProceduralGate.pass)) ? 0 : 1); }
  // ---- realtime FPS, measured separately (SwiftShader, POTATO tier) ----
  await ev(() => { window.BANNON_CAPTURE.enable(false); window.__raf.length = 0; return window.BANNON_LOOP_STATS(); }, null, 60000);
  const rt0 = await ev(() => window.BANNON_LOOP_STATS(), null, 60000);
  const wall0 = Date.now(); await sleep(12000);
  const rt1 = await ev(() => ({ loop: window.BANNON_LOOP_STATS(), raf: window.__raf.length,
    tier: window.BANNON_PERF ? window.BANNON_PERF.tier() : null,
    perfFps: window.BANNON_PERF ? window.BANNON_PERF.fps() : null }), null, 120000);
  const wallS = (Date.now() - wall0) / 1000;
  result.realtime = { wallS: +wallS.toFixed(1), rafFrames: rt1.raf, renderFps: +(rt1.raf / wallS).toFixed(2),
    gameTimeDeltaS: +(rt1.loop.gameTimeS - rt0.gameTimeS).toFixed(3),
    gameSpeedRatio: +(((rt1.loop.gameTimeS - rt0.gameTimeS)) / wallS).toFixed(3),
    stepsDelta: rt1.loop.steps - rt0.steps, droppedDeltaS: +(rt1.loop.droppedTimeS - rt0.droppedTimeS).toFixed(3),
    tier: rt1.tier, perfFps: rt1.perfFps, note: 'SwiftShader software rendering on GPU-less VM; not a phone/GPU verdict' };
  log('REALTIME', JSON.stringify(result.realtime)); dump();
  await ctx.close(); await browser.close(); server.close(); log('DONE'); process.exit(result.gate && result.gate.pass && (result.telemetryOnly || (result.noProceduralGate && result.noProceduralGate.pass)) ? 0 : 1);
})().catch(e => { console.error('FATAL', e); process.exit(1); });
