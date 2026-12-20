// Bannon arena-tint + run-stride proof (2026-12-17 lane).
// Boot/staging derived from tools/harness/corefix_proof2.cjs, with the
// per-frame resets REMOVED: fighters are staged ONCE before capture, then
// only real keyboard input drives the game. No per-frame position/state/
// camera/HUD-state writes. HUD + caption are composited from live state
// (canvas readback cannot include DOM); disclosed on screen.
// Per-frame audit sample: root, facing, clip hash/kind/t/rate/weight,
// joint world positions, foot world positions, ambient colour/intensity,
// arena preset, PERF/GFX tiers, frame mean colour (pre-HUD).
// Usage: node arena_run_proof.cjs  Env: GAME_ROOT OUT_DIR VIEW_W VIEW_H CHROME
const http = require('http'), fs = require('fs'), path = require('path');
const { execFileSync, execFile } = require('child_process');
let chromium;
try { ({ chromium } = require(process.env.PLAYWRIGHT_CORE || 'playwright-core')); }
catch (_) { ({ chromium } = require(path.join(process.env.HOME, 'workspace/bannon/work/tools/node_modules/playwright-core'))); }
const ROOT = process.env.GAME_ROOT || path.resolve(__dirname, 'repo');
const OUT = process.env.OUT_DIR || path.join(__dirname, 'proof-arena-run');
const VW = +(process.env.VIEW_W || 384), VH = +(process.env.VIEW_H || 216);
fs.mkdirSync(path.join(OUT, 'frames'), { recursive: true });
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json',
  '.glb': 'model/gltf-binary', '.gltf': 'model/gltf+json', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.css': 'text/css', '.mp3': 'audio/mpeg', '.wav': 'audio/wav',
  '.ogg': 'audio/ogg', '.m4a': 'audio/mp4', '.svg': 'image/svg+xml', '.wasm': 'application/wasm', '.txt': 'text/plain' };
