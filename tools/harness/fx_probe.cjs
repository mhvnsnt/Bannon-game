const { chromium } = require('playwright'); const fs = require('fs'); const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => { const [swap, shot] = process.argv.slice(2);
  const relay = await require(process.env.RELAY).start({});
  const browser = await chromium.launch({ proxy: { server: relay.url, bypass: '127.0.0.1,localhost' }, args: ['--use-gl=swiftshader', '--no-sandbox', '--ssl-version-max=tls1.2'] });
  const page = await browser.newPage({ viewport: { width: 540, height: 960 } }); const errs = []; page.on('pageerror', e => errs.push(String(e.message).slice(0, 100)));
  await page.route('**/BANNON_v150.html', r => r.fulfill({ status: 200, contentType: 'text/html', body: fs.readFileSync(swap) }));
  await page.addInitScript(() => { window.BANNON_PERF_AUTO = false; window.__SEQ_SKIP_ALL = true; });
  await page.goto('http://132.145.194.139/bannon/BANNON_v150.html', { waitUntil: 'domcontentloaded', timeout: 180000 });
  for (let i = 0; i < 500; i++){ const g = await page.evaluate(() => { try { return new Function('return gameState')(); } catch (e) { return null; } }).catch(() => null); if (g === 'menu') break; await sleep(300); }
  await page.evaluate(() => { window.MATCH_SETUP = { p1Name: 'STING', p2Name: 'LOCOMOTIVE', p1Control: 'YOU', p2Control: 'CPU' }; startFight(); });
  for (let i = 0; i < 300; i++){ const ok = await page.evaluate(() => { try { const F = new Function('return fighters')() || []; return F.length >= 2 && F.slice(0, 2).every(f => f && f.model); } catch (e) { return false; } }); if (ok) break; await sleep(300); }
  await sleep(12000);
  const r = await page.evaluate(async () => { const out = {};
    const FX = window.BANNON_FX; let steps = 0; const os = FX.step; FX.step = function(){ steps++; return os.apply(this, arguments); };
    await new Promise(r => setTimeout(r, 3000)); out.fxStepsIn3s = steps; FX.step = os;
    try { new Function('t', 'updateArenaAnim(t)')(performance.now() / 1000); out.arenaAnim = 'ok'; } catch (e) { out.arenaAnim = 'THROWS: ' + String(e.message).slice(0, 120) + ' @ ' + String((e.stack || '').split('\n')[1] || '').trim().slice(0, 80); }
    const pts = []; try { new Function('return scene')().traverse(o => { if (o.isPoints) pts.push({ n: o.geometry.attributes.position.count, col: o.material.color.getHexString(), size: +o.material.size.toFixed(2), op: +o.material.opacity.toFixed(2), vis: o.visible }); }); } catch (e) {}
    out.points = pts.slice(0, 10); out.pointsTotal = pts.length;
    try { const cam = new Function('return camera')(), sc = new Function('return scene')(); const rc = new THREE.Raycaster(); out.hits = [];
      for (const [nx, ny] of [[-0.1, 0.43], [0.05, 0.43], [0.2, 0.43], [-0.05, 0.47], [0.12, 0.47]]){ rc.setFromCamera({ x: nx, y: ny }, cam); const hs = rc.intersectObjects(sc.children, true).filter(h => h.object.visible && h.object.isMesh).slice(0, 2);
        out.hits.push(hs.map(h => { const o = h.object, m = Array.isArray(o.material) ? o.material[0] : o.material; const chain = []; let q = o; for (let i = 0; i < 5 && q; i++){ chain.push(q.name || q.type); q = q.parent; }
          return { at: [nx, ny], d: +h.distance.toFixed(2), name: o.name, chain: chain.join(' < '), mat: m && m.name, col: m && m.color && m.color.getHexString(), map: !!(m && m.map), tex: m && m.map && m.map.image ? (m.map.image.width + 'x' + m.map.image.height) : null, tris: o.geometry && o.geometry.index ? o.geometry.index.count / 3 : null }; })); } } catch (e) { out.hitErr = String(e.message); }
    out.crowd = { members: !!window.__crowdMembers, ims: !!window.__crowdIMs, crowdMeshesType: (function(){ try { return typeof new Function('return crowdMeshes')(); } catch (e) { return 'ERR ' + e.message; } })() };
    return out; });
  await page.screenshot({ path: shot }); console.log(JSON.stringify({ errs, r }, null, 1)); await browser.close(); process.exit(0); })().catch(e => { console.error(e); process.exit(1); });
