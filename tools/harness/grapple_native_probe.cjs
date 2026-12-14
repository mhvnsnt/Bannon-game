// Controlled grapple probe on 2K bodies: run one 2K26 grapple position through the engine's own execGrappleMove,
// record per frame which layer owns each body (ANIMFIX clip kind) and take close, fully lit stills at set times.
// usage: node grapprobe.cjs <build.html> <label> <outDir> [POS]
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const [swap, label, outDir, POS] = [process.argv[2], process.argv[3], process.argv[4], process.argv[5] || 'POWERBOMB'];
  fs.mkdirSync(outDir, { recursive: true });
  const relay = await require(process.env.RELAY).start({});
  const browser = await chromium.launch({ proxy: { server: relay.url, bypass: '127.0.0.1,localhost' }, args: ['--use-gl=swiftshader', '--no-sandbox', '--ssl-version-max=tls1.2'] });
  const page = await browser.newPage({ viewport: { width: 540, height: 960 } });
  const errs = []; page.on('pageerror', e => errs.push(String(e.message).slice(0, 120)));
  await page.route('**/BANNON_v150.html', r => r.fulfill({ status: 200, contentType: 'text/html', body: fs.readFileSync(swap) }));
  if (process.env.POOL_FILE) await page.route('**/k26-strike-pools.json', r => r.fulfill({ status: 200, contentType: 'application/json', body: fs.readFileSync(process.env.POOL_FILE) }));
  if (process.env.MANIFEST_FILE) await page.route('**/k26-baked-manifest.json', r => r.fulfill({ status: 200, contentType: 'application/json', body: fs.readFileSync(process.env.MANIFEST_FILE) }));
  await page.addInitScript(() => { window.BANNON_PERF_AUTO = false; window.__SEQ_SKIP_ALL = true; });
  await page.goto('http://132.145.194.139/bannon/BANNON_v150.html', { waitUntil: 'domcontentloaded', timeout: 180000 });
  for (let i = 0; i < 500; i++){ const g = await page.evaluate(() => { try { return new Function('return gameState')(); } catch (e) { return null; } }).catch(() => null); if (g === 'menu') break; await sleep(300); }
  await page.evaluate(() => { window.MATCH_SETUP = { p1Name: 'STING', p2Name: 'LOCOMOTIVE', p1Control: 'YOU', p2Control: 'CPU' }; startFight(); });
  for (let i = 0; i < 300; i++){ const ok = await page.evaluate(() => { try { const F = new Function('return fighters')() || []; const S = window.BANNON_ENTRANCE_SEQ; return F.length >= 2 && F.slice(0, 2).every(f => f && f.model) && !(S && S.stats && S.stats().running); } catch (e) { return false; } }); if (ok) break; await sleep(300); }
  await sleep(20000);
  await page.evaluate(() => { try { if (window.BANNON_PERF && window.BANNON_PERF.setTier) window.BANNON_PERF.setTier(0); } catch (e) {} });
  // pre-load the native clips of this position (first use otherwise falls back while the clip downloads)
  await page.evaluate(async (POS) => { try { const G = new Function('return GRAPPLE_POSITIONS')()[POS]; const c = G && G.clips; const names = []; if (c){ for (const k in c){ if (typeof c[k] === 'string') names.push(c[k]); } if (c.v) for (const k in c.v) names.push(c.v[k]); }
    const man = await (await fetch('assets/moves/2k26/k26-baked-manifest.json')).json(); const by = {}; man.clips.forEach(x => by[x.name] = x);
    for (const n of names){ const b = by[n]; if (b && window.BANNON_K26 && window.BANNON_K26.load) { try { await window.BANNON_K26.load(String(b.clipHash).toUpperCase()); } catch (e) {} } }
    window.__GP_NAMES = names; } catch (e) { window.__GP_ERR = String(e.message); } }, POS);
  await sleep(3000);
  const setup = await page.evaluate((POS) => { const F = new Function('return fighters')(); const p = F[0], o = F[1];
    p.x = -0.45; p.z = 0; o.x = 0.45; o.z = 0; o.isPlayer = true; [p, o].forEach(f => { f.state = 'idle'; f.ragdoll = false; f.vx = 0; f.vz = 0; });
    window.__GR = []; let k = 0;
    (function t(){ try { const row = { i: k++, t: +performance.now().toFixed(0) };
        [p, o].forEach((f, j) => { const A = f._afx || {}; const C = A.cur || {}; row['s' + j] = f.state; row['k' + j] = (C.kind || '-') + ':' + String(C.hash || '').slice(0, 6) + (C.w != null ? '@' + C.w.toFixed(2) : ''); });
        row.stage = p.grappleStage; window.__GR.push(row);
        const a = p.worldJoint('pelvis'), b = o.worldJoint('pelvis'); const cx = (a.x + b.x) / 2, cz = (a.z + b.z) / 2;
        window.__camShot = { px: cx + 0.2, py: 1.45, pz: cz + 3.3, lx: cx, ly: 1.05, lz: cz, w: 1, speed: 40 }; } catch (e) {} requestAnimationFrame(t); })();
    const ok = window.execGrappleMove(p, { name: POS, pos: POS });
    return { ok, names: window.__GP_NAMES || null, err: window.__GP_ERR || null }; }, POS);
  const shots = [];
  for (let s = 0; s < 8; s++){ await sleep(450); const f = path.join(outDir, label + '_' + s + '.png'); await page.screenshot({ path: f }); shots.push(f); }
  await sleep(1500);
  const rows = await page.evaluate(() => window.__GR); const stats = await page.evaluate(() => { try { return window.BANNON_ANIMFIX.stats().native || null; } catch (e) { return null; } });
  const own = { attacker: {}, receiver: {} }; rows.forEach(r => { own.attacker[r.k0.split(':')[0]] = (own.attacker[r.k0.split(':')[0]] || 0) + 1; own.receiver[r.k1.split(':')[0]] = (own.receiver[r.k1.split(':')[0]] || 0) + 1; });
  const res = { label, POS, setup, errs, frames: rows.length, own, native: stats, sample: rows.filter((r, i) => i % Math.max(1, Math.floor(rows.length / 14)) === 0) };
  fs.writeFileSync(path.join(outDir, label + '.json'), JSON.stringify(res, null, 1)); console.log(JSON.stringify({ label, ok: setup.ok, frames: rows.length, own, native: stats, errs: errs.length }));
  await browser.close(); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
