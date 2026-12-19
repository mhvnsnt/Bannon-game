// Bannon CROWD + MAT proof (2026-12-18): focused capture for the
// crowd-pale / mat-dark-heavy defects. Boots the real game (NWC_2K pinned,
// phone arena LOD, disclosed like selfaudit_proof), starts a real match,
// hard-gates on window.__NO_PROCEDURAL_GATE() (real ring kit + arena,
// procedural hidden), then screenshots broadcast / crowd-close / mat
// angles and reports crowd dressing + mat material state from the page.
// Usage: OUT_DIR=docs/evidence/crowd-mat-2026-12-18 node tools/harness/crowd_mat_proof.cjs
const http = require('http'), fs = require('fs'), path = require('path');
let chromium;
try { ({ chromium } = require(process.env.PLAYWRIGHT_CORE || 'playwright-core')); }
catch (_) { ({ chromium } = require(path.join(process.env.HOME, 'workspace/bannon/work/tools/node_modules/playwright-core'))); }
const ROOT = process.env.GAME_ROOT || path.resolve(__dirname, '..', '..');
const OUT = process.env.OUT_DIR || path.join(ROOT, 'proof-crowd-mat');
fs.mkdirSync(OUT, { recursive: true });
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json',
  '.glb': 'model/gltf-binary', '.png': 'image/png', '.jpg': 'image/jpeg', '.css': 'text/css',
  '.mp3': 'audio/mpeg', '.wasm': 'application/wasm', '.txt': 'text/plain' };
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
      '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required',
      '--js-flags=--max-old-space-size=' + (process.env.HEAP_MB || 512)] });
  const ctx = await browser.newContext({ viewport: { width: +(process.env.VW||960), height: +(process.env.VH||540) }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  await page.addInitScript(cfg => { window.PERF_PREWARM = false; window.BANNON_PERF_TIER = 4;
    Object.defineProperty(window, 'ARENA_PRESET', { configurable: true, get: () => cfg.preset, set: () => {} });
    try { localStorage.setItem('bannon_arena_2k26_lod', cfg.lod); } catch (e) {} },
    { preset: process.env.ARENA_PRESET || 'NWC_2K', lod: process.env.ARENA_LOD || 'phone' });
  const pageErrs = [];
  page.on('pageerror', e => pageErrs.push(String(e).slice(0, 300)));
  const ev = async (fn, arg, ms) => Promise.race([page.evaluate(fn, arg),
    sleep(ms || 60000).then(() => 'EVAL-TIMEOUT')]).catch(e => 'EVAL-ERR ' + e.message.split('\n')[0]);
  const result = { when: new Date().toISOString(), shots: [] };
  const dump = () => fs.writeFileSync(path.join(OUT, 'crowd-mat-proof.json'),
    JSON.stringify({ ...result, pageErrs: [...new Set(pageErrs)].slice(0, 20) }, null, 1));

  await page.goto(`http://127.0.0.1:${port}/BANNON_v150.html`, { waitUntil: 'commit', timeout: 60000 })
    .catch(e => log('goto', e.message.split('\n')[0]));
  let started = false;
  for (let dl = Date.now() + 900000; Date.now() < dl && !started;) {
    await sleep(6000);
    const st = await ev(() => ({ preset: window.ARENA_PRESET || null, canFight: typeof window.startFight === 'function' }), null, 30000);
    log('BOOT-WAIT', JSON.stringify(st));
    if (st && st.canFight && /_2K$/.test(st.preset || '')) {
      const sr = await ev(() => {
        window.MATCH_SETUP = { p1Name: 'BANNON', p2Name: 'VIPER', p1Control: 'YOU', p2Control: 'YOU' };
        window.MATCH_RULES = { time: 'INF', rounds: 'SINGLE', koWin: false };
        try { difficulty = 0; } catch (e) {}
        if (window.__proofFightStarted) return 'already';
        window.__proofFightStarted = true; window.startFight(); return 'started ' + window.ARENA_PRESET;
      }, null, 240000);
      log('startFight', sr); started = typeof sr === 'string' && sr.indexOf('started') === 0;
    }
  }
  if (!started) { log('NEVER STARTED'); dump(); process.exit(2); }

  // wait: fighters bound + official (skip entrances via the game's chip)
  let official = false;
  for (let dl = Date.now() + 900000; Date.now() < dl && !official;) {
    await sleep(5000);
    const st = await ev(() => ({ official: !!window.__officialMatch,
      chip: !!document.getElementById('bannonSeqSkipAll'),
      bound: (typeof fighters !== 'undefined' ? fighters.slice(0, 2) : [])
        .map(f => !!(f.model && f.model.userData && f.model.userData.url)) }), null, 60000);
    log('ENTRANCE-WAIT', JSON.stringify(st));
    if (st && st.official) official = true;
    else if (st && st.chip && st.bound.every(Boolean)) {
      await ev(() => { const c = document.getElementById('bannonSeqSkipAll'); if (c) c.click(); return 1; }, null, 60000);
      await sleep(8000);
    }
  }
  result.official = official;
  await ev(() => { if (window.BANNON_CAPTURE) window.BANNON_CAPTURE.enable(true); return 1; }, null, 60000);

  // hard gate: real ring/arena attached, procedural hidden — never proof otherwise
  let gate = null;
  for (let dl = Date.now() + 600000; Date.now() < dl;) {
    gate = await ev(() => window.__NO_PROCEDURAL_GATE ? window.__NO_PROCEDURAL_GATE() : null, null, 60000);
    log('NO-PROC', gate && gate.pass ? 'PASS' : JSON.stringify(gate && gate.fails));
    if (gate && gate.pass) break;
    await ev(() => window.BANNON_CAPTURE.step(1, 1 / 30, { render: false }), null, 120000);
    await sleep(4000);
  }
  result.noProceduralGate = gate;
  if (!(gate && gate.pass)) { log('GATE FAIL — aborting, procedural is not proof'); dump(); process.exit(3); }

  // crowd + mat live state (dressing colours present? mat tint/normal capped?)
  result.live = await ev(() => {
    const out = {};
    try {
      const C = window.BANNON_CROWD_2K;
      out.crowd = C && C.status ? C.status() : { mode: window.BANNON_CROWD_MODE || null };
    } catch (e) { out.crowdErr = String(e).slice(0, 200); }
    try {
      let bodyIMs = 0, dressed = 0, sample = [];
      scene.traverse(o => {
        if (o.isInstancedMesh && o.material && o.material.userData && o.material.userData.crowdDressPatched) {
          bodyIMs++;
          if (o.instanceColor) { dressed += o.count;
            if (sample.length < 6) { const c = o.instanceColor;
              sample.push([+c.getX(0).toFixed(3), +c.getY(0).toFixed(3), +c.getZ(0).toFixed(3)]); } }
        }
      });
      out.dressing = { bodyIMs, dressedInstances: dressed, sampleInstanceColors: sample };
    } catch (e) { out.dressErr = String(e).slice(0, 200); }
    try {
      let mat = null;
      scene.traverse(o => { if (o.isMesh && o.name === '_ring_mat' && !mat) {
        const m = Array.isArray(o.material) ? o.material[0] : o.material;
        mat = { color: m.color ? '#' + m.color.getHexString() : null,
          normalScale: m.normalScale ? [m.normalScale.x, m.normalScale.y] : null,
          envMapIntensity: m.envMapIntensity != null ? m.envMapIntensity : null,
          hasMap: !!m.map, hasNormalMap: !!m.normalMap }; } });
      out.ringMat = mat;
      out.ringAssembly = window.BANNON_RING_ASSEMBLY ? window.BANNON_RING_ASSEMBLY.status() : null;
    } catch (e) { out.matErr = String(e).slice(0, 200); }
    return out;
  }, null, 120000);
  log('LIVE', JSON.stringify(result.live).slice(0, 900));

  // stage fighters idle apart (disclosed, once) + hold opponent/referee
  await ev(() => {
    fighters.forEach((f, i) => { f.state = 'idle'; f.zone = 'RING'; f.zoneY = 0;
      f._entering = false; f.ragdoll = false; f.grappling = false; f.grappleStage = 0;
      f.facing = i === 0 ? 0 : Math.PI; f.dir = i === 0 ? 1 : -1;
      if (f.vel) { f.vel.x = 0; f.vel.z = 0; }
      f.x = i === 0 ? -1.5 : 1.26; f.z = 0;
      if (f.root) f.root.position.set(f.x, 0, f.z); });
    if (fighters[1]) { fighters[1].aiTimer = 9999; fighters[1].isPlayer = true; }
    if (fighters[2]) { fighters[2].x = 2.35; fighters[2].z = -2.35;
      if (fighters[2].root) fighters[2].root.position.set(2.35, 0, -2.35); }
    return 1;
  }, null, 60000);

  const shots = [
    ['broadcast', [0, 3.3, 7.2], [-0.3, 1.05, 0]],
    ['crowd-close', [3.5, 2.2, 3.5], [-6, 1.6, -8]],
    ['mat-angle', [4.6, 4.2, 4.6], [0, 0, 0]],
    ['broadcast-2', [-5.5, 2.6, 6.0], [0.4, 1.0, -1.5]],
  ];
  for (const [name, pos, look] of shots) {
    await ev(a => { window.__camShot = null;
      try { camPos.set(a[0][0], a[0][1], a[0][2]); camLook.set(a[1][0], a[1][1], a[1][2]); } catch (e) {}
      return 1; }, [pos, look], 60000);
    for (let i = 0; i < +(process.env.SHOT_STEPS||3); i++)
      await ev(() => window.BANNON_CAPTURE.step(1, 1 / 30), null, 300000);
    const file = path.join(OUT, 'shot-' + name + '.png');
    await page.screenshot({ path: file });
    result.shots.push(file); log('SHOT', name, file);
    dump();
  }
  dump();
  log('DONE gate=PASS shots=' + result.shots.length);
  await ctx.close(); await browser.close(); server.close();
  process.exit(0);
})().catch(e => { console.error('FATAL', e && e.stack || e); process.exit(1); });
