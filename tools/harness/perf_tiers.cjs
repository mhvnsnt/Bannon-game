// BANNON PERF TIERS (2026-12-18): measure EVERY BANNON_PERF tier with the
// real 2K arena attached, same route before/after an optimisation lane.
// Boot/staging identical to perf_ranked.cjs (POTATO boot so the late arena
// brick can execute on SwiftShader) except the arena LOD is pinned 'high'
// (raw arena2k26 stem — arena stem is boot-locked, so LOW/POTATO are
// measured against the HEAVIER raw arena, not their phone LOD stem;
// disclosed in output, conservative for those tiers, MEDIUM exact, and no
// procedural fallback anywhere). BANNON_PERF_AUTO=false pins each tier for
// its window; tier order MEDIUM,HIGH,FULL,LOW,POTATO (boot tier first).
// Per tier: realtime render fps + frame-time median/p95, game-speed ratio,
// draw calls/tris (one direct render, autoReset off), scene census
// (objects/meshes visible+hidden/skinned/instanced/materials by type/
// lights/casters/matrixAutoUpdate/frustumCulled-off/transparent/env),
// composer passes, shadow state, crowd status + instanceMatrix upload
// bytes/update, profiling counters (updateArenaAnim/updateHUD/renderer.
// render/Object3D.traverse calls+ms, JS heap delta), BANNON_PERF.report().
// SwiftShader on a GPU-less VM: NOT a phone/GPU verdict. On-device route:
// open the game with ?perf&tier=medium (or low/potato/high/full), play,
// then BANNON_PERF.report() in console; history auto-persists to
// localStorage bannon_perf_log every 6s (BANNON_PERF.history()).
// Usage: LABEL=before OUT_DIR=perf-tiers-before node tools/harness/perf_tiers.cjs
// Env: VIEW_W/VIEW_H REALTIME_S SETTLE_S TIERS=2,3,4
const http = require('http'), fs = require('fs'), path = require('path');
let chromium;
try { ({ chromium } = require(process.env.PLAYWRIGHT_CORE || 'playwright-core')); }
catch (_) { ({ chromium } = require(path.join(process.env.HOME, 'workspace/bannon/work/tools/node_modules/playwright-core'))); }
const ROOT = process.env.GAME_ROOT || path.resolve(__dirname, '..', '..');
const OUT = process.env.OUT_DIR || path.join(ROOT, 'perf-tiers-out');
const VW = +(process.env.VIEW_W || 448), VH = +(process.env.VIEW_H || 252);
const RT_S = +(process.env.REALTIME_S || 8), SETTLE_S = +(process.env.SETTLE_S || 2.5);
const TIER_IDS = (process.env.TIERS || '2,1,0,3,4').split(',').map(Number);
const TIER_NAMES = ['FULL', 'HIGH', 'MEDIUM', 'LOW', 'POTATO'];
fs.mkdirSync(OUT, { recursive: true });
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json',
  '.glb': 'model/gltf-binary', '.gltf': 'model/gltf+json', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.css': 'text/css', '.mp3': 'audio/mpeg', '.wav': 'audio/wav',
  '.ogg': 'audio/ogg', '.m4a': 'audio/mp4', '.svg': 'image/svg+xml', '.wasm': 'application/wasm', '.txt': 'text/plain' };
