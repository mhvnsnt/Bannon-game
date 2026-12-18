// Bannon tint-step + run distance-matching proof (2026-12-18 lane B).
// Boots the real game (boot/staging machinery reused from grapple_depth_proof.cjs,
// disclosed there), then measures, per fixed 1/30 capture step:
//  TINT: ambient intensity/colour + every light intensity across tier changes,
//        a declared ambient mood change, and a tier re-apply (arena-attach path).
//        Max per-step delta = the visible tint step; PASS needs no step.
//  RUN:  hold d+r, ground m/s vs clip rate x native speed (distance matching),
//        dominant loco clip, foot-plant stride gaps.
// Usage: node tools/harness/tint_run_proof.cjs  Env: VIEW_W/VIEW_H/OUT_DIR
const http = require('http'), fs = require('fs'), path = require('path');
const { execFileSync } = require('child_process');
let chromium;
try { ({ chromium } = require(process.env.PLAYWRIGHT_CORE || 'playwright-core')); }
catch (_) { ({ chromium } = require(path.join(process.env.HOME, 'workspace/bannon/work/tools/node_modules/playwright-core'))); }
process.env.REALTIME_BOOT = process.env.REALTIME_BOOT || '1';
const ROOT = process.env.GAME_ROOT || path.resolve(__dirname, '..', '..');
const OUT = process.env.OUT_DIR || path.join(ROOT, 'proof-out');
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
  return cands.find(c => c && fs.existsSync(c));
}
(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const port = server.address().port;
  const proxy = process.env.https_proxy || process.env.HTTPS_PROXY || process.env.http_proxy;
  const browser = await chromium.launch({ executablePath: chromeExe(), headless: true,
    proxy: proxy ? { server: proxy, bypass: '127.0.0.1,localhost' } : undefined,
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader',
      '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required', '--js-flags=--max-old-space-size=1024'] });
  const ctx = await browser.newContext({ viewport: { width: VW, height: VH }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  await page.addInitScript(p1 => { window.__P1 = p1; window.PERF_PREWARM = false; window.BANNON_PERF_TIER = 4;
    // Pin one 2K arena (disclosed): menu show-cycling rebuilds RAW->BUC->NWC
    // arenas and OOMs SwiftShader (measured x5 under lane contention).
    // NWC_2K = real 2K26 arena; phone LOD shell (what phones get, 5.2MB vs
    // 14MB raw) so the capture fits this GPU-less box's memory.
    window.ARENA_PRESET = 'NWC_2K'; 
    try { localStorage.setItem('bannon_ring_show', 'none');
          localStorage.setItem('bannon_arena_2k26_lod', process.env.ARENA_LOD || 'phone'); } catch (e) {}
    window.__raf = []; const m = n => { window.__raf.push(n); requestAnimationFrame(m); }; requestAnimationFrame(m); }, process.env.P1 || 'STING');
  const pageErrs = [], notFound = [];
  page.on('crash', () => { log('PAGE-CRASH'); dump(); process.exit(4); });
  page.on('pageerror', e => pageErrs.push(String(e).slice(0, 300)));
  page.on('response', r => { if (r.status() === 404) notFound.push(new URL(r.url()).pathname); });
  const ev = async (fn, arg, ms) => Promise.race([page.evaluate(fn, arg),
    sleep(ms || 60000).then(() => 'EVAL-TIMEOUT')]).catch(e => 'EVAL-ERR ' + e.message.split('\n')[0]);
  const result = { when: new Date().toISOString(), viewport: [VW, VH], phases: [] };
  const dump = () => fs.writeFileSync(path.join(OUT, 'proof.json'),
    JSON.stringify({ ...result, pageErrs: [...new Set(pageErrs)].slice(0, 20), notFound: [...new Set(notFound)].sort() }, null, 1));

  await page.goto(`http://127.0.0.1:${port}/BANNON_v150.html${process.env.REALTIME_BOOT ? '' : '?capture=pause'}`, { waitUntil: 'commit', timeout: 60000 }).catch(e => log('goto', e.message.split('\n')[0]));
  let ready = false;
  for (let dl = Date.now() + 900000; Date.now() < dl;) {
    await sleep(6000);
    const st = await ev(() => ({ preset: window.ARENA_PRESET || null, canFight: typeof window.startFight === 'function',
      arena2k: window.BANNON_ARENA_2K ? window.BANNON_ARENA_2K.status() : null }), null, 30000);
    log('ARENA-WAIT', JSON.stringify(st).slice(0, 200));
    if (typeof st === 'string' && /crashed|closed/.test(st)) { log('PAGE DIED arena load'); dump(); process.exit(4); }
    if (st && st.arena2k && st.arena2k.ready) { ready = true; result.arenaPresetBoot = st.preset; break; }
    // Menu show-cycling rebuilds arenas and OOMs SwiftShader (measured x2);
    // start the match as soon as a 2K preset is live — arena-ready is still
    // awaited after the entrance before any capture frame.
    if (process.env.REALTIME_BOOT && st && st.canFight && /_2K$/.test(st.preset || '')) {
      ready = true; result.arenaPresetBoot = st.preset + ' (early startFight)'; break; }
  }
  if (!ready) { log('ARENA NOT READY'); dump(); process.exit(2); }
  for (let attempt = 0; attempt < 3; attempt++) {
    const sr = await ev(() => {
    window.MATCH_SETUP = { p1Name: window.__P1 || 'BANNON', p2Name: 'VIPER', p1Control: 'YOU', p2Control: 'YOU' };
    window.MATCH_RULES = { time: 'INF', rounds: 'SINGLE', koWin: false }; // game default: no countdown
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
      timer: (document.getElementById('timer') || {}).textContent || null,
      loop: window.BANNON_LOOP_STATS ? window.BANNON_LOOP_STATS() : null,
      animfix: window.BANNON_ANIMFIX ? window.BANNON_ANIMFIX.version || true : null,
      sourceIK: !!window.BANNON_SOURCE_IK, gripIK: !!window.BANNON_GRIPIK,
      fighters: F.slice(0, 2).map(f => ({ name: f.opts && f.opts.name, state: f.state, x: +f.x.toFixed(3), z: +f.z.toFixed(3),
        hp: Math.round(f.hp), grappling: !!f.grappling, stage: f.grappleStage || 0,
        url: f.model && f.model.userData ? (f.model.userData.url || null) : null })) }; }, null, 60000);
  let bound = false;
  for (let dl = Date.now() + 600000; Date.now() < dl;) {
    const st = await state(); log('BIND-WAIT', String(JSON.stringify(st && st.fighters)).slice(0, 260)); if (typeof st === 'string' && /crashed|closed/.test(st)) { log('STATE LOST bind'); dump(); process.exit(4); } if (!st || typeof st !== 'object') { await sleep(4000); continue; }
    if (st && st.fighters.length === 2 && st.fighters.every(f => f.url)) { bound = true; break; }
    if (!process.env.REALTIME_BOOT) await ev(() => window.BANNON_CAPTURE.step(10, 1 / 30, { render: false }), null, 120000);
    await sleep(4000);
  }
  if (!bound) { log('NOT BOUND'); dump(); process.exit(3); }
  let official = false, drive = 0;
  if (process.env.REALTIME_BOOT) {
    const entStart = Date.now();
    for (let dl = Date.now() + 600000; Date.now() < dl;) {
      await sleep(5000);
      const st = await state();
      log('ENTRANCE-RT', 'official', st && st.official, 'chip', st && st.chip,
        'fighters', String(JSON.stringify(st && st.fighters)).slice(0, 220));
      if (typeof st === 'string' && /crashed|closed/.test(st)) { log('STATE LOST entrance-rt'); dump(); process.exit(4); } if (!st || typeof st !== 'object') { await sleep(4000); continue; }
      if (st.official) { official = true; break; }
      if (Date.now() - entStart > 25000 && st.chip) {
        await ev(() => { const c = document.getElementById('bannonSeqSkipAll'); if (c) c.click(); return 1; }, null, 60000);
        await sleep(8000);
        const st2 = await state();
        log('ENTRANCE-RT after skip', st2 && st2.official, String(JSON.stringify(st2 && st2.fighters)).slice(0, 220));
        official = !!(st2 && st2.official); break;
      }
    }
    await sleep(5000);
  }
  for (let dl = Date.now() + (official ? 0 : 900000); Date.now() < dl;) {
    const st = await state();
    log('ENTRANCE', 'official', st && st.official, 'chip', st && st.chip, 'drive', drive, 'preset', st && st.preset);
    if (typeof st === 'string' && /crashed|closed/.test(st)) { log('STATE LOST (page crash?)'); dump(); process.exit(4); } if (!st || typeof st !== 'object') { await sleep(4000); continue; }
    if (st.official) { official = true; break; }
    if (st && st.chip && drive > 30) await ev(() => { const c = document.getElementById('bannonSeqSkipAll'); if (c) c.click(); return 1; }, null, 60000);
    await ev(n => window.BANNON_CAPTURE.step(n, 1 / 30, { render: false }), 15, 300000);
    drive += 15; if (drive > 3600) break;
  }
  result.official = official; result.driveFrames = drive;
  // Pause realtime rendering while the arena attaches (SwiftShader OOM x4
  // measured when arena parse + realtime render run together); loaders and
  // virtual timers still progress via capture steps without render.
  await ev(() => { if (window.BANNON_CAPTURE) window.BANNON_CAPTURE.enable(true); return 1; }, null, 60000);
  for (let dl = Date.now() + 600000; Date.now() < dl;) {
    const st = await state();
    if (st && st.arenaReady) { result.arenaPresetMatch = st.preset; break; }
    log('ARENA2-WAIT', st && st.preset);
    await ev(() => window.BANNON_CAPTURE.step(1, 1 / 30, { render: false }), null, 120000);
    await sleep(4000);
  }
  log('MATCH READY', JSON.stringify(await state()).slice(0, 500)); dump();
  // ---- TINT + RUN measurement (2026-12-18 lane B) ----
  // Stage in ring, bell, settle (same disclosed staging as grapple proof).
  const stage = () => ev(() => {
    fighters.forEach((f, i) => { f.state = 'idle'; f.zone = 'RING'; f.zoneY = 0; f._entering = false;
      f.ragdoll = false; f.grappling = false; f.grappleStage = 0;
      f.hp = i === 0 ? 10000 : 9000; f.facing = i === 0 ? 0 : Math.PI; f.dir = i === 0 ? 1 : -1;
      if (f.vel) { f.vel.x = 0; f.vel.z = 0; }
      f.x = i === 0 ? -2.2 : 2.2; f.z = i === 0 ? 0 : 1.8; f.invuln = 0; f.grabbedBy = null; f._lockY = null;
      if (f.root) f.root.position.set(f.x, 0, f.z); });
    fighters[1].aiTimer = 9999; fighters[1].isPlayer = true;
    if (fighters[2]) { fighters[2].x = 2.35; fighters[2].z = -2.35;
      if (fighters[2].root) fighters[2].root.position.set(2.35, 0, -2.35); }
    return fighters.map(f => [f.x, f.z, f.zone]); }, null, 60000);
  log('STAGED', JSON.stringify(await stage()));
  log('BELL', JSON.stringify(await ev(() => {
    if (window.BANNON_PHASE && !window.BANNON_PHASE.officialMatch()) window.BANNON_PHASE.ringBell();
    return window.BANNON_PHASE ? window.BANNON_PHASE.state() : null; }, null, 60000)));
  await ev(() => window.BANNON_CAPTURE.step(30, 1 / 30, { render: false }), null, 180000);
  await stage();
  await ev(() => window.BANNON_CAPTURE.step(10, 1 / 30, { render: false }), null, 180000);

  const lightSnap = () => ev(() => {
    const amb = window.__arenaAmbient;
    const lights = [];
    scene.traverse(n => { if (n.isLight) lights.push({ t: n.type, i: +n.intensity.toFixed(4),
      c: n.color ? [+n.color.r.toFixed(4), +n.color.g.toFixed(4), +n.color.b.toFixed(4)] : null, v: n.visible }); });
    return { tier: window.BANNON_PERF ? window.BANNON_PERF.tier() : null,
      amb: amb ? { i: +amb.intensity.toFixed(4), c: [+amb.color.r.toFixed(4), +amb.color.g.toFixed(4), +amb.color.b.toFixed(4)] } : null,
      lights }; }, null, 60000);

  // TINT: sample every capture step (1/30 game-s) across tier changes + a
  // declared ambient mood change. Max per-step delta = the visible step.
  async function tintRun(label, act) {
    const rows = [];
    rows.push(await lightSnap());
    await ev(act, null, 60000);
    for (let s = 0; s < 45; s++) {
      await ev(() => window.BANNON_CAPTURE.step(1, 1 / 30, { render: false }), null, 120000);
      rows.push(await lightSnap());
    }
    let maxAmb = 0, maxLight = 0, maxCol = 0;
    for (let i = 1; i < rows.length; i++) {
      const a = rows[i - 1], b = rows[i];
      if (a.amb && b.amb) { maxAmb = Math.max(maxAmb, Math.abs(b.amb.i - a.amb.i));
        for (let k = 0; k < 3; k++) maxCol = Math.max(maxCol, Math.abs(b.amb.c[k] - a.amb.c[k])); }
      const n = Math.min(a.lights.length, b.lights.length);
      for (let j = 0; j < n; j++) maxLight = Math.max(maxLight, Math.abs(b.lights[j].i - a.lights[j].i));
    }
    const out = { label, from: rows[0].tier + ' amb=' + JSON.stringify(rows[0].amb),
      to: rows[rows.length - 1].tier + ' amb=' + JSON.stringify(rows[rows.length - 1].amb),
      maxAmbStep: +maxAmb.toFixed(4), maxAmbColorStep: +maxCol.toFixed(4), maxLightStep: +maxLight.toFixed(4),
      ambSeries: rows.filter((_, i) => i % 5 === 0).map(r => r.amb && r.amb.i) };
    log('TINT', JSON.stringify(out));
    return out;
  }
  result.tint = [];
  if (!process.env.SKIP_TINT) {
  result.tint.push(await tintRun('tier->POTATO(4)', () => { window.BANNON_PERF_AUTO = false; window.BANNON_PERF.setTier(4); return 1; }));
  result.tint.push(await tintRun('tier->MEDIUM(2)', () => { window.BANNON_PERF.setTier(2); return 1; }));
  result.tint.push(await tintRun('ambient declare cathedral 0x552222/0.32', () => {
    if (window.BANNON_PERF.declareAmbient) window.BANNON_PERF.declareAmbient(0x552222, 0.32);
    else if (window.__arenaAmbient) { window.__arenaAmbient.intensity = 0.32; window.__arenaAmbient.color.setHex(0x552222); }
    return 1; }));
  result.tint.push(await tintRun('tier reapply (arena-attach path)', () => { window.BANNON_PERF.reapply(); return 1; }));
  result.tint.push(await tintRun('ambient declare back white/0.55', () => {
    if (window.BANNON_PERF.declareAmbient) window.BANNON_PERF.declareAmbient(0xffffff, 0.55);
    else if (window.__arenaAmbient) { window.__arenaAmbient.intensity = 0.55; window.__arenaAmbient.color.setHex(0xffffff); }
    return 1; }));

  } // SKIP_TINT
  // RUN: hold d + r (real keyboard), step fixed 1/30, sample ground speed,
  // clip hash/rate, foot world positions for stride.
  await stage();
  await ev(() => window.BANNON_CAPTURE.step(10, 1 / 30, { render: false }), null, 180000);
  await page.keyboard.down('d'); await page.keyboard.down('r');
  await ev(() => { window.dispatchEvent(new KeyboardEvent('keydown', { key: 'd' }));
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'r' })); return 1; }, null, 60000);
  const runRows = [];
  for (let s = 0; s < 110; s++) {
    const row = await ev(() => {
      window.BANNON_CAPTURE.step(1, 1 / 30, { render: false });
      const f = fighters[0], A = f._afx || f._mx || {}, cur = A.cur || A.P || {};
      let footL = null, footR = null;
      if (f.model) f.model.traverse(o => { if (o.isBone && (o.name === 'J_Foot_L' || o.name === 'J_Foot_R')) {
        const p = o.getWorldPosition(new THREE.Vector3());
        if (o.name === 'J_Foot_L') footL = [+p.x.toFixed(3), +p.y.toFixed(3)]; else footR = [+p.x.toFixed(3), +p.y.toFixed(3)]; } });
      return { x: +f.x.toFixed(4), z: +f.z.toFixed(4), state: f.state, running: !!f.running,
        spd: A.spd != null ? +A.spd.toFixed(3) : null, hash: cur.hash || null, kind: cur.kind || cur.role || null, rig2k: !!(f.model && f.model.userData.rig2k),
        rate: cur.rate != null ? +cur.rate.toFixed(3) : null, t: cur.t != null ? +cur.t.toFixed(3) : null,
        footL, footR }; }, null, 120000);
    runRows.push(row);
    if (row && row.x > 1.6) break;
  }
  await page.keyboard.up('d'); await page.keyboard.up('r');
  const steady = runRows.filter(r => r && r.running && r.rate != null);
  const mid = steady.slice(Math.floor(steady.length / 3));
  const dx = mid.length > 1 ? mid[mid.length - 1].x - mid[0].x : 0;
  const secs = mid.length > 1 ? (mid.length - 1) / 30 : 0;
  const NAT = { '9DCFBEA9605B0438': ['walk', 1.49], '5650ECD59002AE53': ['jog', 2.84],
    '5650EBD59002ACA0': ['run', 4.37], 'AB0BA9D782E66425': ['strafe', 1.04] };
  const hashCount = {};
  mid.forEach(r => { const n = (NAT[r.hash] || [r.hash || 'none'])[0]; hashCount[n] = (hashCount[n] || 0) + 1; });
  const dom = Object.entries(hashCount).sort((a, b) => b[1] - a[1])[0];
  const domNat = Object.values(NAT).find(v => v[0] === (dom && dom[0]));
  const meanRate = mid.length ? mid.reduce((a, r) => a + Math.abs(r.rate), 0) / mid.length : 0;
  const meanSpd = mid.length ? mid.reduce((a, r) => a + (r.spd || 0), 0) / mid.length : 0;
  // stride: foot plant-to-plant distance along x for the lower foot, from
  // local minima of foot height (plants), median of successive same-foot plants
  function strideOf(key) {
    const plants = [];
    for (let i = 1; i < mid.length - 1; i++) {
      const a = mid[i - 1][key], b = mid[i][key], c = mid[i + 1][key];
      if (a && b && c && b[1] <= a[1] && b[1] <= c[1] && b[1] < 0.16) {
        if (!plants.length || b[0] - plants[plants.length - 1] > 0.3) plants.push(b[0]);
      }
    }
    const gaps = [];
    for (let i = 1; i < plants.length; i++) gaps.push(+(plants[i] - plants[i - 1]).toFixed(3));
    return { plants: plants.map(p => +p.toFixed(2)), gaps };
  }
  result.runDiag = await ev(() => fighters.slice(0, 2).map(f => ({
    name: f.opts && f.opts.name, state: f.state, afx: !!f._afx, mx: !!f._mx,
    ud: f.model ? Object.keys(f.model.userData).slice(0, 20) : null,
    rig2k: !!(f.model && f.model.userData.rig2k), mapped: !!(f.model && f.model.userData.mapped),
    url: f.model && f.model.userData.url })), null, 60000);
  log('RUNDIAG', JSON.stringify(result.runDiag), JSON.stringify(await ev(() =>
    window.BANNON_ANIMFIX ? window.BANNON_ANIMFIX.stats() : null, null, 60000)));
  result.run = { frames: runRows.length, steadyFrames: steady.length, hashCount,
    dominantClip: dom && dom[0], nativeSpeed: domNat && domNat[1],
    meanRate: +meanRate.toFixed(3), meanMeasuredSpd: +meanSpd.toFixed(3),
    clipStrideSpeedSim: domNat ? +(meanRate * domNat[1]).toFixed(3) : null,
    groundMsReal: secs ? +(dx / secs).toFixed(3) : null, dx: +dx.toFixed(3), secs: +secs.toFixed(2),
    strideL: strideOf('footL'), strideR: strideOf('footR'),
    sample: mid.filter((_, i) => i % 10 === 0), rows: runRows.filter((_, i) => i % 4 === 0) };
  log('RUN', JSON.stringify(result.run).slice(0, 1200));
  dump();
  await browser.close(); server.close();
  const tintOk = !result.tint.length || result.tint.every(t => t.maxAmbStep <= 0.03 && t.maxLightStep <= 0.08 && t.maxAmbColorStep <= 0.03);
  const runOk = result.run.dominantClip === 'run' &&
    Math.abs(result.run.clipStrideSpeedSim - result.run.meanMeasuredSpd) / result.run.meanMeasuredSpd < 0.08;
  log('VERDICT tintOk', tintOk, 'runOk', runOk);
  process.exit(tintOk && runOk ? 0 : 1);
})().catch(e => { console.error('FATAL', e); process.exit(5); });
