// Bannon PERF RANKED 1-4 (2026-12-17): before/after FPS under identical
// conditions + smooth fixed-step proof video.
//   (1) single quality-tier owner  (2) composer bypass on low tier
//   (3) crowd LOD                  (4) arena merge / materials reduction
// Same boot/staging as corefix_proof2.cjs: REALTIME boot, BANNON vs VIPER
// real models, 2K arena (phone-LOD shell pinned + disclosed, as proof2),
// tier pinned POTATO (the phone opening tier / this GPU-less box's class),
// viewport 448x252, SwiftShader. Realtime FPS is measured live; the proof
// video is BANNON_CAPTURE fixed-step (exactly 1/30 game-s per frame, sim
// decoupled from render) and is labelled as such on screen.
// Usage: OUT_DIR=perf-out-before CAPTURE_FRAMES=0 node tools/harness/perf_ranked.cjs
//        OUT_DIR=perf-out-after  CAPTURE_FRAMES=300 node tools/harness/perf_ranked.cjs
// Env: VIEW_W/VIEW_H REALTIME_S TIER_SWEEP=1
const http = require('http'), fs = require('fs'), path = require('path');
const { execFileSync } = require('child_process');
let chromium;
try { ({ chromium } = require(process.env.PLAYWRIGHT_CORE || 'playwright-core')); }
catch (_) { ({ chromium } = require(path.join(process.env.HOME, 'workspace/bannon/work/tools/node_modules/playwright-core'))); }
const ROOT = process.env.GAME_ROOT || path.resolve(__dirname, '..', '..');
const OUT = process.env.OUT_DIR || path.join(ROOT, 'perf-out-ranked');
const VW = +(process.env.VIEW_W || 448), VH = +(process.env.VIEW_H || 252);
const FRAMES = +(process.env.CAPTURE_FRAMES || 0);
const RT_S = +(process.env.REALTIME_S || 15);
fs.mkdirSync(path.join(OUT, 'frames'), { recursive: true });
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
const CENSUS = () => {
  const out = { tier: window.BANNON_PERF ? window.BANNON_PERF.tier() : null,
    quality: window.BANNON_QUALITY || null,
    gfx: window.BANNON_GFX ? window.BANNON_GFX.stats() : null,
    composerBypass: !!window.__composerBypass,
    bloomEnabled: window.__bloomEnabled,
    passes: window.__composer ? window.__composer.passes.map(p => (p.constructor.name || '?') + ':' + (p.enabled ? 'on' : 'off')) : null,
    preset: window.ARENA_PRESET || null,
    arena2k: window.BANNON_ARENA_2K ? window.BANNON_ARENA_2K.status() : null,
    arena2k26: window.BANNON_ARENA_2K26 ? window.BANNON_ARENA_2K26.status() : null,
    crowd: window.BANNON_CROWD_2K ? window.BANNON_CROWD_2K.status() : null,
    perfMatch: window.BANNON_PERF_MATCH ? window.BANNON_PERF_MATCH.stats() : null };
  try {
    // renderer.info resets per render() call, so after a composer frame it
    // only shows the final quad (calls=1). Render once with autoReset off
    // to count the whole frame's draw calls / triangles honestly.
    renderer.info.autoReset = false; renderer.info.reset();
    renderer.render(scene, camera);
    const info = { calls: renderer.info.render.calls, tris: renderer.info.render.triangles };
    renderer.info.autoReset = true;
    out.renderer = { pr: renderer.getPixelRatio(), shadow: renderer.shadowMap.enabled,
      shadowType: renderer.shadowMap.type, canvas: [renderer.domElement.width, renderer.domElement.height],
      info: { calls: info.calls, tris: info.tris,
        programs: renderer.info.programs ? renderer.info.programs.length : null,
        geometries: renderer.info.memory.geometries, textures: renderer.info.memory.textures } };
  } catch (e) { out.renderer = { err: String(e) }; }
  try {
    let meshes = 0, visibleMeshes = 0, lights = 0, lit = 0, visLights = 0, casters = 0;
    const mats = new Map(), arenaMats = new Map();
    let arenaMeshes = 0, arenaVisible = 0;
    const isShown = o => { let a = o; while (a) { if (a.visible === false) return false; a = a.parent; } return true; };
    scene.traverse(n => {
      if (n.isLight) { lights++; if (n.visible) visLights++; if (n.visible && n.intensity > 0) lit++; }
      if (!n.isMesh) return;
      meshes++; if (n.castShadow) casters++;
      const shown = isShown(n); if (shown) visibleMeshes++;
      const ms = Array.isArray(n.material) ? n.material : [n.material];
      ms.forEach(m => { if (m) mats.set(m.uuid, m.type); });
      let a = n, inArena = false;
      while (a) { if (a.name && /^BANNON_2K_/.test(a.name)) { inArena = true; break; } a = a.parent; }
      if (inArena) { arenaMeshes++; if (shown) arenaVisible++;
        ms.forEach(m => { if (m) arenaMats.set(m.uuid, m.type); }); }
    });
    const byType = {}; mats.forEach(t => { byType[t] = (byType[t] || 0) + 1; });
    out.scene = { meshes, visibleMeshes, lights, litLights: lit, visibleLights: visLights, casters,
      uniqueMaterials: mats.size, materialsByType: byType,
      arenaMeshes, arenaVisibleMeshes: arenaVisible, arenaUniqueMaterials: arenaMats.size };
  } catch (e) { out.scene = { err: String(e) }; }
  try { out.triBudget = window.BANNON_TRI_BUDGET ? window.BANNON_TRI_BUDGET.census() : null; } catch (e) {}
  if (out.triBudget) { delete out.triBudget.topMeshes; }
  return out;
};
(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const port = server.address().port;
  const proxy = process.env.https_proxy || process.env.HTTPS_PROXY || process.env.http_proxy;
  const browser = await chromium.launch({ executablePath: chromeExe(), headless: true,
    proxy: proxy ? { server: proxy, bypass: '127.0.0.1,localhost' } : undefined,
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader',
      '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required', '--js-flags=--max-old-space-size=384'] });
  const ctx = await browser.newContext({ viewport: { width: VW, height: VH }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  await page.addInitScript(() => { window.PERF_PREWARM = false; window.BANNON_PERF_TIER = 4;
    window.ARENA_PRESET = 'NWC_2K';
    try { localStorage.setItem('bannon_ring_show', 'none');
          localStorage.setItem('bannon_arena_2k26_lod', 'phone'); } catch (e) {}
    window.__raf = []; const m = n => { window.__raf.push(n); requestAnimationFrame(m); }; requestAnimationFrame(m); });
  const pageErrs = [], notFound = [];
  const result = { when: new Date().toISOString(), label: process.env.LABEL || null,
    conditions: { viewport: [VW, VH], tierPin: 'POTATO (BANNON_PERF_TIER=4)', arenaLodPin: 'phone (disclosed, as corefix proof2)',
      renderer: 'SwiftShader software rasterizer, GPU-less VM — not a phone/GPU verdict' } };
  const dump = () => fs.writeFileSync(path.join(OUT, 'perf.json'),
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
    const st = await ev(() => ({ preset: window.ARENA_PRESET || null, canFight: typeof window.startFight === 'function',
      arena2k: window.BANNON_ARENA_2K ? window.BANNON_ARENA_2K.status() : null }), null, 30000);
    log('ARENA-WAIT', JSON.stringify(st).slice(0, 200));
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
      loop: window.BANNON_LOOP_STATS ? window.BANNON_LOOP_STATS() : null,
      fighters: F.slice(0, 2).map(f => ({ name: f.opts && f.opts.name, state: f.state,
        x: +f.x.toFixed(3), z: +f.z.toFixed(3), hp: Math.round(f.hp),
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
    log('ENTRANCE', 'official', st && st.official, 'chip', st && st.chip, JSON.stringify(st && st.fighters).slice(0, 200));
    if (st && st.official) { official = true; break; }
    if (Date.now() - entStart > 25000 && st && st.chip) {
      await ev(() => { const c = document.getElementById('bannonSeqSkipAll'); if (c) c.click(); return 1; }, null, 60000);
      await sleep(8000);
      const st2 = await state();
      log('ENTRANCE after skip', st2 && st2.official);
      official = !!(st2 && st2.official); break;
    }
  }
  await sleep(5000);
  await ev(() => { if (window.BANNON_CAPTURE) window.BANNON_CAPTURE.enable(true); return 1; }, null, 60000);
  for (let dl = Date.now() + 600000; Date.now() < dl;) {
    const st = await state();
    if (st && st.arenaReady) { result.arenaPresetMatch = st.preset; break; }
    log('ARENA2-WAIT', st && st.preset);
    await ev(() => window.BANNON_CAPTURE.step(1, 1 / 30, { render: false }), null, 120000);
    await sleep(4000);
  }
  result.official = official;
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
  log('STAGED0', JSON.stringify(await stage()));
  await ev(() => { window.__camShot = { px: -0.1, py: 1.9, pz: 4.6, lx: -0.1, ly: 1.0, lz: 0, w: 1, speed: 60 };
    window.__baseFov = 42; try { camPos.set(-0.1, 1.9, 4.6); camLook.set(-0.1, 1.0, 0); } catch (e) {} return 1; }, null, 60000);
  for (let w = 0; w < 3; w++) log('WARMUP', w, JSON.stringify(await ev(() => window.BANNON_CAPTURE.step(1, 1 / 30), null, 300000)).slice(0, 160));
  await stage();
  log('BELL', JSON.stringify(await ev(() => { const before = window.BANNON_PHASE ? window.BANNON_PHASE.state() : null;
    if (window.BANNON_PHASE && !window.BANNON_PHASE.officialMatch()) window.BANNON_PHASE.ringBell();
    return { before, after: window.BANNON_PHASE ? window.BANNON_PHASE.state() : null }; }, null, 60000)));
  await ev(() => { window.BANNON_CAPTURE.enable(true); return 1; }, null, 60000);
  await ev(() => window.BANNON_CAPTURE.step(20, 1 / 30, { render: false }), null, 180000);
  for (let si = 0; si < 40; si++) {
    await stage();
    const chk = await ev(() => { window.BANNON_CAPTURE.step(1, 1 / 60, { render: false });
      return fighters.slice(0, 2).map(f => [+f.x.toFixed(2), +f.z.toFixed(2), f.state, f.zone]); }, null, 180000);
    log('SETTLE', si, JSON.stringify(chk));
    if (chk && Math.abs(chk[0][0] + 1.5) < 0.35 && Math.abs(chk[1][0] - 1.26) < 0.35) break;
  }
  // one rendered frame at the staged state, then census (info from that frame)
  await ev(() => window.BANNON_CAPTURE.step(1, 1 / 30), null, 300000);
  result.censusStaged = await ev(CENSUS, null, 120000);
  log('CENSUS', JSON.stringify(result.censusStaged).slice(0, 900)); dump();

  // ---- realtime FPS (the before/after number) ----
  await ev(() => { window.BANNON_CAPTURE.enable(false); window.__raf.length = 0; return 1; }, null, 60000);
  await sleep(3000); // settle: tier re-apply / shader compiles out of the window
  await ev(() => { window.__raf.length = 0; return 1; }, null, 60000);
  const rt0 = await ev(() => window.BANNON_LOOP_STATS(), null, 60000);
  const wall0 = Date.now(); await sleep(RT_S * 1000);
  const rt1 = await ev(() => ({ loop: window.BANNON_LOOP_STATS(), raf: window.__raf.length,
    tier: window.BANNON_PERF ? window.BANNON_PERF.tier() : null,
    perf: window.BANNON_PERF ? window.BANNON_PERF.report() : null }), null, 120000);
  const wallS = (Date.now() - wall0) / 1000;
  result.realtime = { wallS: +wallS.toFixed(1), rafFrames: rt1.raf, renderFps: +(rt1.raf / wallS).toFixed(2),
    gameTimeDeltaS: +(rt1.loop.gameTimeS - rt0.gameTimeS).toFixed(3),
    gameSpeedRatio: +(((rt1.loop.gameTimeS - rt0.gameTimeS)) / wallS).toFixed(3),
    stepsDelta: rt1.loop.steps - rt0.steps, droppedDeltaS: +(rt1.loop.droppedTimeS - rt0.droppedTimeS).toFixed(3),
    tier: rt1.tier, perfReport: rt1.perf };
  log('REALTIME', JSON.stringify(result.realtime).slice(0, 700)); dump();
  result.censusRealtime = await ev(CENSUS, null, 120000);
  log('CENSUS-RT', JSON.stringify(result.censusRealtime).slice(0, 900)); dump();

  // ---- smooth proof video: fixed-step capture, exactly 1/30 game-s/frame ----
  if (FRAMES > 0) {
    await ev(() => { window.BANNON_CAPTURE.enable(true); return 1; }, null, 60000);
    await stage();
    const framesDir = path.join(OUT, 'frames');
    for (const f of fs.readdirSync(framesDir)) fs.unlinkSync(path.join(framesDir, f));
    const rows = []; let phase = 'idle', phaseFrame = 0, frame = 0, heldKey = null;
    const captions = { idle: 'IDLE — upright 2K26 idle', walkAway: 'WALK — distance-matched steps',
      walk: 'WALK — distance-matched steps', strafe: 'STRAFE — opponent-facing circle',
      runAway: 'RUN — real run clip', run: 'RUN — real run clip',
      settle: 'PUNCH COMBO — jab, cross, jab', punch: 'PUNCH COMBO — jab, cross, jab' };
    const setKey = async k => { if (heldKey && heldKey !== k) { await page.keyboard.up(heldKey);
        await ev(key => window.dispatchEvent(new KeyboardEvent('keyup', { key })), heldKey, 30000); heldKey = null; }
      if (k && heldKey !== k) { await page.keyboard.down(k);
        await ev(key => window.dispatchEvent(new KeyboardEvent('keydown', { key })), k, 30000); heldKey = k; } };
    const press = async k => { await page.keyboard.press(k);
      await ev(key => window.dispatchEvent(new KeyboardEvent('keydown', { key })), k, 30000); };
    const wall = [];
    while (frame < FRAMES) {
      const last = rows[rows.length - 1];
      const dist = last ? Math.hypot(last.f[0].x - last.f[1].x, last.f[0].z - last.f[1].z) : 2.76;
      const pf = frame - phaseFrame;
      const px = last ? last.f[0].x : -1.5;
      const go = async (ph, key) => { phase = ph; phaseFrame = frame; await setKey(key); };
      if (phase === 'idle' && pf >= 30) await go('walkAway', 'a');
      else if (phase === 'walkAway' && (px <= -1.9 || pf >= 35)) await go('walk', 'd');
      else if (phase === 'walk' && (dist <= 1.9 || pf >= 45)) await go('strafe', 'w');
      else if (phase === 'strafe' && pf >= 30) await go('runAway', 'a');
      else if (phase === 'runAway' && pf === 2) await press('r');
      else if (phase === 'runAway' && (px <= -2.1 || pf >= 35)) await go('run', 'd');
      else if (phase === 'run' && (dist <= 1.15 || pf >= 50)) { await go('settle', null);
        await ev(() => window.dispatchEvent(new KeyboardEvent('keyup', { key: 'r' })), null, 30000); }
      else if (phase === 'settle' && pf >= 8) { phase = 'punch'; phaseFrame = frame; }
      else if (phase === 'punch') {
        if (pf === 0) await press('j'); else if (pf === 22) await press('k'); else if (pf === 46) await press('j');
        else if (pf >= 90) break;
      }
      const fw0 = Date.now();
      const r = await ev(arg => {
        const [caption, held] = arg;
        if (held) window.dispatchEvent(new KeyboardEvent('keydown', { key: held }));
        if (caption.indexOf('IDLE') === 0) { fighters[0].x = -1.5; fighters[0].z = 0; fighters[1].x = 1.26; fighters[1].z = 0;
          fighters.forEach(f => { f.zone = 'RING'; f.zoneY = 0; if (f.root) f.root.position.set(f.x, 0, f.z); }); }
        fighters[1].zone = 'RING'; fighters[1].zoneY = 0; fighters[1].aiTimer = 9999;
        if (fighters[1].state === 'walk' || fighters[1].state === 'attack') fighters[1].state = 'idle';
        const midX = (fighters[0].x + fighters[1].x) / 2;
        window.__camShot = { px: midX, py: 1.75, pz: 3.6, lx: midX, ly: 0.95, lz: 0, w: 1, speed: 60 };
        window.__baseFov = 40;
        try { camPos.set(midX, 1.75, 3.6); camLook.set(midX, 0.95, 0); } catch (e) {}
        const loop = window.BANNON_CAPTURE.step(1, 1 / 30);
        const src = renderer.domElement, W = src.width, H = src.height;
        if (!window.__proofCanvas) window.__proofCanvas = document.createElement('canvas');
        const c = window.__proofCanvas; c.width = W; c.height = H;
        const g = c.getContext('2d'); g.drawImage(src, 0, 0);
        const F = fighters.slice(0, 2), s = W / 640;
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
        g.font = `bold ${13 * s}px sans-serif`; g.textAlign = 'left';
        const tw = g.measureText(caption).width;
        g.fillStyle = 'rgba(0,0,0,0.62)'; g.fillRect(12 * s, H - 34 * s, tw + 18 * s, 22 * s);
        g.fillStyle = '#ffd75e'; g.fillText(caption, 21 * s, H - 19 * s);
        g.fillStyle = 'rgba(255,255,255,0.75)'; g.font = `${9 * s}px sans-serif`; g.textAlign = 'right';
        g.fillText('fixed-step capture 30fps — realtime FPS measured separately', W - 10 * s, H - 8 * s);
        return { loop, png: c.toDataURL('image/jpeg', 0.88),
          f: F.map(f => ({ name: f.opts && f.opts.name, state: f.state, x: +f.x.toFixed(3), z: +f.z.toFixed(3),
            hp: Math.round(f.hp), grappling: !!f.grappling })) };
      }, [captions[phase], heldKey], 240000);
      if (!r || !r.png) throw new Error('frame ' + frame + ' failed: ' + JSON.stringify(r).slice(0, 200));
      fs.writeFileSync(path.join(framesDir, 'f' + String(frame).padStart(5, '0') + '.jpg'),
        Buffer.from(r.png.split(',')[1], 'base64'));
      rows.push({ frame, phase, f: r.f, gameTimeS: r.loop && r.loop.gameTimeS });
      wall.push(Date.now() - fw0);
      if (frame % 15 === 0) log('CAP', frame, phase, 'dist', dist.toFixed(2), JSON.stringify(r.f), 'wallMs', wall[wall.length - 1]);
      frame++;
    }
    await setKey(null);
    fs.writeFileSync(path.join(OUT, 'frames.json'), JSON.stringify(rows, null, 1));
    const mp4 = path.join(OUT, 'bannon-perf-ranked-proof.mp4');
    execFileSync('ffmpeg', ['-y', '-framerate', '30', '-i', path.join(framesDir, 'f%05d.jpg'),
      '-vf', 'scale=960:540:flags=lanczos', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '17',
      '-preset', 'medium', '-movflags', '+faststart', mp4], { stdio: 'pipe' });
    const probe = JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-count_frames',
      '-show_entries', 'stream=width,height,r_frame_rate,nb_read_frames,duration', '-of', 'json', mp4]).toString());
    result.capture = { frames: frame, fps: 30, gameSeconds: +(frame / 30).toFixed(2), mp4, probe,
      wallMsPerFrameAvg: Math.round(wall.reduce((a, b) => a + b, 0) / wall.length),
      wallMsPerFrameMedian: wall.slice().sort((a, b) => a - b)[wall.length >> 1],
      wallMs: wall,
      phases: [...new Set(rows.map(r => r.phase))],
      hpStart: rows[0].f.map(f => f.hp), hpEnd: rows[rows.length - 1].f.map(f => f.hp) };
    log('CAPTURE DONE', JSON.stringify(result.capture)); dump();
  }
  // ---- tier sweep: one owner moves every lever (MEDIUM = normal tier) ----
  if (process.env.TIER_SWEEP) {
    result.tierSweep = {};
    for (const [name, idx] of [['MEDIUM', 2], ['LOW', 3], ['POTATO', 4]]) {
      await ev(i => { window.BANNON_CAPTURE.enable(true); window.BANNON_PERF.setTier(i); return window.BANNON_PERF.tier(); }, idx, 60000);
      await sleep(1000);
      // crowd rebuild debounce is a virtual timer under capture: advance
      // game time past it without rendering, then render for census
      await ev(() => window.BANNON_CAPTURE.step(60, 1 / 30, { render: false }), null, 300000);
      await ev(() => window.BANNON_CAPTURE.step(2, 1 / 30), null, 300000);
      result.tierSweep[name] = await ev(CENSUS, null, 120000);
      const shot = await ev(() => { const c = document.createElement('canvas');
        c.width = renderer.domElement.width; c.height = renderer.domElement.height;
        c.getContext('2d').drawImage(renderer.domElement, 0, 0);
        return c.toDataURL('image/jpeg', 0.9); }, null, 60000);
      if (shot && shot.startsWith('data:')) fs.writeFileSync(path.join(OUT, 'tier-' + name.toLowerCase() + '.jpg'),
        Buffer.from(shot.split(',')[1], 'base64'));
      log('TIER', name, JSON.stringify(result.tierSweep[name]).slice(0, 700)); dump();
    }
    await ev(() => { window.BANNON_PERF.setTier(4); return 1; }, null, 60000);
    await sleep(4000);
  }

  await ctx.close(); await browser.close(); server.close(); log('DONE');
})().catch(e => { console.error('FATAL', e); process.exit(1); });
