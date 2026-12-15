#!/usr/bin/env node
/* Headless boot probe for mocap wiring: serve this repo folder, boot the game,
   enter a match the way tools/record.cjs does, and report measured load counts:
   clip (.jgz/.json) / FBX / GLB requests by status, page errors, console mocap
   markers, and in-page evidence clips are resident and being applied
   (BANNON_STATECLIP stats, STUDIO.clips count, loadClipFor probes).
   Usage: node scripts/mocap_boot_probe.cjs [seconds-in-match]
   Needs playwright-core + a Chromium: set PLAYWRIGHT_CORE=/path/to/playwright-core
   and CHROME=/path/to/chrome if they are not resolvable/default. */
const http = require('http'), fs = require('fs'), path = require('path');
let chromium;
try { ({ chromium } = require(process.env.PLAYWRIGHT_CORE || 'playwright-core')); }
catch (_) { ({ chromium } = require(path.join(process.env.HOME, 'workspace/bannon/work/tools/node_modules/playwright-core'))); }
const ROOT = path.resolve(__dirname, '..');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json',
  '.jgz': 'application/octet-stream', '.glb': 'model/gltf-binary', '.gltf': 'model/gltf+json', '.png': 'image/png',
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.css': 'text/css', '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav', '.ogg': 'audio/ogg', '.svg': 'image/svg+xml', '.wasm': 'application/wasm', '.txt': 'text/plain',
  '.fbx': 'application/octet-stream' };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]); if (p === '/') p = '/BANNON_v150.html';
  const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end('nf'); return; }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(f).toLowerCase()] || 'application/octet-stream',
    'Access-Control-Allow-Origin': '*', 'Cache-Control': 'no-store' });
  fs.createReadStream(f).pipe(res);
});
(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const port = server.address().port;
  console.log('serving', ROOT, 'port', port);
  const proxy = process.env.https_proxy || process.env.HTTPS_PROXY || process.env.http_proxy;
  const browser = await chromium.launch({
    executablePath: process.env.CHROME || (process.env.HOME + '/.cache/ms-playwright/chromium-1259/chrome-linux64/chrome'),
    headless: true,
    proxy: proxy ? { server: proxy, bypass: '127.0.0.1,localhost' } : undefined,
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader',
      '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required', '--mute-audio'] });
  const page = await (await browser.newContext({ viewport: { width: 1280, height: 720 } })).newPage();
  const reqs = [], errs = [], markers = [];
  page.on('response', r => reqs.push({ s: r.status(), u: r.url() }));
  page.on('requestfailed', r => reqs.push({ s: 'FAILED', u: r.url() }));
  page.on('console', m => {
    const t = m.text();
    if (m.type() === 'error') errs.push(t.slice(0, 300));
    if (/BANNON_MOCAP|FBX BATCH|\[clips\]|STATECLIP|CLIP_GZ|CLIP_ROTATE|CLIP_FIT/.test(t)) markers.push(t.slice(0, 220));
  });
  page.on('pageerror', e => errs.push('PAGEERROR ' + String(e).slice(0, 300)));
  const inMatchSecs = parseInt(process.argv[2] || '45', 10);
  try { await page.goto(`http://127.0.0.1:${port}/BANNON_v150.html`, { waitUntil: 'commit', timeout: 60000 }); }
  catch (e) { console.log('goto note:', e.message.split('\n')[0]); }
  console.log('title=', await page.title().catch(() => '?'));
  await page.waitForTimeout(25000);
  await page.mouse.click(640, 360).catch(() => {});
  await page.waitForTimeout(6000);
  console.log('clicking QUICK FIGHT');
  await page.mouse.click(640, 308).catch(() => {});
  await page.waitForTimeout(25000);
  console.log('clicking FIGHT');
  await page.mouse.click(1180, 695).catch(() => {});
  await page.waitForTimeout(inMatchSecs * 1000);
  for (const k of ['w', 'a', 's', 'd']) {
    await page.keyboard.down(k).catch(() => {}); await page.waitForTimeout(3000); await page.keyboard.up(k).catch(() => {});
  }
  await page.waitForTimeout(3000);

  const probe = await page.evaluate(async () => {
    const out = {};
    out.coreClipsCount = window.__coreClipsCount != null ? window.__coreClipsCount : null;
    out.mocapCoreLoaded = window.__mocapCoreLoaded || null;
    out.fbxBatchLoaded = window.__fbxBatchLoaded || null;
    try { out.studioClips = (typeof STUDIO !== 'undefined' && STUDIO.clips) ? Object.keys(STUDIO.clips).length : null; } catch (e) { out.studioClips = 'err'; }
    try { out.stateClip = window.BANNON_STATECLIP ? window.BANNON_STATECLIP.stats() : null; } catch (e) { out.stateClip = 'err ' + e.message; }
    try {
      const F = new Function('return typeof fighters!=="undefined"?fighters:null')() || [];
      out.fighters = F.slice(0, 2).map(f => ({ name: (f.opts && f.opts.name) || f.specName || '?', state: f.state,
        model: !!f.model, rig2k: !!(f.model && f.model.userData && f.model.userData.rig2k),
        clipDriveAgeMs: f._clipDriveAt ? Math.round(performance.now() - f._clipDriveAt) : null }));
      out.gameState = new Function('return typeof gameState!=="undefined"?gameState:null')();
    } catch (e) { out.fighters = 'err ' + e.message; }
    out.loadClipFor = {};
    for (const n of ['Idle', 'Box Idle', 'GEN_WALK_FWD', 'GEN_RUN_FWD', 'Boxing', 'Body Jab Cross', 'Chokeslam', 'Body Block']) {
      try {
        const c = window.loadClipFor ? await window.loadClipFor(n) : null;
        out.loadClipFor[n] = c ? { keys: (c.keys || []).length, dur: c.dur || null } : null;
      } catch (e) { out.loadClipFor[n] = 'err ' + e.message; }
    }
    return out;
  }).catch(e => ({ probeError: e.message }));
  console.log('PROBE ' + JSON.stringify(probe, null, 1));

  const bucket = (re) => {
    const rows = reqs.filter(r => re.test(r.u));
    const by = {};
    for (const r of rows) by[r.s] = (by[r.s] || 0) + 1;
    const uniq = [...new Set(rows.map(r => r.s + ' ' + decodeURIComponent(r.u.split('/').slice(-2).join('/'))))];
    return { total: rows.length, byStatus: by, unique: uniq.length, sample: uniq.slice(0, 25),
      failures: uniq.filter(x => !x.startsWith('200')).slice(0, 25) };
  };
  console.log('REQUESTS total', reqs.length);
  console.log('CLIP .jgz', JSON.stringify(bucket(/\.jgz(\?|$)/)));
  console.log('MOCAP .fbx', JSON.stringify(bucket(/\.fbx(\?|$)/i)));
  console.log('MODEL .glb', JSON.stringify(bucket(/\.glb(\?|$)/i)));
  console.log('core.json', JSON.stringify(bucket(/core\.json/)));
  console.log('MARKERS'); [...new Set(markers)].slice(0, 30).forEach(m => console.log(' ', m));
  console.log('ERRORS total', errs.length, 'unique', new Set(errs).size);
  [...new Set(errs)].slice(0, 20).forEach(e => console.log(' ERR', e));
  await browser.close(); server.close();
})().catch(e => { console.error('FATAL', e); process.exit(1); });