const RAW_SHA = process.env.RAW_SHA || '3e404042d141bcc4db1de81ba403119564f6f931';
const CACHE = path.join(OUT, 'asset-cache'); fs.mkdirSync(CACHE, { recursive: true });
const fetched = [];
function serveFile(f, req, res) {
  const size = fs.statSync(f).size;
  const range = req.headers.range && req.headers.range.match(/bytes=(\d+)-(\d*)/);
  res.setHeader('Content-Type', MIME[path.extname(f).toLowerCase()] || 'application/octet-stream');
  res.setHeader('Accept-Ranges', 'bytes'); res.setHeader('Cache-Control', 'no-store');
  if (range) { const s = +range[1], e = range[2] ? +range[2] : size - 1;
    res.writeHead(206, { 'Content-Range': `bytes ${s}-${e}/${size}`, 'Content-Length': e - s + 1 });
    fs.createReadStream(f, { start: s, end: e }).pipe(res);
  } else { res.writeHead(200, { 'Content-Length': size }); fs.createReadStream(f).pipe(res); }
}
const server = http.createServer((req, res) => {
  const p = decodeURIComponent(req.url.split('?')[0]);
  const rel = (p === '/' ? '/BANNON_v150.html' : p).replace(/^\//, '');
  const f = path.join(ROOT, rel);
  if (f.startsWith(ROOT) && fs.existsSync(f) && !fs.statSync(f).isDirectory()) return serveFile(f, req, res);
  // Sparse checkout: files outside it are fetched once from raw@RAW_SHA
  // (same commit) and cached outside the repo. Disclosed in proof.json.
  if (!/^(assets|public|src|tools|docs)\//.test(rel)) { res.writeHead(404); res.end('nf'); return; }
  const cf = path.join(CACHE, rel);
  if (fs.existsSync(cf)) return serveFile(cf, req, res);
  fs.mkdirSync(path.dirname(cf), { recursive: true });
  const url = 'https://raw.githubusercontent.com/mhvnsnt/Bannon-game/' + RAW_SHA + '/' + rel.split('/').map(encodeURIComponent).join('/');
  execFile('curl', ['-sL', '-f', '--max-time', '120', '-o', cf + '.part', url], err => {
    if (err) { try { fs.unlinkSync(cf + '.part'); } catch (e) {} res.writeHead(404); res.end('nf'); return; }
    fs.renameSync(cf + '.part', cf); fetched.push(rel); serveFile(cf, req, res);
  });
});
const t0 = Date.now(), ts = () => ((Date.now() - t0) / 1000).toFixed(1) + 's';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const log = (...a) => console.log(ts(), ...a);
function chromeExe() {
  const cands = [process.env.CHROME,
    path.join(process.env.HOME, '.cache/ms-playwright/chromium_headless_shell-1148/chrome-headless-shell-linux64/chrome-headless-shell'),
    path.join(process.env.HOME, 'workspace/bannon-corefix-perf-work/.browsers/chromium_headless_shell-1259/chrome-headless-shell-linux64/chrome-headless-shell'),
    path.join(process.env.HOME, '.cache/ms-playwright/chromium_headless_shell-1259/chrome-headless-shell-linux64/chrome-headless-shell')];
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
    // Pin one 2K arena (disclosed, as corefix_proof2): menu show-cycling
    // rebuilds arenas and OOMs SwiftShader (measured this lane, baseline run).
    window.ARENA_PRESET = 'NWC_2K';
    try { localStorage.setItem('bannon_ring_show', 'bannon_nwc'); localStorage.setItem('bannon_book_show', 'bannon_nwc');
          localStorage.setItem('bannon_arena_2k26_lod', process.env.ARENA_LOD || 'phone'); } catch (e) {} });
  const pageErrs = [], notFound = [];
  const result = { when: new Date().toISOString(), viewport: [VW, VH], phases: [] };
  const dump = () => fs.writeFileSync(path.join(OUT, 'proof.json'),
    JSON.stringify({ ...result, pageErrs: [...new Set(pageErrs)].slice(0, 20), notFound: [...new Set(notFound)].sort() }, null, 1));
  page.on('crash', () => { log('PAGE-CRASH'); dump(); process.exit(4); });
  page.on('pageerror', e => pageErrs.push(String(e).slice(0, 300)));
  page.on('response', r => { if (r.status() === 404) notFound.push(new URL(r.url()).pathname); });
  const ev = async (fn, arg, ms) => Promise.race([page.evaluate(fn, arg),
    sleep(ms || 60000).then(() => 'EVAL-TIMEOUT')]).catch(e => 'EVAL-ERR ' + e.message.split('\n')[0]);

  await page.goto(`http://127.0.0.1:${port}/BANNON_v150.html?capture=pause`, { waitUntil: 'commit', timeout: 60000 })
    .catch(e => log('goto', e.message.split('\n')[0]));
  let ready = false;
  for (let dl = Date.now() + 600000; Date.now() < dl;) {
    await sleep(6000);
    const st = await ev(() => ({ preset: window.ARENA_PRESET || null, canFight: typeof window.startFight === 'function',
      arena2k: window.BANNON_ARENA_2K ? window.BANNON_ARENA_2K.status() : null }), null, 30000);
    log('ARENA-WAIT', JSON.stringify(st).slice(0, 200));
    if (typeof st === 'string' && /crashed|closed/.test(st)) { log('PAGE DIED'); dump(); process.exit(4); }
    if (st && st.canFight && /_2K$/.test(st.preset || '')) { ready = true; result.arenaPresetBoot = st.preset; break; }
    if (st && st.arena2k && st.arena2k.ready) { ready = true; result.arenaPresetBoot = st.preset; break; }
  }
  if (!ready) { log('ARENA NOT READY'); dump(); process.exit(2); }
  const sr = await ev(() => {
    window.MATCH_SETUP = { p1Name: 'BANNON', p2Name: 'VIPER', p1Control: 'YOU', p2Control: 'YOU' };
    window.MATCH_RULES = { time: 'INF', rounds: 'SINGLE', koWin: false };
    try { difficulty = 0; } catch (e) {}
    window.startFight(); return 'preset=' + window.ARENA_PRESET; }, null, 240000);
  log('startFight', sr);
  const state = () => ev(() => { const F = fighters || [];
    return { official: window.__officialMatch ?? null, chip: !!document.getElementById('bannonSeqSkipAll'),
      preset: window.ARENA_PRESET || null,
      arenaReady: !!(window.BANNON_ARENA_2K && window.BANNON_ARENA_2K.status().ready),
      fighters: F.slice(0, 2).map(f => ({ name: f.opts && f.opts.name, state: f.state, x: +f.x.toFixed(3), z: +f.z.toFixed(3),
        hp: Math.round(f.hp), url: f.model && f.model.userData ? (f.model.userData.url || null) : null })) }; }, null, 60000);
  let bound = false;
  for (let dl = Date.now() + 600000; Date.now() < dl;) {
    const st = await state(); log('BIND-WAIT', String(JSON.stringify(st && st.fighters)).slice(0, 260));
    if (typeof st === 'string' && /crashed|closed/.test(st)) { log('STATE LOST'); dump(); process.exit(4); }
    if (st && st.fighters && st.fighters.length === 2 && st.fighters.every(f => f.url)) { bound = true; break; }
    await ev(() => window.BANNON_CAPTURE && window.BANNON_CAPTURE.step(10, 1 / 30, { render: false }), null, 120000);
    await sleep(2000);
  }
  if (!bound) { log('NOT BOUND'); dump(); process.exit(3); }
  let official = false; const entStart = Date.now(); let drive = 0;
  for (let dl = Date.now() + 900000; Date.now() < dl;) {
    await ev(n => window.BANNON_CAPTURE && window.BANNON_CAPTURE.step(n, 1 / 30, { render: false }), 15, 300000);
    drive += 15; if (drive > 3600) break;
    await sleep(1000);
    const st = await state();
    log('ENTRANCE', 'official', st && st.official, 'chip', st && st.chip, 'preset', st && st.preset,
      String(JSON.stringify(st && st.fighters)).slice(0, 200));
    if (typeof st === 'string' && /crashed|closed/.test(st)) { log('STATE LOST'); dump(); process.exit(4); }
    if (st && st.official) { official = true; break; }
    if (drive > 450 && st && st.chip) {
      await ev(() => { const c = document.getElementById('bannonSeqSkipAll'); if (c) c.click(); return 1; }, null, 60000);
      await ev(() => window.BANNON_CAPTURE && window.BANNON_CAPTURE.step(30, 1 / 30, { render: false }), null, 180000);
      await sleep(2000);
      const st2 = await state(); official = !!(st2 && st2.official);
      log('ENTRANCE after skip', official, st2 && st2.preset); break;
    }
  }
  result.official = official;
  await ev(() => { if (window.BANNON_CAPTURE) window.BANNON_CAPTURE.enable(true); return 1; }, null, 60000);
  for (let dl = Date.now() + 600000; Date.now() < dl;) {
    const st = await state();
    if (st && st.arenaReady) { result.arenaPresetMatch = st.preset; break; }
    log('ARENA2-WAIT', st && st.preset);
    await ev(() => window.BANNON_CAPTURE.step(1, 1 / 30, { render: false }), null, 120000);
    await sleep(3000);
  }
  log('MATCH READY', JSON.stringify(await state()).slice(0, 500)); dump();

  // ONE-TIME staging (disclosed): entrance-skip stacks fighters at centre.
  // After this, nothing writes fighter position/state/camera per frame.
  const staged = await ev(() => {
    fighters.forEach((f, i) => { f.state = 'idle'; f.zone = 'RING'; f.zoneY = 0; f._entering = false;
      f.ragdoll = false; f.grappling = false; f.grappleStage = 0;
      f.hp = i === 0 ? 10000 : 9000; f.facing = i === 0 ? 0 : Math.PI; f.dir = i === 0 ? 1 : -1;
      if (f.vel) { f.vel.x = 0; f.vel.z = 0; }
      f.x = i === 0 ? -1.5 : 1.26; f.z = 0;
      if (f.root) f.root.position.set(f.x, 0, f.z); });
    fighters[1].aiTimer = 9999; fighters[1].isPlayer = true; // opponent holds (disclosed)
    if (window.BANNON_PHASE && !window.BANNON_PHASE.officialMatch()) window.BANNON_PHASE.ringBell();
    // one-time directed broadcast shot, bodies large; never rewritten
    window.__camShot = { px: -0.1, py: 1.8, pz: 4.1, lx: -0.1, ly: 0.95, lz: 0, w: 1, speed: 60 };
    window.__baseFov = 40;
    try { window.BANNON_PERF_AUTO = false; window.BANNON_PERF.setTier(4); } catch (e) {} // phone POTATO tier pin (disclosed, corefix2 precedent)
    try { camPos.set(-0.1, 1.8, 4.1); camLook.set(-0.1, 0.95, 0); } catch (e) {}
    return fighters.slice(0, 2).map(f => [f.x, f.z, f.state, f.model && f.model.userData && f.model.userData.url]);
  }, null, 60000);
  log('STAGED ONCE', JSON.stringify(staged));
  // warmup renders (shader compile), sim only via capture steps, no resets
  for (let w = 0; w < 1; w++) log('WARMUP', w, JSON.stringify(await ev(() => window.BANNON_CAPTURE.step(1, 1 / 30), null, 300000)).slice(0, 160));
  await ev(() => window.BANNON_CAPTURE.step(30, 1 / 30, { render: false }), null, 180000); // settle 1s game time

  const framesDir = path.join(OUT, 'frames');
  for (const f of fs.readdirSync(framesDir)) fs.unlinkSync(path.join(framesDir, f));
  const rows = []; let phase = 'idle', phaseFrame = 0, frame = 0;
  const captions = { idle: 'IDLE — upright, arena tint holding', walkAway: 'WALK — distance-matched steps',
    walk: 'WALK — distance-matched steps', strafe: 'STRAFE — opponent-facing circle',
    strafeBack: 'STRAFE — opponent-facing circle', runAway: 'RUN — real run clip, stride matched',
    run: 'RUN — real run clip, stride matched', settle: 'IDLE — settle, no reset' };
  const held = new Set();
  const setKeys = async keys => {
    for (const k of [...held]) if (!keys.includes(k)) { await page.keyboard.up(k);
      await ev(key => window.dispatchEvent(new KeyboardEvent('keyup', { key })), k, 30000); held.delete(k); }
    for (const k of keys) if (!held.has(k)) { await page.keyboard.down(k);
      await ev(key => window.dispatchEvent(new KeyboardEvent('keydown', { key })), k, 30000); held.add(k); } };
  const wall = [];
  while (frame < 720) {
    const last = rows[rows.length - 1];
    const dist = last ? Math.hypot(last.f[0].x - last.f[1].x, last.f[0].z - last.f[1].z) : 2.76;
    const pf = frame - phaseFrame;
    const px = last ? last.f[0].x : -1.5, pz = last ? last.f[0].z : 0;
    const go = async (ph, keys) => { phase = ph; phaseFrame = frame; await setKeys(keys); };
    if (phase === 'idle' && pf >= 24) await go('walkAway', ['a']);
    else if (phase === 'walkAway' && (px <= -2.05 || pf >= 45)) await go('walk', ['d']);
    else if (phase === 'walk' && (dist <= 1.85 || pf >= 60)) await go('strafe', ['w']);
    else if (phase === 'strafe' && (pz <= -0.85 || pf >= 36)) await go('strafeBack', ['s']);
    else if (phase === 'strafeBack' && (pz >= -0.05 || pf >= 36)) await go('runAway', ['a', 'r']);
    else if (phase === 'runAway' && (px <= -2.25 || pf >= 60)) await go('run', ['d', 'r']);
    else if (phase === 'run' && (dist <= 1.15 || pf >= 75)) await go('settle', []);
    else if (phase === 'settle' && pf >= 30) break;
    const fw0 = Date.now();
    const r = await ev(caption => {
      const loop = window.BANNON_CAPTURE.step(1, 1 / 30);
      const src = renderer.domElement, W = src.width, H = src.height;
      if (!window.__proofCanvas) window.__proofCanvas = document.createElement('canvas');
      const c = window.__proofCanvas; c.width = W; c.height = H;
      const g = c.getContext('2d'); g.drawImage(src, 0, 0);
      // pre-HUD frame mean colour + arena-region mean (upper third)
      let mean = null, arenaMean = null;
      try { const d = g.getImageData(0, 0, W, H).data; let R = 0, G = 0, B = 0, n = 0, R2 = 0, G2 = 0, B2 = 0, n2 = 0;
        for (let y = 0; y < H; y += 4) for (let x = 0; x < W; x += 4) { const i = (y * W + x) * 4;
          R += d[i]; G += d[i + 1]; B += d[i + 2]; n++;
          if (y < H / 3) { R2 += d[i]; G2 += d[i + 1]; B2 += d[i + 2]; n2++; } }
        mean = [R / n, G / n, B / n].map(v => +v.toFixed(1));
        arenaMean = [R2 / n2, G2 / n2, B2 / n2].map(v => +v.toFixed(1)); } catch (e) {}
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
      g.fillText('fixed-step offline capture 30fps — no per-frame resets', W - 10 * s, H - 8 * s);
      const JN = ['J_Hips', 'J_Head', 'J_Foot_L', 'J_Foot_R', 'J_Toe_L', 'J_Toe_R',
        'J_Hand_L', 'J_Hand_R', 'J_Knee_L', 'J_Knee_R'];
      const boneW = (m, n) => { if (!m) return null;
        if (!m.userData.__auditBones) { m.userData.__auditBones = {};
          m.traverse(o => { if (o.isBone && o.name) m.userData.__auditBones[o.name] = o; }); }
        const b = m.userData.__auditBones[n]; if (!b) return null;
        const v = new THREE.Vector3(); b.getWorldPosition(v);
        return [+v.x.toFixed(4), +v.y.toFixed(4), +v.z.toFixed(4)]; };
      const amb = window.__arenaAmbient;
      return { loop, png: c.toDataURL('image/jpeg', 0.88), mean, arenaMean,
        preset: window.ARENA_PRESET || null,
        amb: amb ? { hex: amb.color.getHexString(), i: +amb.intensity.toFixed(4) } : null,
        perfTier: window.BANNON_PERF ? window.BANNON_PERF.tier() : null,
        gfxTier: window.BANNON_GFX ? window.BANNON_GFX.tier : null,
        f: F.map(f => { const A = f._afx || {}, cur = A.cur || null, prev = A.prev || null;
          const joints = {}; JN.forEach(n => { joints[n] = boneW(f.model, n); });
          return { name: f.opts && f.opts.name, state: f.state, x: +f.x.toFixed(4), z: +f.z.toFixed(4),
            hp: Math.round(f.hp), facing: +(f.facing || 0).toFixed(4),
            modelYaw: f.model ? +f.model.rotation.y.toFixed(4) : null,
            modelPos: f.model ? [+f.model.position.x.toFixed(4), +f.model.position.y.toFixed(4), +f.model.position.z.toFixed(4)] : null,
            running: !!f.running, runCharge: +(f.runCharge || 0).toFixed(3),
            spd: A.spd != null ? +A.spd.toFixed(3) : null,
            clip: cur ? { hash: cur.hash, kind: cur.kind, t: +cur.t.toFixed(4), rate: +cur.rate.toFixed(3),
              w: +cur.w.toFixed(3), dur: +cur.dur.toFixed(3), win: cur.win || null, out: !!cur.out } : null,
            prevClip: prev ? { hash: prev.hash, kind: prev.kind, t: +prev.t.toFixed(4), w: +prev.w.toFixed(3) } : null,
            joints }; }) };
    }, captions[phase], 240000);
    if (!r || !r.png) throw new Error('frame ' + frame + ' failed: ' + JSON.stringify(r).slice(0, 200));
    fs.writeFileSync(path.join(framesDir, 'f' + String(frame).padStart(5, '0') + '.jpg'),
      Buffer.from(r.png.split(',')[1], 'base64'));
    delete r.png;
    rows.push({ frame, phase, ...r });
    wall.push(Date.now() - fw0);
    if (frame % 15 === 0) log('CAP', frame, phase, 'x', r.f[0].x, 'spd', r.f[0].spd,
      'clip', r.f[0].clip && r.f[0].clip.kind, r.f[0].clip && r.f[0].clip.hash && r.f[0].clip.hash.slice(0, 8),
      'rate', r.f[0].clip && r.f[0].clip.rate, 'amb', r.amb && r.amb.hex, r.amb && r.amb.i,
      'preset', r.preset, 'wallMs', wall[wall.length - 1]);
    frame++;
  }
  await setKeys([]);
  fs.writeFileSync(path.join(OUT, 'frames.json'), JSON.stringify(rows, null, 1));
  const mp4 = path.join(OUT, 'bannon-arena-run-proof.mp4');
  execFileSync('ffmpeg', ['-y', '-framerate', '30', '-i', path.join(framesDir, 'f%05d.jpg'),
    '-vf', 'scale=960:540:flags=lanczos', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '17',
    '-preset', 'medium', '-movflags', '+faststart', mp4], { stdio: 'pipe' });
  const probe = JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-count_frames',
    '-show_entries', 'stream=width,height,r_frame_rate,nb_read_frames,duration', '-of', 'json', mp4]).toString());
  result.assetFallback = { rawSha: RAW_SHA, fetchedCount: fetched.length, fetched: fetched.slice(0, 60) };
  result.capture = { frames: frame, fps: 30, gameSeconds: +(frame / 30).toFixed(2), mp4, probe,
    wallMsPerFrameAvg: Math.round(wall.reduce((a, b) => a + b, 0) / wall.length),
    phases: [...new Set(rows.map(r => r.phase))] };
  log('CAPTURE DONE', JSON.stringify(result.capture)); dump();
  await ctx.close(); await browser.close(); server.close(); log('DONE');
})().catch(e => { console.error('FATAL', e); process.exit(1); });
