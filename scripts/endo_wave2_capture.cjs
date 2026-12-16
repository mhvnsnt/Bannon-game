#!/usr/bin/env node
/* M-Endorphin WAVE 2 capture: boot -> entrances (real 2K arena) -> Spear 4
   (motion 42596) -> Clothesline 14 (motion 42556) -> Spear 4 sell variant ->
   Spear 4 side-by-side source skeleton. Guide-IK limb authority on the real
   models via BANNON_ENDORPHIN.play. Capture-only settings (game default
   untouched, labelled in the proof doc): phone-LOD arena GLB + procedural
   crowd low, desktop 1280x720 framing, SwiftShader.
   Serves the working tree; files absent from the sparse checkout are
   materialised on demand from git HEAD (partial clone), cached under
   ../blobcache (scratch, swept after capture). */
const http = require('http'), fs = require('fs'), path = require('path');
const { execFile } = require('child_process');
let chromium;
try { ({ chromium } = require(process.env.PLAYWRIGHT_CORE || 'playwright-core')); }
catch (_) { ({ chromium } = require(path.join(process.env.HOME, 'workspace/bannon/work/tools/node_modules/playwright-core'))); }
const ROOT = path.resolve(__dirname, '..');
const CACHE = path.resolve(ROOT, '..', 'blobcache');
const OUT = process.env.OUT || path.join(process.env.HOME, 'workspace/bannon/endo-wave2');
fs.mkdirSync(OUT, { recursive: true }); fs.mkdirSync(CACHE, { recursive: true });
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json',
  '.jgz': 'application/octet-stream', '.glb': 'model/gltf-binary', '.gltf': 'model/gltf+json', '.png': 'image/png',
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.css': 'text/css', '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav', '.ogg': 'audio/ogg', '.svg': 'image/svg+xml', '.wasm': 'application/wasm', '.txt': 'text/plain',
  '.fbx': 'application/octet-stream' };
