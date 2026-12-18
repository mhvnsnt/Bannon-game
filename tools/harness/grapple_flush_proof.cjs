// Bannon grapple depth proof (2026-12-17): VIPER upright, depth-offset entry ->
// collar-and-elbow lockup -> chokeslam lift -> throw, continuous, state-proven captions.
// Prior proof2 grapple never engaged (VIPER down, dz=0.85) yet captions claimed lockup/lift/throw.
// This harness derives every caption from live fighter state after the step, and fails
// if lockup/lift/throw states never occur. Bodies large: close broadcast __camShot.
// (Boot/staging machinery reused from corefix_proof2.cjs, disclosed there.)
//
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
      f.x = i === 0 ? -0.55 : 0.55; f.z = i === 0 ? -0.45 : 0.35; f.invuln = 0; f.grabbedBy = null; f._lockY = null;
      if (f.root) f.root.position.set(f.x, 0, f.z); });
    fighters[1].aiTimer = 9999; fighters[1].isPlayer = true; // hold opponent: AI never drives a player-flagged fighter (disclosed)
    if (fighters[2]) { fighters[2].x = 2.35; fighters[2].z = -2.35; // referee to his corner (disclosed)
      if (fighters[2].root) fighters[2].root.position.set(2.35, 0, -2.35); }
    return fighters.map(f => [f.x, f.z, f.zone]); }, null, 60000);
  log('STAGED0', JSON.stringify(await stage()));
  await ev(() => { window.__camShot = null;
    try { camPos.set(0, 3.3, 7.2); camLook.set(-0.3, 1.05, 0); } catch (e) {}
    return 1; }, null, 60000);
  for (let w = 0; w < 1; w++) log('WARMUP', w, JSON.stringify(await ev(() => window.BANNON_CAPTURE.step(1, 1 / 30), null, 300000)).slice(0, 200));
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
    if (chk && Math.abs(chk[0][0] + 0.55) < 0.35 && Math.abs(chk[1][0] - 0.55) < 0.35) break;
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

  // DIAGNOSTIC TRAPS (harness-only, disclosed): who downs the attacker, and
  // how many idle pose writers stamp per frame. Read-only counters + stack
  // capture on seedRagdoll/triggerKnockdown for fighter 0.
  await ev(() => { window.__diag = { downStack: [], guardCalls: 0 };
    const F0 = fighters[0];
    ['seedRagdoll','triggerKnockdown','crumpleToRagdoll'].forEach(m => {
      const o = F0[m] && F0[m].bind(F0); if (!o) return;
      F0[m] = function(...a){ window.__diag.downStack.push({ m, state: F0.state, grapplePos: F0.grapplePos,
        deliverType: F0.deliverType, craneLift: F0.craneLift, steer: F0._steer, stack: String(new Error().stack||'').split('\n').slice(1,7).join(' | ') });
        return o(...a); }; });
    fighters.slice(0,2).forEach((F,fi)=>{ let _st = F.state;
      Object.defineProperty(F, 'state', { configurable:true, enumerable:true,
        get(){ return _st; },
        set(v){ if ((_st==='grab'||_st==='grabbed') && v==='idle')
            window.__diag.downStack.push({ m:'stateBreak'+fi, from:_st, grappleStage:F.grappleStage,
              grappling:F.grappling, strain:F._gripStrain, gwT:F._gwT, stateTime:F.stateTime,
              stack:String(new Error().stack||'').split('\n').slice(1,8).join(' | ') });
          _st = v; } }); });
    return 1; }, null, 60000);
  const rows = []; let phase = 'upright', phaseFrame = 0, frame = 0, heldKey = null;
  const setKey = async k => { if (heldKey && heldKey !== k) { await page.keyboard.up(heldKey);
      await ev(key => window.dispatchEvent(new KeyboardEvent('keyup', { key })), heldKey, 30000); heldKey = null; }
    if (k && heldKey !== k) { await page.keyboard.down(k);
      await ev(key => window.dispatchEvent(new KeyboardEvent('keydown', { key })), k, 30000); heldKey = k; } };
  const wall = [];
  // ONE keydown per press: keyboard.press + a dispatched keydown delivered
  // 'g' twice, and the second g in a lockup toggles go-behind (rear mode) —
  // measured: cross selection came out REVERSE_DDT instead of CHOKESLAM.
  const press = async k => { await ev(key => window.dispatchEvent(new KeyboardEvent('keydown', { key })), k, 30000); };
  // State-driven timeline: a phase advances only when live fighter state proves it.
  // No timeout ever relabels a phase (that is how proof2 captioned a downed VIPER as a lockup).
  while (frame < 600) {
    const last = rows[rows.length - 1];
    const pf = frame - phaseFrame;
    if (phase === 'upright' && pf >= 24) { phase = 'lockupWait'; phaseFrame = frame; await press('g'); }
    else if (phase === 'lockupWait') {
      if (last && last.f[0].grappling && last.f[0].stage === 1 && last.f[1].state === 'grabbed') { phase = 'lockup'; phaseFrame = frame; }
      else if (pf > 0 && pf % 20 === 0) await press('g');
      else if (pf >= 90) throw new Error('LOCKUP NEVER ENGAGED: ' + JSON.stringify(last && last.f));
    }
    else if (phase === 'lockup' && pf >= 30) { phase = 'liftWait'; phaseFrame = frame; await press('j'); }
    else if (phase === 'liftWait') {
      if (last && last.f[0].grappling && last.f[0].stage === 2) { phase = 'lift'; phaseFrame = frame; }
      else if (pf >= 60) throw new Error('LIFT NEVER ENGAGED: ' + JSON.stringify(last && last.f));
    }
    else if (phase === 'lift' && pf >= 24) { phase = 'throwWait'; phaseFrame = frame; await press('k'); }
    else if (phase === 'throwWait') {
      if (last && (last.f[0].state === 'deliver' || last.f[0].stage === 4)) { phase = 'throw'; phaseFrame = frame; }
      else if (pf > 0 && pf % 15 === 0) await press('k');
      else if (pf >= 90) throw new Error('THROW NEVER ENGAGED: ' + JSON.stringify(last && last.f));
    }
    else if (phase === 'throw' && pf >= 60) break;
    const pin = (phase === 'upright');
    const fw0 = Date.now();
    const r = await ev(arg => {
      const [pinOpp, held, noRender] = arg;
      if (held) window.dispatchEvent(new KeyboardEvent('keydown', { key: held }));
      if (pinOpp) { fighters[1].zone = 'RING'; fighters[1].zoneY = 0; fighters[1].aiTimer = 9999;
        if (fighters[1].state === 'walk' || fighters[1].state === 'attack') fighters[1].state = 'idle'; }
      fighters[1].isPlayer = true; fighters[1].aiTimer = 9999; fighters[0].stamina = 100; fighters[1].stamina = 100; fighters[0]._gripStrain = 0; // held opponent all phases (disclosed): AI reversal broke lockup ~frame 34 measured
      if (fighters[2]) { fighters[2].x = 2.45; fighters[2].z = -2.45; if (fighters[2].root) fighters[2].root.position.set(2.45, 0, -2.45); }
      const midX = (fighters[0].x + fighters[1].x) / 2, midZ = (fighters[0].z + fighters[1].z) / 2;
      // directed close broadcast shot (game's own __camShot override): bodies large in frame
      window.__camShot = { px: midX, py: 1.78, pz: midZ + 3.55, lx: midX, ly: 0.98, lz: midZ, w: 1, speed: 60 }; window.__baseFov = 37;
      try { camPos.set(midX, 1.78, midZ + 3.55); camLook.set(midX, 0.98, midZ); } catch (e) {}
      const loop = window.BANNON_CAPTURE.step(1, 1 / 30, noRender ? { render: false } : undefined);
      // Caption from LIVE state only — never from the harness phase label.
      const _A = fighters[0], _V = fighters[1];
      let caption;
      if (_A.grappling && _A.grappleStage === 1 && _V.state === 'grabbed') caption = 'LOCKUP — collar & elbow, depth-aligned';
      else if (_A.grappling && _A.grappleStage === 2) caption = 'LIFT — ' + ((_A.grapplePos || 'grapple') + '').toLowerCase() + ' hoist, VIPER off the mat';
      else if (_A.grappling && _A.grappleStage === 3) caption = 'LIFT — carry';
      else if (_A.state === 'deliver') caption = 'THROW — ' + ((_A.grapplePos || 'grapple') + '').toLowerCase() + ' delivery';
      else if (_V.state === 'down' || _V.state === 'getup' || _V.ragdoll) caption = 'THROW — VIPER down';
      else if (_V.state === 'down' || _V.state === 'pinnedDown' || _V.state === 'getup') caption = 'AFTER SLAM — VIPER down, BANNON ' + ((_A.state==='down'||_A.state==='falling'||_A.ragdoll) ? 'DOWN (wrong)' : 'UP');
      else caption = 'IDLE — BANNON / VIPER upright';
      const src = renderer.domElement, W = src.width, H = src.height;
      const F = fighters.slice(0, 2); let c = null;
      if (noRender) { /* telemetry-only: skip canvas composite + jpeg */ } else {
      if (!window.__proofCanvas) window.__proofCanvas = document.createElement('canvas');
      c = window.__proofCanvas; c.width = W; c.height = H;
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
      g.fillStyle = 'rgba(255,255,255,0.75)'; g.font = `${9 * s}px sans-serif`; g.textAlign = 'right';
      g.fillText('fixed-step offline capture 30fps — realtime FPS measured separately', W - 10 * s, H - 8 * s);
      }
      const _wj = (f, j) => { try { const v = f.worldJoint(j); return v ? [v.x, v.y, v.z] : null; } catch (e) { return null; } };
      const _d3 = (a, b) => (a && b) ? +Math.hypot(a[0]-b[0], a[1]-b[1], a[2]-b[2]).toFixed(3) : null;
      return { loop, png: noRender ? 'telemetry' : c.toDataURL('image/jpeg', 0.88), caption,
        arenaPreset: window.ARENA_PRESET || null,
        arenaReady: !!(window.BANNON_ARENA_2K && window.BANNON_ARENA_2K.status().ready),
        dist: +Math.hypot(_A.x-_V.x, _A.z-_V.z).toFixed(3), dz: +Math.abs(_A.z-_V.z).toFixed(3),
        grapplePos: _A.grapplePos || null, entry: _A._grappleEntry || null,
        handToChest: _d3(_wj(_A,'haL'), _wj(_V,'chest')), handToElbow: _d3(_wj(_A,'haR'), _wj(_V,'elL')),
        handToHead: _d3(_wj(_A,'haL'), _wj(_V,'head')),
        hands: { A_haL_Vchest: _d3(_wj(_A,'haL'), _wj(_V,'chest')), A_haR_Vchest: _d3(_wj(_A,'haR'), _wj(_V,'chest')),
                 V_haL_Achest: _d3(_wj(_V,'haL'), _wj(_A,'chest')), V_haR_Achest: _d3(_wj(_V,'haR'), _wj(_A,'chest')),
                 A_haR_VelL: _d3(_wj(_A,'haR'), _wj(_V,'elL')), V_haL_AshL: _d3(_wj(_V,'haL'), _wj(_A,'shL')) },
        writers: F.map(f => ({ scT: f._scT != null ? +(+f._scT).toFixed(4) : null, scKey: f._scKey || null,
          scBlendT: f._scBlendT != null ? +(+f._scBlendT).toFixed(3) : null,
          clipDriveAgeMs: f._clipDriveAt ? Math.round(performance.now() - f._clipDriveAt) : null,
          rig2k: !!(f.model && f.model.userData && f.model.userData.rig2k),
          ragdoll: !!f.ragdoll, crumple: +(f.crumple||0).toFixed(3) })),
        diag: (window.__diag && window.__diag.downStack.length) ? window.__diag.downStack.splice(0) : null,
        gripik: window.BANNON_GRIPIK ? (()=>{ const g = window.BANNON_GRIPIK.stats(); return { solved:g.solved, frames:g.frames, reach:g.reach, lastGap:g.lastGap, skipped:g.skipped }; })() : null,
        stateclip: window.BANNON_STATECLIP ? (()=>{ const st = window.BANNON_STATECLIP.stats();
          return { applied: st.applied, everyFrame: st.everyFrame, skippedHigher: st.skippedHigher, byClip: st.byClip }; })() : null,
        pelvisY: F.map(f => { const v = _wj(f,'pelvis'); return v ? +v[1].toFixed(3) : null; }),
        audit: F.map(f => ({ state: f.state, scT: f._scT != null ? +(+f._scT).toFixed(4) : null,
          clipW: f.model && f.model.userData ? (f.model.userData.clipW != null ? +(+f.model.userData.clipW).toFixed(3) : null) : null,
          afx: f._afx && f._afx.cur ? { kind: f._afx.cur.kind, hash: f._afx.cur.hash, t: +(+f._afx.cur.t).toFixed(4), w: +(+f._afx.cur.w).toFixed(3), out: !!f._afx.cur.out } : null,
          model: f.model ? [+f.model.position.x.toFixed(3), +f.model.position.y.toFixed(3), +f.model.position.z.toFixed(3), +(+f.model.rotation.y).toFixed(3)] : null,
          joints: Object.fromEntries(['pelvis','chest','head','haL','haR','ftL','ftR'].map(j => { const v = _wj(f, j); return [j, v ? v.map(x => +x.toFixed(3)) : null]; })),
          // Visible GLB bones: what the owner actually sees resetting.
          bones: (() => { const out = {}; try { const bn = f.model.userData.boneByName || {};
            const pick = pats => { for (const k in bn) if (pats.some(p => k.indexOf(p) >= 0)) return bn[k]; return null; };
            const map = { pelvis:['hips','pelvis'], chest:['spine2','chest','spine1'], head:['head'],
              haL:['lefthand'], haR:['righthand'], ftL:['leftfoot'], ftR:['rightfoot'] };
            f.model.updateMatrixWorld(true);
            for (const j in map) { const b = pick(map[j]); if (b) { const v = new THREE.Vector3();
              b.getWorldPosition(v); out[j] = [+v.x.toFixed(3), +v.y.toFixed(3), +v.z.toFixed(3)]; } }
          } catch (e) {} return out; })() })),
        facing: F.map(f => +(+f.facing).toFixed(3)),
        f: F.map(f => ({ name: f.opts && f.opts.name, state: f.state, x: +f.x.toFixed(3), z: +f.z.toFixed(3),
          hp: Math.round(f.hp), grappling: !!f.grappling, stage: f.grappleStage || 0, down: !!(f.isDown && f.isDown()) })) };
    }, [pin, heldKey, !!process.env.NO_RENDER], 240000);
    if (!r || !r.png) throw new Error('frame ' + frame + ' failed: ' + JSON.stringify(r).slice(0, 200));
    if (!process.env.NO_RENDER) fs.writeFileSync(path.join(framesDir, 'f' + String(frame).padStart(5, '0') + '.jpg'),
      Buffer.from(r.png.split(',')[1], 'base64'));
    rows.push({ frame, phase, caption: r.caption, dist: r.dist, dz: r.dz, grapplePos: r.grapplePos, entry: r.entry, handToChest: r.handToChest, handToElbow: r.handToElbow, handToHead: r.handToHead, hands: r.hands, writers: r.writers, diag: r.diag, gripik: r.gripik, stateclip: r.stateclip, pelvisY: r.pelvisY, facing: r.facing, arenaPreset: r.arenaPreset, arenaReady: r.arenaReady, audit: r.audit, f: r.f, gameTimeS: r.loop && r.loop.gameTimeS });
    wall.push(Date.now() - fw0);
    if (frame % 15 === 0) { fs.writeFileSync(path.join(OUT, 'frames.json'), JSON.stringify(rows, null, 1)); log('CAP', frame, phase, r.caption, 'dist', r.dist, 'dz', r.dz, JSON.stringify(r.f), 'wallMs', wall[wall.length - 1]); }
    frame++;
  }
  await setKey(null);
  fs.writeFileSync(path.join(OUT, 'frames.json'), JSON.stringify(rows, null, 1));

  // ---- SELF-AUDIT GATE (owner 2026-12-17: no video with resetting) ----
  // Frame-to-frame joint discontinuity / A-B-A reset oscillation, clip phase
  // restart, blend-weight jumps, root/model jumps, planted-foot slide, facing
  // snap. Computed from live state recorded every capture frame; the video is
  // NOT encoded if the gate fails (AUDIT_ONLY=1 writes frames+audit, no mp4).
  const audit = (() => {
    const J = ['pelvis','chest','head','haL','haR','ftL','ftR'];
    const d3 = (a,b) => (a&&b) ? Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]) : 0;
    const per = [0,1].map(fi => ({ name: rows[0].f[fi].name, jointJumpMax: 0, jointJumpFrames: 0,
      resetFrames: 0, boneJumpMax: 0, boneJumpFrames: 0, boneResetFrames: 0, phaseRestarts: 0, blendJumps: 0, rootJumpMax: 0, modelJumpMax: 0,
      footSlideMax: 0, footSlideFrames: 0, facingSnapMax: 0, stateChanges: [] }));
    for (let i = 1; i < rows.length; i++) for (let fi = 0; fi < 2; fi++) {
      const a = rows[i-1], b = rows[i], A = a.audit[fi], B = b.audit[fi], P = per[fi];
      if (A.state !== B.state) P.stateChanges.push({ frame: i, from: A.state, to: B.state });
      let jump = 0, reset = false;
      for (const j of J) { const d = d3(A.joints[j], B.joints[j]); jump = Math.max(jump, d);
        if (i >= 2 && d > 0.12 && d3(rows[i-2].audit[fi].joints[j], B.joints[j]) < 0.03) reset = true; }
      P.jointJumpMax = Math.max(P.jointJumpMax, jump);
      const throwish = ['deliver','falling','down','getup'].includes(B.state) || b.caption.indexOf('THROW') === 0;
      if (jump > (throwish ? 0.60 : 0.35)) P.jointJumpFrames++;
      if (reset) P.resetFrames++;
      let bjump = 0, breset = false;
      for (const j of J) { if (!A.bones || !B.bones) break; const d = d3(A.bones[j], B.bones[j]); bjump = Math.max(bjump, d);
        if (i >= 2 && rows[i-2].audit[fi].bones && d > 0.12 && d3(rows[i-2].audit[fi].bones[j], B.bones[j]) < 0.03) breset = true; }
      P.boneJumpMax = Math.max(P.boneJumpMax, bjump);
      if (bjump > (throwish ? 0.60 : 0.35)) P.boneJumpFrames++;
      if (breset) P.boneResetFrames++;
      if (A.scT != null && B.scT != null && A.state === B.state && (B.scT - A.scT < -0.001 || B.scT - A.scT > 0.12)) P.phaseRestarts++;
      if (A.afx && B.afx && A.afx.hash === B.afx.hash && B.afx.t - A.afx.t < -0.001) P.phaseRestarts++;
      if (A.clipW != null && B.clipW != null && Math.abs(B.clipW - A.clipW) > 0.5 && A.state === B.state) P.blendJumps++;
      if (A.afx && B.afx && Math.abs(B.afx.w - A.afx.w) > 0.5) P.blendJumps++;
      const rd = Math.hypot(b.f[fi].x-a.f[fi].x, b.f[fi].z-a.f[fi].z);
      P.rootJumpMax = Math.max(P.rootJumpMax, rd);
      if (A.model && B.model) P.modelJumpMax = Math.max(P.modelJumpMax, d3(A.model, B.model));
      for (const j of ['ftL','ftR']) { const fa = A.joints[j], fb = B.joints[j];
        if (fa && fb && fb[1] < 0.18 && ['idle','grab','grabbed'].includes(B.state)) {
          const slide = Math.hypot(fb[0]-fa[0], fb[2]-fa[2]) * 30; // m/s at 30fps capture
          P.footSlideMax = Math.max(P.footSlideMax, slide); if (slide > 1.2) P.footSlideFrames++; } }
      let df = Math.abs(b.facing[fi] - a.facing[fi]); df = Math.min(df, Math.PI*2 - df);
      P.facingSnapMax = Math.max(P.facingSnapMax, df);
    }
    for (const P of per) for (const k of ['jointJumpMax','boneJumpMax','rootJumpMax','modelJumpMax','footSlideMax','facingSnapMax']) P[k] = +P[k].toFixed(3);
    const fails = [];
    for (const P of per) {
      if (P.boneResetFrames > Math.max(2, rows.length * 0.02)) fails.push(P.name + ' boneResetFrames=' + P.boneResetFrames);
      if (P.boneJumpFrames > 8 || P.boneJumpMax > 1.2) fails.push(P.name + ' boneJumpFrames=' + P.boneJumpFrames + ' max=' + P.boneJumpMax + ' (procedural jointJumpFrames=' + P.jointJumpFrames + ' max=' + P.jointJumpMax + ')');
      if (P.phaseRestarts > 2) fails.push(P.name + ' phaseRestarts=' + P.phaseRestarts);
      if (P.blendJumps > 4) fails.push(P.name + ' blendJumps=' + P.blendJumps);
      if (P.rootJumpMax > 0.40) fails.push(P.name + ' rootJumpMax=' + P.rootJumpMax);
      if (P.facingSnapMax > 0.60) fails.push(P.name + ' facingSnapMax=' + P.facingSnapMax);
    }
    // FLUSH / ATTACKER-UP / IDLE-ISOLATION gate (2026-12-18 lane): the video
    // does not encode unless contact is flush, the attacker stays up after a
    // standard slam, and idle has exactly one writer advancing at sim rate.
    const L = rows.filter(r => r.caption.indexOf('LOCKUP') === 0 && r.hands);
    const S = L.slice(Math.floor(L.length / 2));
    const med = a => { a = a.filter(v => v != null).sort((x, y) => x - y); return a.length ? a[a.length >> 1] : null; };
    const boneD = (r, fi, hk, oj) => { const h = r.audit[fi].bones && r.audit[fi].bones[hk], c = r.audit[1 - fi].bones && r.audit[1 - fi].bones[oj];
      return (h && c) ? Math.hypot(h[0]-c[0], h[1]-c[1], h[2]-c[2]) : null; };
    const flush = { A_collarBoneCm: med(S.map(r => boneD(r, 0, 'haL', 'chest'))) * 100,
                    V_chestBoneCm: med(S.map(r => boneD(r, 1, 'haL', 'chest'))) * 100,
                    A_collarJointCm: med(S.map(r => r.hands.A_haL_Vchest)) * 100,
                    V_chestJointCm: med(S.map(r => r.hands.V_haL_Achest)) * 100, settledFrames: S.length };
    if (!(flush.A_collarBoneCm <= 26)) fails.push('lockup A collar hand->chest bone ' + flush.A_collarBoneCm.toFixed(1) + 'cm > 26cm (not flush)');
    if (!(flush.V_chestBoneCm <= 26)) fails.push('lockup V hand->chest bone ' + flush.V_chestBoneCm.toFixed(1) + 'cm > 26cm (not flush)');
    const T = rows.filter(r => r.caption.indexOf('THROW') === 0 || r.caption.indexOf('AFTER') === 0);
    const atkDown = T.filter(r => ['falling','down'].includes(r.f[0].state) || r.writers[0].ragdoll).length;
    if (atkDown > 0) fails.push('attacker down/falling ' + atkDown + ' frames after standard slam');
    const atkMinPelvis = T.length ? Math.min(...T.map(r => r.pelvisY[0] || 9)) : null;
    if (!(atkMinPelvis >= 0.45)) fails.push('attacker pelvisY min ' + atkMinPelvis + ' < 0.45 after slam (seated/prone)');
    const I = rows.filter(r => r.caption.indexOf('IDLE') === 0);
    let scAdvMax = 0; for (let i = 1; i < I.length; i++) for (let fi = 0; fi < 2; fi++) {
      const a = I[i-1].writers[fi].scT, b = I[i].writers[fi].scT;
      if (a != null && b != null) scAdvMax = Math.max(scAdvMax, b - a); }
    if (scAdvMax > 0.05) fails.push('idle clip phase advance/frame max ' + scAdvMax.toFixed(4) + 's > 0.05 (double writer)');
    return { frames: rows.length, per, fails, pass: fails.length === 0, flush,
             attackerDownFrames: atkDown, attackerMinPelvisY: atkMinPelvis, idleScAdvanceMax: +scAdvMax.toFixed(4) };
  })();
  result.audit = audit; log('SELF-AUDIT', JSON.stringify(audit)); dump();
  if (!audit.pass && !process.env.AUDIT_ONLY && !process.env.FORCE_VIDEO) throw new Error('SELF-AUDIT GATE FAILED, no video encoded: ' + audit.fails.join('; '));
  if (!audit.pass && process.env.FORCE_VIDEO) log('FORCE_VIDEO: gate FAILED but encoding for BEFORE evidence:', audit.fails.join('; '));
  if (process.env.SKIP_REALTIME) result.realtime = { skipped: 'SKIP_REALTIME (SwiftShader box memory); capture FPS is fixed-step 30' };
  if (process.env.AUDIT_ONLY || process.env.NO_RENDER) { log('AUDIT_ONLY/NO_RENDER: frames+audit written, no mp4'); await ctx.close(); await browser.close(); server.close(); return; }

  const mp4 = path.join(OUT, 'bannon-grapple-flush-proof.mp4');
  execFileSync('ffmpeg', ['-y', '-framerate', '30', '-i', path.join(framesDir, 'f%05d.jpg'),
    '-vf', 'scale=960:540:flags=lanczos', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '17',
    '-preset', 'medium', '-movflags', '+faststart', mp4], { stdio: 'pipe' });
  const probe = JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-count_frames',
    '-show_entries', 'stream=width,height,r_frame_rate,nb_read_frames,duration', '-of', 'json', mp4]).toString());
  result.capture = { frames: frame, fps: 30, gameSeconds: +(frame / 30).toFixed(2), mp4, probe,
    wallMsPerFrameAvg: Math.round(wall.reduce((a, b) => a + b, 0) / wall.length),
    phases: [...new Set(rows.map(r => r.phase))],
    captions: [...new Set(rows.map(r => r.caption))],
    lockupFrames: rows.filter(r => r.caption.indexOf('LOCKUP') === 0).length,
    liftFrames: rows.filter(r => r.caption.indexOf('LIFT') === 0).length,
    throwFrames: rows.filter(r => r.caption.indexOf('THROW') === 0).length,
    entry: (rows.find(r => r.entry) || {}).entry || null,
    dzStart: rows[0].dz, dzLockupEnd: (rows.filter(r => r.caption.indexOf('LOCKUP') === 0).pop() || {}).dz,
    distLockupEnd: (rows.filter(r => r.caption.indexOf('LOCKUP') === 0).pop() || {}).dist,
    handToChestLockupMedian: (() => { const a = rows.filter(r => r.caption.indexOf('LOCKUP') === 0 && r.handToChest != null).map(r => r.handToChest).sort((x,y)=>x-y); return a.length ? a[a.length>>1] : null; })(),
    pelvisYLiftMax: Math.max(...rows.filter(r => r.caption.indexOf('LIFT') === 0).map(r => r.pelvisY[1] || 0)),
    arenaPreset: rows[rows.length-1].arenaPreset, arenaReady: rows.every(r => r.arenaReady),
    hpStart: rows[0].f.map(f => f.hp), hpEnd: rows[rows.length - 1].f.map(f => f.hp),
    lockupHandsMedianCm: (()=>{ const L = rows.filter(r => r.caption.indexOf('LOCKUP')===0 && r.hands);
      const med = k => { const a = L.map(r=>r.hands[k]).filter(v=>v!=null).sort((x,y)=>x-y); return a.length? +(a[a.length>>1]*100).toFixed(1):null; };
      // settled lockup = second half of lockup frames (reach-in blend done)
      const S = L.slice(Math.floor(L.length/2));
      const medS = k => { const a = S.map(r=>r.hands[k]).filter(v=>v!=null).sort((x,y)=>x-y); return a.length? +(a[a.length>>1]*100).toFixed(1):null; };
      const boneMed = (fi,hk,oj) => { const a = S.map(r=>{ const h=r.audit[fi].bones&&r.audit[fi].bones[hk], c=r.audit[1-fi].bones&&r.audit[1-fi].bones[oj];
        return (h&&c)? Math.hypot(h[0]-c[0],h[1]-c[1],h[2]-c[2]):null; }).filter(v=>v!=null).sort((x,y)=>x-y);
        return a.length? +(a[a.length>>1]*100).toFixed(1):null; };
      return { all: { A_haL_Vchest: med('A_haL_Vchest'), V_haR_Achest: med('V_haR_Achest') },
               settled: { A_haL_Vchest: medS('A_haL_Vchest'), A_haR_Vchest: medS('A_haR_Vchest'),
                 V_haL_Achest: medS('V_haL_Achest'), V_haR_Achest: medS('V_haR_Achest'),
                 A_haR_VelL: medS('A_haR_VelL'), V_haL_AshL: medS('V_haL_AshL'),
                 bone_A_haL_Vchest: boneMed(0,'haL','chest'), bone_V_haR_Achest: boneMed(1,'haR','chest'),
                 bone_A_haR_Vchest: boneMed(0,'haR','chest'), bone_V_haL_Achest: boneMed(1,'haL','chest') },
               settledFrames: S.length }; })(),
    attackerAfterThrow: (()=>{ const T = rows.filter(r=>r.caption.indexOf('THROW')===0 || r.caption.indexOf('AFTER')===0);
      return { states: [...new Set(T.map(r=>r.f[0].state))], downFrames: T.filter(r=>['falling','down'].includes(r.f[0].state)||r.writers[0].ragdoll).length,
        minPelvisY: T.length? Math.min(...T.map(r=>r.pelvisY[0]||9)):null,
        endState: rows[rows.length-1].f[0].state, endPelvisY: rows[rows.length-1].pelvisY[0] }; })(),
    idleWriters: (()=>{ const I = rows.filter(r=>r.caption.indexOf('IDLE')===0);
      const adv = fi => { let mx=0,sum=0,n=0; for(let i=1;i<I.length;i++){ const a=I[i-1].writers[fi].scT,b=I[i].writers[fi].scT;
        if(a!=null&&b!=null){ const d=b-a; mx=Math.max(mx,d); sum+=d; n++; } } return { frames:n, scTadvancePerFrameMean: n?+(sum/n).toFixed(4):null, max:+mx.toFixed(4) }; };
      return { idleFrames: I.length, expectedAdvancePerFrame: +(1/30).toFixed(4),
        A: adv(0), V: adv(1), rig2k: I.length? I[0].writers.map(w=>w.rig2k):null,
        afxKinds: [...new Set(I.flatMap(r=>r.audit.map(a=>a.afx?a.afx.kind:null)))],
        stateclipStart: I.length? I[0].stateclip:null, stateclipEnd: I.length? I[I.length-1].stateclip:null }; })(),
    diagDown: rows.flatMap(r=>r.diag||[]) };
  log('CAPTURE DONE', JSON.stringify(result.capture)); dump();

  // ---- realtime FPS, measured separately (SwiftShader, POTATO tier) ----
  await ev(() => { window.BANNON_CAPTURE.enable(false); window.__raf.length = 0; return window.BANNON_LOOP_STATS(); }, null, 60000);
  const rt0 = await ev(() => window.BANNON_LOOP_STATS(), null, 60000);
  const wall0 = Date.now(); await sleep(8000);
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
