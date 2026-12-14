#!/usr/bin/env node
/* showcase_shots.cjs — stills of a real CPU-vs-CPU match, rendered by the game's own engine.
 *
 *   node tools/harness/showcase_shots.cjs --out <dir> --p1 BANNON --p2 VIPER [--n 6] [--every 2.5] [--tier 1]
 *
 * Landscape 960x540, the quality tier pinned (headless software GL would otherwise drop to POTATO and
 * the stills would show the tier, not the game). Nothing is staged: the bell rings, both men are CPU,
 * and the broadcast camera frames them as it does on a phone. Also writes stats.json per still
 * (fighter states, HP, which body is bound) so each picture says what moment it is.
 */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
function arg(n, d){ const i = process.argv.indexOf('--' + n); return i > 0 && process.argv[i+1] ? process.argv[i+1] : d; }
const sleep = ms => new Promise(r => setTimeout(r, ms));
const REPO = path.dirname(path.dirname(__dirname));
const OUT = path.resolve(arg('out', '/tmp/showcase')); fs.mkdirSync(OUT, { recursive: true });
const P1 = arg('p1', 'BANNON'), P2 = arg('p2', 'VIPER'), N = +arg('n', '6'), EVERY = +arg('every', '2.5'), TIER = +arg('tier', '1');
const PORT = +arg('port', '8971');
const MIME = { '.html':'text/html','.js':'text/javascript','.json':'application/json','.glb':'model/gltf-binary','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.wasm':'application/wasm','.css':'text/css' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/BANNON_v150.html';
  const f = path.join(REPO, p); if (!f.startsWith(REPO) || !fs.existsSync(f) || fs.statSync(f).isDirectory()){ r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(PORT);
(async () => {
  const exe = process.env.BANNON_CHROMIUM || (fs.existsSync('/opt/pw-browsers/chromium-1243/chrome-linux/chrome') ? '/opt/pw-browsers/chromium-1243/chrome-linux/chrome' : undefined);
  const browser = await chromium.launch({ executablePath: exe, args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 960, height: 540 }, deviceScaleFactor: 1 });
  const errs = [], used = new Set(); page.on('pageerror', e => errs.push(String(e.message).slice(0, 160)));
  page.on('response', r => { const u = r.url(); if (r.status() === 200 && u.startsWith('http://127.0.0.1:' + PORT)) used.add(decodeURIComponent(u.split('?')[0].replace(/^http:\/\/127\.0\.0\.1:\d+\//, ''))); });
  await page.route('**/*', r => { const u = r.request().url(); return (u.startsWith('http://127.0.0.1:' + PORT) || u.startsWith('data:') || u.startsWith('blob:')) ? r.continue() : r.abort(); });
  await page.addInitScript(t => { window.BANNON_PERF_TIER = t; window.__SEQ_SKIP_ALL = true;
    window.__SS = { F: new Function('return typeof fighters!=="undefined"?fighters:null'), GS: new Function('return typeof gameState!=="undefined"?gameState:null') }; }, TIER);
  await page.goto(`http://127.0.0.1:${PORT}/BANNON_v150.html`, { waitUntil: 'commit', timeout: 0 });
  for (let i = 0; i < 240; i++){ if (await page.evaluate(() => { try{ return window.__SS.GS(); }catch(e){ return null; } }) === 'menu') break; await sleep(500); }
  await sleep(2500);
  await page.evaluate(a => { window.MATCH_SETUP = { p1Name: a[0], p2Name: a[1], p1Control: 'CPU', p2Control: 'CPU' }; startFight(); }, [P1, P2]);
  for (let i = 0; i < 120; i++){ const ok = await page.evaluate(() => { const F = window.__SS.F() || []; return F.length >= 2 && F[0].model && F[1].model && !F[0]._modelInFlight && !F[1]._modelInFlight; }); if (ok) break; await sleep(500); }
  await page.evaluate(() => { try{ window.BANNON_WALKOUT && window.BANNON_WALKOUT.skip && window.BANNON_WALKOUT.skip(); }catch(e){} });
  await sleep(3000);
  const stats = [];
  for (let i = 0; i < N; i++){
    await page.evaluate(t => { try{ window.BANNON_PERF && window.BANNON_PERF.setTier && window.BANNON_PERF.setTier(t); }catch(e){} }, TIER);
    const s = await page.evaluate(() => (window.__SS.F() || []).slice(0, 2).map(f => ({ name: (f.opts && f.opts.name) || f.name, state: f.state, hp: Math.round(f.hp || 0),
      body: f.model ? (f.model.userData.url || 'glb') : 'NONE', fallback: f._doorFallback || null })));
    const file = `${P1}_vs_${P2}_${String(i).padStart(2, '0')}.png`;
    await page.screenshot({ path: path.join(OUT, file), timeout: 120000 });
    stats.push({ file, fighters: s }); console.log(file, JSON.stringify(s));
    await sleep(EVERY * 1000);
  }
  fs.writeFileSync(path.join(OUT, `${P1}_vs_${P2}_stats.json`), JSON.stringify({ stats, pageErrors: [...new Set(errs)] }, null, 1));
  fs.writeFileSync(path.join(OUT, 'files_used.txt'), [...used].sort().join('\n') + '\n');
  console.log('files used', used.size, 'page errors', new Set(errs).size, [...new Set(errs)].slice(0, 3));
  await browser.close(); srv.close();
})();
