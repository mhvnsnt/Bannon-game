// Bannon CORE FIX integrated proof (2026-12-17): walk steps -> LEO CROSS punch ->
// collar-and-elbow grapple lockup, real BANNON vs VIPER models, default 2K arena,
// HUD + move captions, smooth 30fps via BANNON_CAPTURE fixed-step offline capture
// (exactly 1/30 game-second per frame; disclosed on screen). Realtime FPS is
// measured separately after capture and reported in proof.json — SwiftShader
// render speed is not the game's phone/GPU speed.
//
// Staging (disclosed): after the real entrance/bell, fighters are placed apart,
// opponent root is pinned idle during walk/punch so the subject reads cleanly
// (reaction pose still plays), grapple phase is unpinned. HUD bars/names/timer
// are composited by the harness from live game state because canvas readback
// cannot include DOM; captions are harness labels, not game UI.
//
// Usage: node tools/harness/corefix_proof.cjs   Env: VIEW_W/VIEW_H/OUT_DIR
const http = require('http'), fs = require('fs'), path = require('path');
const { execFileSync } = require('child_process');
let chromium;
try { ({ chromium } = require(process.env.PLAYWRIGHT_CORE || 'playwright-core')); }
catch (_) { ({ chromium } = require(path.join(process.env.HOME, 'workspace/bannon/work/tools/node_modules/playwright-core'))); }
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
      '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required', '--js-flags=--max-old-space-size=384'] });
  const ctx = await browser.newContext({ viewport: { width: VW, height: VH }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  await page.addInitScript(() => { window.PERF_PREWARM = false; window.BANNON_PERF_TIER = 4;
    // Pin one 2K arena (disclosed): menu show-cycling rebuilds RAW->BUC->NWC
    // arenas and OOMs SwiftShader (measured x5 under lane contention).
    // NWC_2K = real 2K26 arena; phone LOD shell (what phones get, 5.2MB vs
    // 14MB raw) so the capture fits this GPU-less box's memory.
    window.ARENA_PRESET = 'NWC_2K';
    try { localStorage.setItem('bannon_ring_show', 'none');
          localStorage.setItem('bannon_arena_2k26_lod', process.env.ARENA_LOD || 'phone'); } catch (e) {}
    window.__raf = []; const m = n => { window.__raf.push(n); requestAnimationFrame(m); }; requestAnimationFrame(m); });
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
    window.MATCH_SETUP = { p1Name: 'BANNON', p2Name: 'VIPER', p1Control: 'YOU', p2Control: 'YOU' };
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
  const stage = () => ev(() => { window.__camShot = null;
    // Entrance-skip in capture leaves both fighters zone=FLOOR stacked at x~0
    // (measured); a FLOOR-zone wrapper snaps staged positions back. Put them
    // in the ring properly: zone/zoneY/root all consistent (disclosed staging).
    fighters.forEach((f, i) => { f.state = 'idle';
      f.zone = 'RING'; f.zoneY = 0; f._entering = false;
      f.ragdoll = false; f.grappling = false; f.grappleStage = 0;
      f.hp = i === 0 ? 10000 : 9000; f.facing = i === 0 ? 0 : Math.PI; f.dir = i === 0 ? 1 : -1;
      if (f.vel) { f.vel.x = 0; f.vel.z = 0; }
      // capture-paused entrance-skip stacks both at centre; place apart at the
      // same spots the realtime entrance leaves them (disclosed staging)
      f.x = i === 0 ? -1.5 : 1.26; f.z = 0;
      if (f.root) f.root.position.set(f.x, 0, f.z); });
    fighters[1].aiTimer = 9999; fighters[1].isPlayer = true; // hold opponent: AI never drives a player-flagged fighter (disclosed)
    if (fighters[2]) { fighters[2].x = 2.35; fighters[2].z = -2.35; // referee to his corner (disclosed)
      if (fighters[2].root) fighters[2].root.position.set(2.35, 0, -2.35); }
    return fighters.map(f => [f.x, f.z, f.zone]); }, null, 60000);
  log('STAGED0', JSON.stringify(await stage()));
  await ev(() => { window.__camShot = null;
    try { camPos.set(0, 3.3, 7.2); camLook.set(-0.3, 1.05, 0); } catch (e) {}
    return 1; }, null, 60000);
  for (let w = 0; w < 3; w++) log('WARMUP', w, JSON.stringify(await ev(() => window.BANNON_CAPTURE.step(1, 1 / 30), null, 300000)).slice(0, 200));
  log('STAGED', JSON.stringify(await stage()));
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
  await ev(() => window.BANNON_CAPTURE.step(20, 1 / 30, { render: false }), null, 180000);
  // entrance placement can keep resetting both to centre after the bell (measured);
  // drive sim until staged positions hold for 10 consecutive steps
  for (let si = 0; si < 40; si++) {
    await stage();
    const chk = await ev(() => { window.BANNON_CAPTURE.step(1, 1 / 60, { render: false });
      return fighters.slice(0, 2).map(f => [+f.x.toFixed(2), +f.z.toFixed(2), f.state, f.vel && [+f.vel.x.toFixed(2), +f.vel.z.toFixed(2)], f.grappling, f.grabTarget ? 1 : 0, f.zone]); }, null, 180000);
    log('SETTLE', si, JSON.stringify(chk));
    if (chk && Math.abs(chk[0][0] + 1.5) < 0.35 && Math.abs(chk[1][0] - 1.26) < 0.35) break;
  }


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
  const rows = []; let phase = 'idle', phaseFrame = 0, frame = 0, heldKey = null;
  const captions = { idle: 'IDLE — upright 2K26 idle', walkAway: 'WALK — distance-matched steps',
    walk: 'WALK — distance-matched steps', strafe: 'STRAFE — opponent-facing circle',
    strafeBack: 'STRAFE — opponent-facing circle', runAway: 'RUN — real run clip',
    run: 'RUN — real run clip', settle: 'PUNCH COMBO — jab, cross, jab',
    punch: 'PUNCH COMBO — jab, cross, jab', walk2: 'GRAPPLE — collar & elbow lockup',
    grapple: 'GRAPPLE — collar & elbow lockup', lift: 'GRAPPLE — lift', throw: 'THROW — grapple delivery' };
  const setKey = async k => { if (heldKey && heldKey !== k) { await page.keyboard.up(heldKey);
      await ev(key => window.dispatchEvent(new KeyboardEvent('keyup', { key })), heldKey, 30000); heldKey = null; }
    if (k && heldKey !== k) { await page.keyboard.down(k);
      await ev(key => window.dispatchEvent(new KeyboardEvent('keydown', { key })), k, 30000); heldKey = k; } };
  const wall = [];
  const press = async k => { await page.keyboard.press(k);
    await ev(key => window.dispatchEvent(new KeyboardEvent('keydown', { key })), k, 30000); };
  while (frame < 900) {
    const last = rows[rows.length - 1];
    const dist = last ? Math.hypot(last.f[0].x - last.f[1].x, last.f[0].z - last.f[1].z) : 2.3;
    const pf = frame - phaseFrame;
    const px = last ? last.f[0].x : 0, pz = last ? last.f[0].z : 0;
    const go = async (ph, key) => { phase = ph; phaseFrame = frame; await setKey(key); };
    if (phase === 'idle' && pf >= 45) await go('walkAway', 'a');
    else if (phase === 'walkAway' && (px <= -1.85 || pf >= 70)) await go('walk', 'd');
    else if (phase === 'walk' && (dist <= 1.9 || pf >= 80)) await go('strafe', 'w');
    else if (phase === 'strafe' && (pz <= -0.85 || pf >= 55)) await go('strafeBack', 's');
    else if (phase === 'strafeBack' && (pz >= -0.1 || pf >= 55)) { await go('runAway', 'a'); await press('r'); }
    else if (phase === 'runAway' && (px <= -2.2 || pf >= 70)) await go('run', 'd');
    else if (phase === 'run' && (dist <= 1.15 || pf >= 90)) { await go('settle', null);
      await ev(() => window.dispatchEvent(new KeyboardEvent('keyup', { key: 'r' })), null, 30000); }
    else if (phase === 'settle' && pf >= 8) { phase = 'punch'; phaseFrame = frame; }
    else if (phase === 'punch') {
      if (pf === 0) await press('j'); else if (pf === 22) await press('k'); else if (pf === 46) await press('j');
      else if (pf >= 78) await go('walk2', 'd');
    }
    else if (phase === 'walk2' && (dist <= 0.85 || pf >= 60)) { await go('grapple', null); await press('g'); }
    else if (phase === 'grapple') {
      if (pf > 0 && pf % 18 === 0 && last && !last.f[0].grappling) await press('g');
      if (pf >= 45 && last && last.f[0].grappling) { phase = 'lift'; phaseFrame = frame; await press('k'); }
      else if (pf >= 120) { phase = 'lift'; phaseFrame = frame; await press('k'); }
    }
    else if (phase === 'lift' && pf >= 40) { phase = 'throw'; phaseFrame = frame; await press('j'); }
    else if (phase === 'throw' && pf >= 75) break;
    const pin = !['grapple','lift','throw'].includes(phase);
    const fw0 = Date.now();
    const r = await ev(arg => {
      const [caption, pinOpp, held] = arg;
      if (held) window.dispatchEvent(new KeyboardEvent('keydown', { key: held }));
      if (caption.indexOf('IDLE') === 0) { fighters[0].x = -1.5; fighters[0].z = 0; fighters[1].x = 1.26; fighters[1].z = 0;
        fighters.forEach(f => { f.zone = 'RING'; f.zoneY = 0; if (f.root) f.root.position.set(f.x, 0, f.z); }); }
      if (pinOpp) { fighters[1].zone = 'RING'; fighters[1].zoneY = 0; fighters[1].aiTimer = 9999;
        if (fighters[1].state === 'walk' || fighters[1].state === 'attack') fighters[1].state = 'idle'; }
      const midX = (fighters[0].x + fighters[1].x) / 2;
      // directed close broadcast shot (game's own __camShot override)
      window.__camShot = { px: midX, py: 1.75, pz: 3.35, lx: midX, ly: 0.95, lz: 0, w: 1, speed: 60 }; window.__baseFov = 40;
      try { camPos.set(midX, 1.75, 3.35); camLook.set(midX, 0.95, 0); } catch (e) {}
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
      // small broadcast lower-third only (presentation standard: no centre text)
      g.font = `bold ${13 * s}px sans-serif`; g.textAlign = 'left';
      const tw = g.measureText(caption).width;
      g.fillStyle = 'rgba(0,0,0,0.62)'; g.fillRect(12 * s, H - 34 * s, tw + 18 * s, 22 * s);
      g.fillStyle = '#ffd75e'; g.fillText(caption, 21 * s, H - 19 * s);
      g.fillStyle = 'rgba(255,255,255,0.75)'; g.font = `${9 * s}px sans-serif`; g.textAlign = 'right';
      g.fillText('fixed-step offline capture 30fps — realtime FPS measured separately', W - 10 * s, H - 8 * s);
      return { loop, png: c.toDataURL('image/jpeg', 0.88),
        f: F.map(f => ({ name: f.opts && f.opts.name, state: f.state, x: +f.x.toFixed(3), z: +f.z.toFixed(3),
          hp: Math.round(f.hp), grappling: !!f.grappling, stage: f.grappleStage || 0 })) };
    }, [captions[phase], pin, heldKey], 240000);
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
  const mp4 = path.join(OUT, 'bannon-corefix-proof2.mp4');
  execFileSync('ffmpeg', ['-y', '-framerate', '30', '-i', path.join(framesDir, 'f%05d.jpg'),
    '-vf', 'scale=960:540:flags=lanczos', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '17',
    '-preset', 'medium', '-movflags', '+faststart', mp4], { stdio: 'pipe' });
  const probe = JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-count_frames',
    '-show_entries', 'stream=width,height,r_frame_rate,nb_read_frames,duration', '-of', 'json', mp4]).toString());
  result.capture = { frames: frame, fps: 30, gameSeconds: +(frame / 30).toFixed(2), mp4, probe,
    wallMsPerFrameAvg: Math.round(wall.reduce((a, b) => a + b, 0) / wall.length),
    phases: [...new Set(rows.map(r => r.phase))],
    hpStart: rows[0].f.map(f => f.hp), hpEnd: rows[rows.length - 1].f.map(f => f.hp) };
  log('CAPTURE DONE', JSON.stringify(result.capture)); dump();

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
  await ctx.close(); await browser.close(); server.close(); log('DONE');
})().catch(e => { console.error('FATAL', e); process.exit(1); });