const t0 = Date.now();
const log = (m) => console.log(((Date.now() - t0) / 1000).toFixed(1) + 's ' + m);
function gitBlob(rel) {
  return new Promise((resolve) => {
    const cacheFile = path.join(CACHE, rel);
    if (fs.existsSync(cacheFile)) return resolve(cacheFile);
    execFile('git', ['-C', ROOT, 'cat-file', '-p', 'HEAD:' + rel],
      { maxBuffer: 512 * 1024 * 1024, encoding: 'buffer' }, (err, stdout) => {
        if (err || !stdout || !stdout.length) return resolve(null);
        fs.mkdirSync(path.dirname(cacheFile), { recursive: true });
        fs.writeFileSync(cacheFile, stdout); resolve(cacheFile);
      });
  });
}
const server = http.createServer(async (req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]); if (p === '/') p = '/index.html';
  const rel = p.replace(/^\//, '');
  let f = path.join(ROOT, rel);
  if (!f.startsWith(ROOT)) { res.writeHead(403); res.end(); return; }
  if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) f = await gitBlob(rel);
  if (!f) { res.writeHead(404); res.end('nf'); return; }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(f).toLowerCase()] || 'application/octet-stream',
    'Access-Control-Allow-Origin': '*', 'Cache-Control': 'no-store' });
  fs.createReadStream(f).pipe(res);
});
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const port = server.address().port; log('serving ' + ROOT + ' port ' + port);
  const proxy = process.env.https_proxy || process.env.HTTPS_PROXY || process.env.http_proxy;
  const browser = await chromium.launch({
    executablePath: process.env.CHROME || (process.env.HOME + '/.cache/ms-playwright/chromium-1259/chrome-linux64/chrome'),
    headless: true,
    proxy: proxy ? { server: proxy, bypass: '127.0.0.1,localhost' } : undefined,
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader',
      '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required', '--mute-audio', '--js-flags=--max-old-space-size=3072'] });
  const ctx = await browser.newContext({ viewport: { width: 960, height: 540 },
    recordVideo: { dir: OUT, size: { width: 960, height: 540 } } });
  await ctx.addInitScript(() => {
    try {
      localStorage.setItem('bannon_arena_2k26_lod', 'phone');
      localStorage.setItem('bannon_crowd_mode', '2k');
    } catch (e) {}
    window.CROWD_LOD_MAX = 4; window.BANNON_PERF_TIER = 4; window.BANNON_PERF_AUTO = false;
  });
  const page = await ctx.newPage();
  const reqs = [], errs = [];
  page.on('response', r => reqs.push({ s: r.status(), u: r.url() }));
  page.on('pageerror', e => errs.push('PAGEERROR ' + String(e).slice(0, 250)));
  page.on('console', m => { if (m.type() === 'error') errs.push(m.text().slice(0, 250)); });
  const ev = (fn, arg) => Promise.race([page.evaluate(fn, arg).catch(e => ({ __err: String(e).slice(0, 200) })), sleep(25000).then(() => ({ __err: 'EVAL-TIMEOUT' }))]);
  const state = () => ev(() => {
    const g = (n) => { try { return new Function('return typeof ' + n + '!=="undefined"?' + n + ':null')(); } catch (e) { return null; } };
    const fs2 = g('fighters') || [];
    return {
      gameState: g('gameState'),
      arena: window.BANNON_ARENA_2K ? window.BANNON_ARENA_2K.status() : null,
      arena2k26: window.BANNON_ARENA_2K26 ? window.BANNON_ARENA_2K26.status() : null,
      endo: window.BANNON_ENDORPHIN ? window.BANNON_ENDORPHIN.status() : null,
      startFight: typeof window.startFight,
      skipChip: !!document.getElementById('bannonEntranceSkip'),
      fighters: fs2.slice(0, 2).map(f => ({ name: (f.opts && f.opts.name) || '?', state: f.state,
        x: +f.x.toFixed(2), z: +f.z.toFixed(2), hp: Math.round(f.hp),
        model: !!f.model, rig2k: !!(f.model && f.model.userData && f.model.userData.rig2k),
        bones: f.model && f.model.userData && f.model.userData.boneByName
          ? Object.keys(f.model.userData.boneByName).length : 0 })),
    };
  });
  await page.goto(`http://127.0.0.1:${port}/index.html`, { waitUntil: 'commit', timeout: 120000 })
    .catch(e => log('goto note ' + e.message.split('\n')[0]));
  log('goto done');
  let st = null;
  for (let i = 0; i < 60; i++) {
    st = await state();
    log('poll endo=' + JSON.stringify(st && st.endo) + ' startFight=' + (st && st.startFight) + ' gs=' + (st && st.gameState));
    if (st && st.endo && st.startFight === 'function' && st.arena && st.arena.ready) break;
    await sleep(10000);
  }
  log('ARENA READY? ' + JSON.stringify(st && st.arena) + ' ' + JSON.stringify(st && st.arena2k26));
  await page.screenshot({ path: path.join(OUT, '01-menu.png') }).catch(() => {});
  log('MARK startFight');
  await ev(() => { window.MATCH_SETUP={p1Name:'BANNON',p2Name:'TITAN',p1Alt:null,p2Alt:null,p1Control:'YOU',p2Control:'CPU'}; window.startFight(); return true; });
  await sleep(20000);
  st = await state(); log('entrance state ' + JSON.stringify(st).slice(0, 500));
  await page.screenshot({ path: path.join(OUT, '02-entrances.png') }).catch(() => {});
  log('MARK skipEntrances');
  await ev(() => { const b = document.getElementById('bannonEntranceSkip'); if (b) b.click(); return !!b; });
  for (let i = 0; i < 60; i++) {
    await sleep(3000); st = await state();
    if (i % 4 === 0) log('fight poll ' + JSON.stringify(st).slice(0, 500));
    if (st && st.fighters && st.fighters.length === 2 && st.fighters.every(f => f.model)) break;
  }
  log('FIGHTERS ' + JSON.stringify(st && st.fighters) + ' gameState=' + (st && st.gameState));
  await sleep(6000);
  await page.screenshot({ path: path.join(OUT, '03-ring.png') }).catch(() => {});

  async function segment(label, key, opts, shotAtMs, shotName) {
    log('MARK ' + label);
    await ev((o) => { window.__endoDone = null;
      window.BANNON_ENDORPHIN.play(o.key, Object.assign({}, o.opts,
        { onDone: (r) => { window.__endoDone = r; } })); return true; },
      { key, opts });
    await sleep(shotAtMs);
    await page.screenshot({ path: path.join(OUT, shotName) }).catch(() => {});
    for (let i = 0; i < 40; i++) {
      const d = await ev(() => window.__endoDone);
      if (d && d.key) { log(label + ' DONE ' + JSON.stringify(d)); break; }
      await sleep(1000);
    }
    st = await state(); log(label + ' post ' + JSON.stringify(st && st.fighters));
    await sleep(2500);
  }
  await segment('spear4', 'spear4', { atk: 0, x: -1.6, z: 0, yaw: 0, rate: 0.7 }, 1400, '04-spear4.png');
  await segment('clothesline14', 'clothesline_motion42556_64EC6B67',
    { atk: 1, x: 1.4, z: 0.3, yaw: Math.PI, rate: 0.7 }, 1600, '05-clothesline14.png');
  await segment('spear4-sell', 'spear4',
    { atk: 0, x: -1.6, z: -0.4, yaw: 0, rate: 0.85,
      sell: { yawDeg: 22, slide: 0.4, contactT: 0.3 } }, 1200, '06-spear-sell.png');
  await segment('spear4-skeleton', 'spear4',
    { atk: 0, x: -1.6, z: -0.8, yaw: 0, rate: 0.6, skeleton: true, skelDz: 1.8 },
    1800, '07-skeleton.png');
  await ev(() => { window.BANNON_ENDORPHIN.hideSkeleton(); return true; });
  await sleep(3000);
  await page.screenshot({ path: path.join(OUT, '08-final.png') }).catch(() => {});
  st = await state(); log('FINAL ' + JSON.stringify(st).slice(0, 600));
  const by = {}; reqs.forEach(r => { by[r.s] = (by[r.s] || 0) + 1; });
  log('REQUESTS ' + reqs.length + ' ' + JSON.stringify(by));
  log('404s ' + JSON.stringify([...new Set(reqs.filter(r => r.s === 404).map(r => r.u.split('/').slice(-2).join('/')))].slice(0, 20)));
  log('ERRORS ' + errs.length + ' ' + JSON.stringify([...new Set(errs)].slice(0, 10)));
  const vid = page.video();
  await ctx.close(); await browser.close(); server.close();
  if (vid) log('VIDEO ' + await vid.path());
  log('CAPTURE COMPLETE');
})().catch(e => { console.error('FATAL', e); process.exit(1); });