const server = http.createServer((req, res) => {
  const p = decodeURIComponent(req.url.split('?')[0]);
  const f = path.join(ROOT, (p === '/' ? '/BANNON_v150.html' : p).replace(/^\/+/, ''));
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
  return cands.find(c => c && fs.existsSync(c));
}
// In-page census + profiling-counter snapshot (serialised into evaluate).
const CENSUS = () => {
  const out = { tier: window.BANNON_PERF ? window.BANNON_PERF.tier() : null,
    quality: window.BANNON_QUALITY || null,
    composerBypass: !!window.__composerBypass, bloomEnabled: window.__bloomEnabled,
    passes: window.__composer ? window.__composer.passes.map(p => (p.constructor.name || '?') + ':' + (p.enabled ? 'on' : 'off')) : null,
    preset: window.ARENA_PRESET || null,
    arena2k: window.BANNON_ARENA_2K ? window.BANNON_ARENA_2K.status() : null,
    crowd: window.BANNON_CROWD_2K ? window.BANNON_CROWD_2K.status() : null,
    perfFrame: window.BANNON_PERF_FRAME ? window.BANNON_PERF_FRAME.stats() : null,
    perfReport: window.BANNON_PERF ? window.BANNON_PERF.report() : null,
    environment: !!(typeof scene !== 'undefined' && scene && scene.environment),
    fog: !!(typeof scene !== 'undefined' && scene && scene.fog) };
  try {
    renderer.info.autoReset = false; renderer.info.reset();
    renderer.render(scene, camera);
    const info = { calls: renderer.info.render.calls, tris: renderer.info.render.triangles };
    renderer.info.autoReset = true;
    out.renderer = { pr: renderer.getPixelRatio(), shadow: renderer.shadowMap.enabled,
      shadowType: renderer.shadowMap.type, canvas: [renderer.domElement.width, renderer.domElement.height],
      canvasPixels: renderer.domElement.width * renderer.domElement.height,
      info: { calls: info.calls, tris: info.tris,
        programs: renderer.info.programs ? renderer.info.programs.length : null,
        geometries: renderer.info.memory.geometries, textures: renderer.info.memory.textures } };
  } catch (e) { out.renderer = { err: String(e) }; }
  try {
    let objects = 0, meshes = 0, visibleMeshes = 0, skinned = 0, bones = 0, instanced = 0, instances = 0,
      lights = 0, lit = 0, shadowLights = 0, casters = 0, matrixAuto = 0, noFrustumCull = 0,
      transparent = 0, envMapped = 0, arenaMeshes = 0, arenaVisible = 0, crowdIMs = 0, crowdUploadBytes = 0;
    const mats = new Map(), geos = new Set(), arenaMats = new Map();
    const isShown = o => { let a = o; while (a) { if (a.visible === false) return false; a = a.parent; } return true; };
    scene.traverse(n => {
      objects++;
      if (n.matrixAutoUpdate) matrixAuto++;
      if (n.isBone) bones++;
      if (n.isLight) { lights++; if (n.visible && n.intensity > 0) lit++; if (n.castShadow) shadowLights++; }
      if (!n.isMesh) return;
      meshes++; if (n.castShadow) casters++;
      if (n.isSkinnedMesh) skinned++;
      if (n.frustumCulled === false) noFrustumCull++;
      const shown = isShown(n); if (shown) visibleMeshes++;
      if (n.isInstancedMesh) { instanced++; instances += n.count || 0;
        let a = n, inCrowd = false;
        while (a) { if (a.name && /CROWD/.test(a.name)) { inCrowd = true; break; } a = a.parent; }
        if (inCrowd && shown) { crowdIMs++; crowdUploadBytes += n.instanceMatrix.array.byteLength; } }
      if (n.geometry) geos.add(n.geometry.uuid);
      const ms = Array.isArray(n.material) ? n.material : [n.material];
      ms.forEach(m => { if (m) { mats.set(m.uuid, m.type); if (m.transparent) transparent++; if (m.envMap) envMapped++; } });
      let a = n, inArena = false;
      while (a) { if (a.name && /^BANNON_2K_/.test(a.name)) { inArena = true; break; } a = a.parent; }
      if (inArena) { arenaMeshes++; if (shown) arenaVisible++;
        ms.forEach(m => { if (m) arenaMats.set(m.uuid, m.type); }); }
    });
    const byType = {}; mats.forEach(t => { byType[t] = (byType[t] || 0) + 1; });
    out.scene = { objects, meshes, visibleMeshes, hiddenMeshes: meshes - visibleMeshes, skinnedMeshes: skinned,
      bones, instancedMeshes: instanced, instances, lights, litLights: lit, shadowLights, casters,
      matrixAutoUpdate: matrixAuto, frustumCulledOff: noFrustumCull,
      uniqueMaterials: mats.size, materialsByType: byType, uniqueGeometries: geos.size,
      transparentMaterialRefs: transparent, envMapMaterialRefs: envMapped,
      arenaMeshes, arenaVisibleMeshes: arenaVisible, arenaUniqueMaterials: arenaMats.size,
      crowdVisibleIMs: crowdIMs, crowdInstanceUploadBytesPerUpdate: crowdUploadBytes };
  } catch (e) { out.scene = { err: String(e) }; }
  return out;
};
const PROF_INSTALL = () => {
  if (window.__perfProf) return 'already';
  const P = window.__perfProf = { arenaAnim: { calls: 0, ms: 0 }, hud: { calls: 0, ms: 0 },
    render: { calls: 0, ms: 0 }, traverse: { calls: 0 } };
  const wrap = (obj, key, slot) => { const orig = obj[key]; if (typeof orig !== 'function') return false;
    obj[key] = function () { const s = performance.now(); const r = orig.apply(this, arguments);
      slot.calls++; slot.ms += performance.now() - s; return r; }; return true; };
  P.installed = { arenaAnim: wrap(window, 'updateArenaAnim', P.arenaAnim),
    hud: wrap(window, 'updateHUD', P.hud),
    render: (typeof renderer !== 'undefined') ? wrap(renderer, 'render', P.render) : false };
  try { const proto = window.THREE.Object3D.prototype, orig = proto.traverse;
    proto.traverse = function (cb) { P.traverse.calls++; return orig.call(this, cb); };
    P.installed.traverse = true; } catch (e) { P.installed.traverse = false; }
  return P.installed;
};
const PROF_SNAP = () => ({ prof: JSON.parse(JSON.stringify(window.__perfProf || null)),
  heap: (performance.memory ? performance.memory.usedJSHeapSize : null),
  loop: window.BANNON_LOOP_STATS ? window.BANNON_LOOP_STATS() : null,
  raf: window.__raf ? window.__raf.slice() : [] });
(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const port = server.address().port;
  const proxy = process.env.https_proxy || process.env.HTTPS_PROXY || process.env.http_proxy;
  const browser = await chromium.launch({ executablePath: chromeExe(), headless: true,
    proxy: proxy ? { server: proxy, bypass: '127.0.0.1,localhost' } : undefined,
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader',
      '--enable-unsafe-swiftshader', '--enable-precise-memory-info',
      '--autoplay-policy=no-user-gesture-required', '--js-flags=--max-old-space-size=384'] });
  const ctx = await browser.newContext({ viewport: { width: VW, height: VH }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  await page.addInitScript(() => { window.PERF_PREWARM = false; window.BANNON_PERF_TIER = 4;
    window.BANNON_PERF_AUTO = false; window.ARENA_PRESET = 'NWC_2K';
    try { localStorage.setItem('bannon_ring_show', 'none');
          localStorage.setItem('bannon_arena_2k26_lod', 'high'); } catch (e) {}
    window.__raf = []; const m = n => { window.__raf.push(n); requestAnimationFrame(m); }; requestAnimationFrame(m); });
  const pageErrs = [], notFound = [];
  const result = { when: new Date().toISOString(), label: process.env.LABEL || null,
    conditions: { viewport: [VW, VH], bootTier: 'POTATO boot for staging, arena LOD pinned high (raw arena2k26 stem, boot-locked for all tiers; LOW/POTATO conservative)',
      autoTier: 'OFF (each tier pinned for its window)', realtimeSPerTier: RT_S, settleSPerTier: SETTLE_S,
      tierOrder: TIER_IDS.map(i => TIER_NAMES[i]),
      renderer: 'SwiftShader software rasterizer, GPU-less VM — not a phone/GPU verdict' },
    tiers: {} };
  const dump = () => fs.writeFileSync(path.join(OUT, 'perf-tiers.json'),
    JSON.stringify({ ...result, pageErrs: [...new Set(pageErrs)].slice(0, 20), notFound: [...new Set(notFound)].sort() }, null, 1));
  page.on('crash', () => { log('PAGE-CRASH'); dump(); process.exit(4); });
  page.on('pageerror', e => pageErrs.push(String(e).slice(0, 300)));
  page.on('response', r => { if (r.status() === 404) notFound.push(new URL(r.url()).pathname); });
  const ev = async (fn, arg, ms) => Promise.race([page.evaluate(fn, arg),
    sleep(ms || 60000).then(() => 'EVAL-TIMEOUT')]).catch(e => 'EVAL-ERR ' + e.message.split('\n')[0]);

  await page.goto(`http://127.0.0.1:${port}/BANNON_v150.html`, { waitUntil: 'commit', timeout: 60000 })
    .catch(e => log('goto', e.message.split('\n')[0]));
  let ready = false;
  for (let dl = Date.now() + 900000; Date.now() < dl;) {
    await sleep(6000);
    const st = await ev(() => ({ preset: window.ARENA_PRESET || null, canFight: typeof window.startFight === 'function' }), null, 30000);
    log('ARENA-WAIT', JSON.stringify(st).slice(0, 160));
    if (typeof st === 'string' && /crashed|closed/.test(st)) { log('PAGE DIED'); dump(); process.exit(4); }
    if (st && st.canFight && /_2K$/.test(st.preset || '')) { ready = true; result.arenaPresetBoot = st.preset; break; }
  }
  if (!ready) { log('ARENA NOT READY'); dump(); process.exit(2); }
  for (let attempt = 0; attempt < 3; attempt++) {
    const sr = await ev(() => {
      window.MATCH_SETUP = { p1Name: 'BANNON', p2Name: 'VIPER', p1Control: 'YOU', p2Control: 'YOU' };
      window.MATCH_RULES = { time: 'INF', rounds: 'SINGLE', koWin: false };
      try { difficulty = 0; } catch (e) {}
      if (window.__proofFightStarted) return 'already preset=' + window.ARENA_PRESET;
      window.__proofFightStarted = true;
      window.startFight(); return 'preset=' + window.ARENA_PRESET; }, null, 240000);
    log('startFight', sr);
    if (typeof sr === 'string' && sr.indexOf('preset=') >= 0) break;
    await sleep(10000);
  }
  const state = () => ev(() => { const F = fighters || [];
    return { official: window.__officialMatch ?? null, chip: !!document.getElementById('bannonSeqSkipAll'),
      preset: window.ARENA_PRESET || null,
      arenaReady: !!(window.BANNON_ARENA_2K && window.BANNON_ARENA_2K.status().ready),
      arenaStatus: window.BANNON_ARENA_2K ? window.BANNON_ARENA_2K.status() : null,
      arena26: window.BANNON_ARENA_2K26 && window.BANNON_ARENA_2K26.status ? window.BANNON_ARENA_2K26.status() : null,
      arenaLoadFailed: window.__arenaLoadFailed || null, tier: window.BANNON_PERF ? window.BANNON_PERF.tier() : null,
      fighters: F.slice(0, 2).map(f => ({ name: f.opts && f.opts.name, state: f.state,
        x: +f.x.toFixed(3), z: +f.z.toFixed(3),
        url: f.model && f.model.userData ? (f.model.userData.url || null) : null })) }; }, null, 60000);
  let bound = false;
  for (let dl = Date.now() + 600000; Date.now() < dl;) {
    const st = await state(); log('BIND-WAIT', JSON.stringify(st && st.fighters).slice(0, 240));
    if (st && st.fighters && st.fighters.length === 2 && st.fighters.every(f => f.url)) { bound = true; break; }
    await sleep(4000);
  }
  if (!bound) { log('NOT BOUND'); dump(); process.exit(3); }
  let official = false;
  for (let dl = Date.now() + 600000, entStart = Date.now(); Date.now() < dl;) {
    await sleep(5000);
    const st = await state();
    log('ENTRANCE', 'official', st && st.official, 'chip', st && st.chip);
    if (st && st.official) { official = true; break; }
    if (Date.now() - entStart > 25000 && st && st.chip) {
      await ev(() => { const c = document.getElementById('bannonSeqSkipAll'); if (c) c.click(); return 1; }, null, 60000);
      await sleep(8000);
      const st2 = await state(); official = !!(st2 && st2.official); break;
    }
  }
  result.official = official;
  await sleep(5000);
  await ev(() => { if (window.BANNON_CAPTURE) window.BANNON_CAPTURE.enable(true); return 1; }, null, 60000);
  for (let dl = Date.now() + 600000; Date.now() < dl;) {
    const st = await state();
    if (st && st.arenaReady) { result.arenaPresetMatch = st.preset; result.arenaStatus = st.arenaStatus; break; }
    log('ARENA2-WAIT', st && st.preset, JSON.stringify(st).slice(0, 320)); dump();
    await sleep(6000);
  }
  log('MATCH READY', JSON.stringify(await state()).slice(0, 400)); dump();
  const stage = () => ev(() => { window.__camShot = null;
    fighters.forEach((f, i) => { f.state = 'idle';
      f.zone = 'RING'; f.zoneY = 0; f._entering = false;
      f.ragdoll = false; f.grappling = false; f.grappleStage = 0;
      f.hp = i === 0 ? 10000 : 9000; f.facing = i === 0 ? 0 : Math.PI; f.dir = i === 0 ? 1 : -1;
      if (f.vel) { f.vel.x = 0; f.vel.z = 0; }
      f.x = i === 0 ? -1.5 : 1.26; f.z = 0;
      if (f.root) f.root.position.set(f.x, 0, f.z); });
    fighters[1].aiTimer = 9999; fighters[1].isPlayer = true;
    if (fighters[2]) { fighters[2].x = 2.35; fighters[2].z = -2.35;
      if (fighters[2].root) fighters[2].root.position.set(2.35, 0, -2.35); }
    return fighters.map(f => [f.x, f.z, f.zone]); }, null, 60000);
  await stage();
  await ev(() => { window.__camShot = { px: -0.1, py: 1.9, pz: 4.6, lx: -0.1, ly: 1.0, lz: 0, w: 1, speed: 60 };
    window.__baseFov = 42; try { camPos.set(-0.1, 1.9, 4.6); camLook.set(-0.1, 1.0, 0); } catch (e) {} return 1; }, null, 60000);
  for (let w = 0; w < 1; w++) log('WARMUP', w, JSON.stringify(await ev(() => window.BANNON_CAPTURE.step(1, 1 / 30), null, 300000)).slice(0, 160));
  await stage();
  log('BELL', JSON.stringify(await ev(() => {
    if (window.BANNON_PHASE && !window.BANNON_PHASE.officialMatch()) window.BANNON_PHASE.ringBell();
    return window.BANNON_PHASE ? window.BANNON_PHASE.state() : null; }, null, 60000)));
  await ev(() => { window.BANNON_CAPTURE.enable(true); return 1; }, null, 60000);
  await ev(() => window.BANNON_CAPTURE.step(20, 1 / 30, { render: false }), null, 180000);
  for (let si = 0; si < 40; si++) {
    await stage();
    const chk = await ev(() => { window.BANNON_CAPTURE.step(1, 1 / 60, { render: false });
      return fighters.slice(0, 2).map(f => [+f.x.toFixed(2), +f.z.toFixed(2), f.state, f.zone]); }, null, 180000);
    if (chk && Math.abs(chk[0][0] + 1.5) < 0.35 && Math.abs(chk[1][0] - 1.26) < 0.35) break;
  }
  log('PROF-INSTALL', JSON.stringify(await ev(PROF_INSTALL, null, 60000)));
  // on-device report affordance, verified live
  result.deviceReport = await ev(() => ({ reportKeys: window.BANNON_PERF ? Object.keys(window.BANNON_PERF.report()) : null,
    hudEl: !!document.getElementById('perfHud'), historyLen: window.BANNON_PERF ? window.BANNON_PERF.history().length : null,
    route: '?perf&tier=medium|low|potato|high|full then BANNON_PERF.report(); auto-history localStorage bannon_perf_log via BANNON_PERF.history()' }), null, 60000);
  log('DEVICE-REPORT', JSON.stringify(result.deviceReport)); dump();

  for (const id of TIER_IDS) {
    const name = TIER_NAMES[id];
    log('TIER-BEGIN', name);
    await ev(i => { window.BANNON_CAPTURE.enable(true); window.BANNON_PERF.setTier(i); return window.BANNON_PERF.tier(); }, id, 60000);
    await sleep(1000);
    // crowd rebuild debounce is a virtual timer under capture: advance game
    // time past it without rendering, re-stage, then render for census/shot
    await ev(() => window.BANNON_CAPTURE.step(60, 1 / 30, { render: false }), null, 300000);
    await stage();
    await ev(() => window.BANNON_CAPTURE.step(2, 1 / 30), null, 300000);
    const census = await ev(CENSUS, null, 120000);
    const shot = await ev(() => { const c = document.createElement('canvas');
      c.width = renderer.domElement.width; c.height = renderer.domElement.height;
      c.getContext('2d').drawImage(renderer.domElement, 0, 0);
      return c.toDataURL('image/jpeg', 0.9); }, null, 60000);
    if (shot && shot.startsWith('data:')) fs.writeFileSync(path.join(OUT, 'tier-' + name.toLowerCase() + '.jpg'),
      Buffer.from(shot.split(',')[1], 'base64'));
    // realtime window, tier pinned
    await ev(() => { window.BANNON_CAPTURE.enable(false); window.__raf.length = 0; return 1; }, null, 60000);
    await sleep(SETTLE_S * 1000);
    await ev(() => { window.__raf.length = 0; return 1; }, null, 60000);
    // snap with retry: a timed-out evaluate returns a string, not a snapshot
    const snap = async ms => { for (let i = 0; i < 3; i++) {
      const r = await ev(PROF_SNAP, null, ms);
      if (r && r.loop) return r; log('SNAP-RETRY', name, i, String(r).slice(0, 80)); }
      throw new Error('PROF_SNAP failed for ' + name); };
    const s0 = await snap(120000);
    const wall0 = Date.now(); await sleep(RT_S * 1000);
    const s1 = await snap(180000);
    const wallS = (Date.now() - wall0) / 1000;
    const raf = s1.raf || [];
    const dts = []; for (let i = 1; i < raf.length; i++) dts.push(raf[i] - raf[i - 1]);
    dts.sort((a, b) => a - b);
    const pct = q => dts.length ? +dts[Math.min(dts.length - 1, Math.floor(dts.length * q))].toFixed(1) : null;
    const d = (a, b, k) => (a && b && a[k] && b[k]) ? { calls: b[k].calls - a[k].calls,
      ms: +(b[k].ms - a[k].ms).toFixed(1),
      msPerCall: (b[k].calls - a[k].calls) ? +((b[k].ms - a[k].ms) / (b[k].calls - a[k].calls)).toFixed(3) : null } : null;
    result.tiers[name] = { census,
      realtime: { wallS: +wallS.toFixed(1), rafFrames: raf.length,
        renderFps: +(raf.length / wallS).toFixed(2),
        frameMsMedian: pct(0.5), frameMsP95: pct(0.95),
        gameTimeDeltaS: +(s1.loop.gameTimeS - s0.loop.gameTimeS).toFixed(3),
        gameSpeedRatio: +((s1.loop.gameTimeS - s0.loop.gameTimeS) / wallS).toFixed(3),
        stepsDelta: s1.loop.steps - s0.loop.steps,
        droppedDeltaS: +(s1.loop.droppedTimeS - s0.loop.droppedTimeS).toFixed(3),
        simMsPerStepEma: s1.loop.simMsPerStepEma, renderMsEma: s1.loop.renderMsEma,
        heapDeltaBytes: (s0.heap != null && s1.heap != null) ? s1.heap - s0.heap : null },
      profile: { arenaAnim: d(s0.prof, s1.prof, 'arenaAnim'), hud: d(s0.prof, s1.prof, 'hud'),
        render: d(s0.prof, s1.prof, 'render'),
        traverseCalls: (s0.prof && s1.prof) ? s1.prof.traverse.calls - s0.prof.traverse.calls : null } };
    log('TIER', name, JSON.stringify(result.tiers[name].realtime),
      'calls/tris', census && census.renderer && census.renderer.info,
      'scene', JSON.stringify(census && census.scene).slice(0, 300)); dump();
  }
  await ctx.close(); await browser.close(); server.close(); log('DONE');
})().catch(e => { console.error('FATAL', e); process.exit(1); });
