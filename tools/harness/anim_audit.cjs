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
const OUT = process.env.OUT_DIR || path.join(ROOT, 'anim-audit-out');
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
      '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required', '--js-flags=--max-old-space-size=' + (process.env.HEAP_MB || 384)] });
  const ctx = await browser.newContext({ viewport: { width: VW, height: VH }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  const LIGHT = !!process.env.LIGHT;
  await page.addInitScript(light => { window.PERF_PREWARM = false; window.BANNON_PERF_TIER = 4;
    Object.defineProperty(window, 'ARENA_PRESET', { configurable: true,
      get: () => light ? 'BUC' : 'NWC_2K', set: () => {} }); // pin: show rotation rebuilds arenas + OOMs capture (disclosed)
    if (light) window.BANNON_CROWD_2K_FORCE = false;
    try { localStorage.setItem('bannon_ring_show', 'none');
          localStorage.setItem('bannon_arena_2k26_lod', 'phone');
          if (light) localStorage.setItem('bannon_2k_arena', '0'); } catch (e) {}
    window.__raf = []; const m = n => { window.__raf.push(n); requestAnimationFrame(m); }; requestAnimationFrame(m); }, LIGHT);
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
    if (st && st.canFight && (LIGHT || /_2K$/.test(st.preset || ''))) { ready = true; result.arenaPresetBoot = st.preset; break; }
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
  for (let dl = Date.now() + 150000; Date.now() < dl;) {
    const st = await state();
    if (st && (LIGHT || st.arenaReady)) { result.arenaPresetMatch = st.preset; break; }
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
  // ---- SELF-AUDIT: sample every fixed sim step, no render cost ----
  const AUDIT = () => {
    const JOINTS = { hips: ['J_Hips', 'mixamorigHips', 'Hips'], head: ['J_Head', 'mixamorigHead', 'Head'],
      shL: ['J_Bicep_L', 'J_UpperArm_L', 'mixamorigLeftArm'], shR: ['J_Bicep_R', 'J_UpperArm_R', 'mixamorigRightArm'],
      elL: ['J_Elbow_L', 'mixamorigLeftForeArm'], elR: ['J_Elbow_R', 'mixamorigRightForeArm'],
      haL: ['J_Wrist_L', 'J_Hand_L', 'mixamorigLeftHand'], haR: ['J_Wrist_R', 'J_Hand_R', 'mixamorigRightHand'],
      knL: ['J_Knee_L', 'mixamorigLeftLeg'], knR: ['J_Knee_R', 'mixamorigRightLeg'],
      ftL: ['J_Foot_L', 'mixamorigLeftFoot'], ftR: ['J_Foot_R', 'mixamorigRightFoot'] };
    const boneMaps = fighters.slice(0, 2).map(f => { const byName = {};
      f.model.traverse(o => { if (o.isBone && o.name && !byName[o.name]) byName[o.name] = o; });
      const m = {}; for (const j in JOINTS) { for (const n of JOINTS[j]) if (byName[n]) { m[j] = byName[n]; break; } }
      return m; });
    const V = new THREE.Vector3();
    const sample = phase => ({ phase, f: fighters.slice(0, 2).map((f, i) => {
      f.model.updateMatrixWorld(true);
      const J = {}; for (const j in boneMaps[i]) { boneMaps[i][j].getWorldPosition(V);
        J[j] = [+V.x.toFixed(4), +V.y.toFixed(4), +V.z.toFixed(4)]; }
      const A = f._afx || {}, MX = f._mx || {};
      const clip = P => P ? { kind: P.kind || P.role || null, hash: P.hash, t: +P.t.toFixed(4),
        w: P.w != null ? +P.w.toFixed(3) : null, rate: P.rate != null ? +(+P.rate).toFixed(3) : null,
        out: !!P.out, dur: P.dur ? +P.dur.toFixed(3) : null,
        win: P.win ? [+P.win[0].toFixed(3), +P.win[1].toFixed(3)] : null } : null;
      return { name: f.opts && f.opts.name, state: f.state, x: +f.x.toFixed(4), z: +f.z.toFixed(4),
        facing: +(f.facing || 0).toFixed(4), atkPhase: f.attackPhase != null ? +(+f.attackPhase).toFixed(3) : null,
        hp: Math.round(f.hp), rig2k: !!(f.model.userData && f.model.userData.rig2k),
        model: [+f.model.position.x.toFixed(4), +f.model.position.y.toFixed(4), +f.model.position.z.toFixed(4),
          +f.model.rotation.y.toFixed(4)],
        cur: clip(A.cur), prev: clip(A.prev),
        mx: MX.P ? { kind: MX.P.kind || MX.P.role, hash: MX.P.hash, t: +MX.P.t.toFixed(4), w: +MX.w.toFixed(3) } : null,
        clipDriveAgeMs: f._clipDriveAt ? Math.round(performance.now() - f._clipDriveAt) : null,
        scT: f._scT != null ? +f._scT.toFixed(4) : null,
        ufm: (() => { const v = [f.__ufm || 0, f.__ufmClip || 0]; f.__ufm = 0; f.__ufmClip = 0; return v; })(),
        clipW: f.model.userData.clipW != null ? +f.model.userData.clipW.toFixed(3) : null,
        JshL: f.J && f.J.shL ? [+f.J.shL.pos.x.toFixed(3), +f.J.shL.pos.y.toFixed(3), +f.J.shL.pos.z.toFixed(3),
          +f.J.shL.tgt.x.toFixed(3), +f.J.shL.tgt.y.toFixed(3), +f.J.shL.tgt.z.toFixed(3)] : null,
        spd: A.spd != null ? +A.spd.toFixed(3) : (MX.spd != null ? +MX.spd.toFixed(3) : null), J };
    }) });
    const rows = [];
    if (!window.__ufmWrapped) { window.__ufmWrapped = true;
      const o = window.updateFighterModel;
      window.updateFighterModel = function(f) { if (f) { f.__ufm = (f.__ufm || 0) + 1;
        f.__ufmClip = (f.__ufmClip || 0) + ((f.model && f.model.userData.clipBones) ? 1 : 0); }
        return o.apply(this, arguments); }; }
    window.__trace = [];
    window.__CLIP_TRACE = (f, clip, phase, tt, w) => { let name = '?';
      try { for (const k in STUDIO.clips) if (STUDIO.clips[k] === clip) { name = k; break; } } catch (e) {}
      window.__trace.push({ step: rows.length, who: f.opts && f.opts.name, name,
        phase: +phase.toFixed(4), tt: +tt.toFixed(4), w: +w.toFixed(3), state: f.state }); };
    const key = (k, down) => window.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { key: k }));
    let held = null;
    const setKey = k => { if (held && held !== k) key(held, false); held = k; };
    const phases = [
      ['idle', 90, null], ['walkAway', 70, 'a'], ['walk', 90, 'd'], ['strafe', 60, 'w'],
      ['runAway', 70, 'a'], ['run', 100, 'd'], ['settle', 16, null], ['punch', 180, null]];
    if (window.__AUDIT_TOGGLES) {
      const segs = [['base', () => {}],
        ['no-sourceik', () => { window.SOURCE_IK = false; }],
        ['sourceik-back', () => { window.SOURCE_IK = true; }],
        ['no-depop', () => { window.ANIMFIX_DEPOP = false; }],
        ['depop-back', () => { window.ANIMFIX_DEPOP = true; }],
        ['no-antisink', () => { window.ANIMFIX_ANTISINK = false; }],
        ['no-stateclip', () => { window.STATE_CLIP = false; }]];
      for (const [name, apply] of segs) { apply();
        for (let s2 = 0; s2 < 40; s2++) {
          fighters[0].x = -1.5; fighters[0].z = 0; fighters[1].x = 1.26; fighters[1].z = 0;
          fighters[1].aiTimer = 9999;
          window.BANNON_CAPTURE.step(1, 1 / 60, { render: false });
          rows.push(sample(name)); } }
      return { rows, trace: window.__trace,
        stateclip: window.BANNON_STATECLIP ? window.BANNON_STATECLIP.stats() : null,
        animfix: window.BANNON_ANIMFIX ? window.BANNON_ANIMFIX.stats() : null,
        sourceIk: window.BANNON_SOURCE_IK ? window.BANNON_SOURCE_IK.stats() : null,
        boneJoints: boneMaps.map(m => Object.keys(m)) };
    }
    const only = window.__AUDIT_PHASES || null;
    for (const [phase, n, k] of phases) { if (only && only.indexOf(phase) < 0) continue;
      setKey(k);
      if (phase === 'runAway') key('r', true);
      if (phase === 'settle') key('r', false);
      for (let s = 0; s < n; s++) {
        if (held) key(held, true);
        if (phase === 'punch') { if (s === 0 || s === 88) key('j', true); if (s === 44) key('k', true); }
        if (phase === 'idle') { fighters[0].x = -1.5; fighters[0].z = 0; fighters[1].x = 1.26; fighters[1].z = 0; }
        fighters[1].zone = 'RING'; fighters[1].zoneY = 0; fighters[1].aiTimer = 9999;
        if (fighters[1].state === 'walk' || fighters[1].state === 'attack') fighters[1].state = 'idle';
        const midX = (fighters[0].x + fighters[1].x) / 2;
        window.__camShot = { px: midX, py: 1.75, pz: 3.6, lx: midX, ly: 0.95, lz: 0, w: 1, speed: 60 };
        window.__baseFov = 40;
        window.BANNON_CAPTURE.step(1, 1 / 60, { render: false });
        rows.push(sample(phase));
        const d = Math.hypot(fighters[0].x - fighters[1].x, fighters[0].z - fighters[1].z);
        if (phase === 'walk' && d <= 1.9) break;
        if (phase === 'run' && d <= 1.15) break;
        if (phase === 'walkAway' && fighters[0].x <= -1.9) break;
        if (phase === 'runAway' && fighters[0].x <= -2.1) break;
      }
    }
    setKey(null);
    return { rows, trace: window.__trace,
      stateclip: window.BANNON_STATECLIP ? window.BANNON_STATECLIP.stats() : null, animfix: window.BANNON_ANIMFIX ? window.BANNON_ANIMFIX.stats() : null,
      sourceIk: window.BANNON_SOURCE_IK ? window.BANNON_SOURCE_IK.stats() : null,
      boneJoints: boneMaps.map(m => Object.keys(m)) };
  };
  if (process.env.PHASES) await ev(p => { window.__AUDIT_PHASES = p.split(','); return 1; }, process.env.PHASES, 30000);
  if (process.env.TOGGLES) await ev(() => { window.__AUDIT_TOGGLES = true; return 1; }, null, 30000);
  const audit = await ev(AUDIT, null, 600000);
  if (!audit || !audit.rows) { log('AUDIT FAILED', JSON.stringify(audit).slice(0, 300)); dump(); process.exit(3); }
  fs.writeFileSync(path.join(OUT, 'audit-rows.json'), JSON.stringify(audit.rows));
  result.trace = audit.trace; result.stateclip = audit.stateclip;
  result.boneJoints = audit.boneJoints; result.animfix = audit.animfix; result.sourceIk = audit.sourceIk;

  // ---- gate analysis (node side) ----
  const wrapA = a => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  function analyse(rows) {
    const per = [0, 1].map(fi => {
      const g = { fighter: rows[0].f[fi].name, rig2k: rows[0].f[fi].rig2k, steps: rows.length,
        maxJointStep: {}, jointPops: [], reversals: 0, reversalWorst: [],
        clipSwitches: 0, switchLog: [], phaseRestarts: [], blendDrops: [],
        rootJumps: [], facingSnaps: [], footSlide: { plantedSteps: 0, slideSteps: 0, maxSlideM: 0 },
        states: {}, kinds: {} };
      let prev = null, prevVel = {};
      rows.forEach((row, si) => {
        const f = row.f[fi];
        g.states[f.state] = (g.states[f.state] || 0) + 1;
        const kind = (f.cur && f.cur.kind) || (f.mx && f.mx.kind) || 'none';
        g.kinds[kind] = (g.kinds[kind] || 0) + 1;
        if (prev) {
          const pf = prev.f[fi];
          for (const j in f.J) {
            if (!pf.J[j]) continue;
            // joint motion relative to the model root: a reset shows here even
            // when the fighter root itself moves smoothly
            const rel = [f.J[j][0] - f.model[0], f.J[j][1] - f.model[1], f.J[j][2] - f.model[2]];
            const prel = [pf.J[j][0] - pf.model[0], pf.J[j][1] - pf.model[1], pf.J[j][2] - pf.model[2]];
            const d = dist(rel, prel);
            if (!g.maxJointStep[j] || d > g.maxJointStep[j].m)
              g.maxJointStep[j] = { m: +d.toFixed(4), step: si, phase: row.phase, state: f.state };
            if (d > 0.10) g.jointPops.push({ step: si, phase: row.phase, joint: j, m: +d.toFixed(3), state: f.state });
            const vel = [rel[0] - prel[0], rel[1] - prel[1], rel[2] - prel[2]];
            const pv = prevVel[j];
            if (pv) { const sp = Math.hypot(...vel), psp = Math.hypot(...pv);
              const dot = vel[0] * pv[0] + vel[1] * pv[1] + vel[2] * pv[2];
              if (sp > 0.03 && psp > 0.03 && dot < -0.5 * sp * psp) { g.reversals++;
                if (g.reversalWorst.length < 12) g.reversalWorst.push({ step: si, phase: row.phase, joint: j,
                  sp: +sp.toFixed(3), psp: +psp.toFixed(3), state: f.state }); } }
            prevVel[j] = vel;
          }
          const pc = pf.cur || pf.mx, cc = f.cur || f.mx;
          if (pc && cc && (pc.hash !== cc.hash || pc.kind !== cc.kind)) { g.clipSwitches++;
            if (g.switchLog.length < 40) g.switchLog.push({ step: si, phase: row.phase,
              from: pc.kind + ':' + String(pc.hash).slice(0, 6) + '@' + pc.t, to: cc.kind + ':' + String(cc.hash).slice(0, 6) + '@' + cc.t }); }
          if (pc && cc && pc.hash === cc.hash && pc.kind === cc.kind) {
            const span = cc.win ? cc.win[1] - cc.win[0] : cc.dur;
            const dtc = cc.t - pc.t;
            // a loop wrap drops by ~span; anything else backwards = restart
            if (dtc < -0.02 && !(span && dtc < -span * 0.5))
              g.phaseRestarts.push({ step: si, phase: row.phase, kind: cc.kind, from: pc.t, to: cc.t });
            if (pc.w != null && cc.w != null && cc.w < pc.w - 0.1)
              g.blendDrops.push({ step: si, phase: row.phase, kind: cc.kind, from: pc.w, to: cc.w });
          }
          const rootD = Math.hypot(f.model[0] - pf.model[0], f.model[2] - pf.model[2]);
          const fightD = Math.hypot(f.x - pf.x, f.z - pf.z);
          if (Math.abs(rootD - fightD) > 0.08)
            g.rootJumps.push({ step: si, phase: row.phase, rootM: +rootD.toFixed(3), fighterM: +fightD.toFixed(3) });
          const fd = Math.abs(wrapA(f.model[3] - pf.model[3])) * 180 / Math.PI;
          if (fd > 12) g.facingSnaps.push({ step: si, phase: row.phase, deg: +fd.toFixed(1), state: f.state });
          for (const ft of ['ftL', 'ftR']) {
            if (!f.J[ft] || !pf.J[ft]) continue;
            if (f.J[ft][1] < 0.16 && pf.J[ft][1] < 0.16) { g.footSlide.plantedSteps++;
              const sl = Math.hypot(f.J[ft][0] - pf.J[ft][0], f.J[ft][2] - pf.J[ft][2]);
              if (sl > g.footSlide.maxSlideM) g.footSlide.maxSlideM = +sl.toFixed(4);
              if (sl > 0.02) g.footSlide.slideSteps++; }
          }
        }
        prev = row;
      });
      g.jointPops = g.jointPops.slice(0, 40);
      return g;
    });
    const fail = per.some(g => g.jointPops.length > 0 || g.phaseRestarts.length > 0 ||
      g.blendDrops.length > 0 || g.rootJumps.length > 0 || g.facingSnaps.length > 0 ||
      g.reversals > 25);
    return { verdict: fail ? 'FAIL' : 'PASS', per };
  }
  result.gate = analyse(audit.rows);
  result.phases = [...new Set(audit.rows.map(r => r.phase))];
  result.hp = [audit.rows[0].f.map(f => f.hp), audit.rows[audit.rows.length - 1].f.map(f => f.hp)];
  log('GATE', result.gate.verdict, JSON.stringify(result.gate.per.map(g => ({
    fighter: g.fighter, rig2k: g.rig2k, pops: g.jointPops.length, reversals: g.reversals,
    switches: g.clipSwitches, restarts: g.phaseRestarts.length, blendDrops: g.blendDrops.length,
    rootJumps: g.rootJumps.length, facingSnaps: g.facingSnaps.length,
    footSlide: g.footSlide, states: g.states, kinds: g.kinds }))));
  fs.writeFileSync(path.join(OUT, 'audit.json'),
    JSON.stringify({ ...result, pageErrs: [...new Set(pageErrs)].slice(0, 20) }, null, 1));
  dump();

  // ---- proof video (only when VIDEO=1; gate must PASS first in caller) ----
  if (process.env.VIDEO) {
    await ev(() => { window.BANNON_CAPTURE.enable(true); return 1; }, null, 60000);
    await stage();
    const framesDir = path.join(OUT, 'frames');
    for (const fn of fs.readdirSync(framesDir)) fs.unlinkSync(path.join(framesDir, fn));
    const captions = { idle: 'IDLE — upright 2K26 idle', walkAway: 'WALK — distance-matched steps',
      walk: 'WALK — distance-matched steps', strafe: 'STRAFE — opponent-facing circle',
      runAway: 'RUN — real run clip', run: 'RUN — real run clip',
      settle: 'PUNCH COMBO — jab, cross, jab', punch: 'PUNCH COMBO — jab, cross, jab' };
    const rows = [];
    if (!window.__ufmWrapped) { window.__ufmWrapped = true;
      const o = window.updateFighterModel;
      window.updateFighterModel = function(f) { if (f) { f.__ufm = (f.__ufm || 0) + 1;
        f.__ufmClip = (f.__ufmClip || 0) + ((f.model && f.model.userData.clipBones) ? 1 : 0); }
        return o.apply(this, arguments); }; }
    window.__trace = [];
    window.__CLIP_TRACE = (f, clip, phase, tt, w) => { let name = '?';
      try { for (const k in STUDIO.clips) if (STUDIO.clips[k] === clip) { name = k; break; } } catch (e) {}
      window.__trace.push({ step: rows.length, who: f.opts && f.opts.name, name,
        phase: +phase.toFixed(4), tt: +tt.toFixed(4), w: +w.toFixed(3), state: f.state }); }; let phase = 'idle', phaseFrame = 0, frame = 0, heldKey = null;
    const setKey = async k => { if (heldKey && heldKey !== k) {
        await ev(key => window.dispatchEvent(new KeyboardEvent('keyup', { key })), heldKey, 30000); heldKey = null; }
      if (k && heldKey !== k) { await page.keyboard.down(k).catch(() => {});
        await ev(key => window.dispatchEvent(new KeyboardEvent('keydown', { key })), k, 30000); heldKey = k; } };
    const press = async k => { await page.keyboard.press(k).catch(() => {});
      await ev(key => window.dispatchEvent(new KeyboardEvent('keydown', { key })), k, 30000); };
    const FRAMES = +(process.env.CAPTURE_FRAMES || 270);
    while (frame < FRAMES) {
      const last = rows[rows.length - 1];
      const dist = last ? Math.hypot(last.f[0].x - last.f[1].x, last.f[0].z - last.f[1].z) : 2.76;
      const pf = frame - phaseFrame, px = last ? last.f[0].x : -1.5;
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
        g.fillText('fixed-step capture 30fps — self-audit gate ' + (window.__gateVerdict || ''), W - 10 * s, H - 8 * s);
        return { loop, png: c.toDataURL('image/jpeg', 0.88),
          f: F.map(f => ({ name: f.opts && f.opts.name, state: f.state, x: +f.x.toFixed(3), z: +f.z.toFixed(3),
            hp: Math.round(f.hp), grappling: !!f.grappling })) };
      }, [captions[phase], heldKey], 240000);
      if (!r || !r.png) throw new Error('frame ' + frame + ' failed: ' + JSON.stringify(r).slice(0, 200));
      fs.writeFileSync(path.join(framesDir, 'f' + String(frame).padStart(5, '0') + '.jpg'),
        Buffer.from(r.png.split(',')[1], 'base64'));
      rows.push({ frame, phase, f: r.f });
      if (frame % 15 === 0) log('CAP', frame, phase, JSON.stringify(r.f));
      frame++;
    }
    await setKey(null);
    const mp4 = path.join(OUT, 'bannon-anim-gate-proof.mp4');
    execFileSync('ffmpeg', ['-y', '-framerate', '30', '-i', path.join(framesDir, 'f%05d.jpg'),
      '-vf', 'scale=960:540:flags=lanczos', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '17',
      '-preset', 'medium', '-movflags', '+faststart', mp4], { stdio: 'pipe' });
    const probe = JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-count_frames',
      '-show_entries', 'stream=width,height,r_frame_rate,nb_read_frames,duration', '-of', 'json', mp4]).toString());
    result.capture = { frames: frame, fps: 30, mp4, probe,
      hpStart: rows[0].f.map(f => f.hp), hpEnd: rows[rows.length - 1].f.map(f => f.hp) };
    log('CAPTURE DONE', JSON.stringify(result.capture));
    fs.writeFileSync(path.join(OUT, 'audit.json'),
      JSON.stringify({ ...result, pageErrs: [...new Set(pageErrs)].slice(0, 20) }, null, 1));
  }

  await ctx.close(); await browser.close(); server.close(); log('DONE');
  process.exit(result.gate.verdict === 'PASS' ? 0 : 5);
})().catch(e => { console.error('FATAL', e); process.exit(1); });
