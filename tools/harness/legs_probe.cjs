#!/usr/bin/env node
/* legs_probe.cjs — which way do a fighter's legs point while he stands, and a close still of him.
 *   node tools/harness/legs_probe.cjs --p1 PERK_SPANGLED --p2 VIPER --out <dir> [--tag t] [--flag NAME=false]
 * Thigh/shin direction = unit vector hip->knee / knee->ankle of the BOUND skeleton in world space.
 * dirY -1 = pointing down (standing); +1 = pointing up (legs folded over the body).
 * Also: lowest skinned vertex vs the mat (sunk/float) and the body's drawn height.
 */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
function arg(n, d){ const i = process.argv.indexOf('--' + n); return i > 0 && process.argv[i+1] ? process.argv[i+1] : d; }
const sleep = ms => new Promise(r => setTimeout(r, ms));
const REPO = path.dirname(path.dirname(__dirname));
const OUT = path.resolve(arg('out', '/tmp/legs')); fs.mkdirSync(OUT, { recursive: true });
const P1 = arg('p1', 'PERK_SPANGLED'), P2 = arg('p2', 'VIPER'), TAG = arg('tag', 'probe'), PORT = +arg('port', '8975');
const FLAGS = (arg('flag', '') || '').split(',').filter(Boolean).map(s => s.split('='));
const MIME = { '.html':'text/html','.js':'text/javascript','.json':'application/json','.glb':'model/gltf-binary','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.wasm':'application/wasm' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/BANNON_v150.html';
  const f = path.join(REPO, p); if (!f.startsWith(REPO) || !fs.existsSync(f) || fs.statSync(f).isDirectory()){ r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(PORT);
(async () => {
  const exe = fs.existsSync('/opt/pw-browsers/chromium-1243/chrome-linux/chrome') ? '/opt/pw-browsers/chromium-1243/chrome-linux/chrome' : undefined;
  const browser = await chromium.launch({ executablePath: exe, args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
  const errs = []; page.on('pageerror', e => errs.push(String(e.message).slice(0, 160)));
  await page.route('**/*', r => { const u = r.request().url(); return (u.startsWith('http://127.0.0.1:' + PORT) || u.startsWith('data:') || u.startsWith('blob:')) ? r.continue() : r.abort(); });
  await page.addInitScript(fl => { window.BANNON_PERF_TIER = 1; window.__SEQ_SKIP_ALL = true;
    fl.forEach(([k, v]) => { window[k] = v === 'false' ? false : v === 'true' ? true : v; });
    window.__SS = { F: new Function('return typeof fighters!=="undefined"?fighters:null'), GS: new Function('return typeof gameState!=="undefined"?gameState:null') }; }, FLAGS);
  await page.goto(`http://127.0.0.1:${PORT}/BANNON_v150.html`, { waitUntil: 'commit', timeout: 0 });
  for (let i = 0; i < 240; i++){ if (await page.evaluate(() => { try{ return window.__SS.GS(); }catch(e){ return null; } }) === 'menu') break; await sleep(500); }
  await sleep(2500);
  await page.evaluate(a => { window.MATCH_SETUP = { p1Name: a[0], p2Name: a[1], p1Control: a[2] ? 'HUMAN' : 'CPU', p2Control: 'CPU' }; startFight(); }, [P1, P2, process.argv.includes('--idle')]);
  for (let i = 0; i < 120; i++){ const ok = await page.evaluate(() => { const F = window.__SS.F() || []; return F.length >= 2 && F[0].model && F[1].model && !F[0]._modelInFlight && !F[1]._modelInFlight; }); if (ok) break; await sleep(500); }
  await page.evaluate(() => { try{ window.BANNON_WALKOUT && window.BANNON_WALKOUT.skip && window.BANNON_WALKOUT.skip(); }catch(e){}
    (function t(){ try{ const f = window.__SS.F()[0]; window.__camShot = { px: f.x + 2.0, py: 1.2, pz: (f.z||0) + 2.0, lx: f.x, ly: 0.9, lz: f.z||0, w: 1, speed: 40 }; }catch(e){} requestAnimationFrame(t); })(); });
  await sleep(4000);
  const res = [];
  for (let k = 0; k < 4; k++){
    const m = await page.evaluate(() => {
      const f = window.__SS.F()[0], M = f.model; if (!M) return { model: 'NONE' };
      const B = {}; M.traverse(o => { if (o.isBone){ const n = o.name.replace(/^mixamorig:?/i, '').replace(/_\d+$/, ''); if (!B[n]) B[n] = o; } });
      const A = new THREE.Vector3(), C = new THREE.Vector3();
      function d(a, b){ if (!B[a] || !B[b]) return null; B[a].getWorldPosition(A); B[b].getWorldPosition(C); C.sub(A).normalize(); return +C.y.toFixed(3); }
      let lo = 1e9, hi = -1e9; const v = new THREE.Vector3();
      M.traverse(o => { if (!o.isSkinnedMesh) return; const p = o.geometry.attributes.position; for (let i = 0; i < p.count; i += 11){ v.fromBufferAttribute(p, i); o.boneTransform(i, v); o.localToWorld(v); if (v.y < lo) lo = v.y; if (v.y > hi) hi = v.y; } });
      const floor = (typeof RING !== 'undefined' && RING.floorY != null ? RING.floorY : 0) + (f._smoothZoneY || 0);
      return { state: f.state, url: M.userData.url, thighL: d('LeftUpLeg', 'LeftLeg'), shinL: d('LeftLeg', 'LeftFoot'), thighR: d('RightUpLeg', 'RightLeg'), shinR: d('RightLeg', 'RightFoot'),
        lowestVsMat: +(lo - floor).toFixed(3), sole: M.userData.soleLocal, soleLive: M.userData._soleLive, soleN: (M.userData._soleIdx||[]).length, modelY: +M.position.y.toFixed(3), mapped: !!M.userData.mapped, rig2k: !!M.userData.rig2k, native: !!f._nativePose, mgOff: M.userData._mgOff, autoRig: !!M.userData.autoRig, physFeet: (function(){ try{ const a = f.worldJoint('ftL'), b = f.worldJoint('ftR'); return [+(a.y - floor).toFixed(3), +(b.y - floor).toFixed(3)]; }catch(e){ return null; } })(),
        footBoneY: (function(){ const W = new THREE.Vector3(); let y = 1e9; ['LeftFoot','RightFoot','LeftToeBase','RightToeBase'].forEach(n => { if (B[n]){ B[n].getWorldPosition(W); y = Math.min(y, W.y); } }); return +(y - floor).toFixed(3); })(), drawnH: +(hi - lo).toFixed(3), stateClip: window.STATE_CLIP, clipAbs: window.CLIP_ABS_DETECT }; });
    const file = `legs_${P1}_${TAG}_${k}.png`; await page.screenshot({ path: path.join(OUT, file), timeout: 120000 });
    m.file = file; res.push(m); console.log(JSON.stringify(m)); await sleep(1500);
  }
  fs.writeFileSync(path.join(OUT, `legs_${P1}_${TAG}.json`), JSON.stringify({ res, pageErrors: [...new Set(errs)] }, null, 1));
  await browser.close(); srv.close();
})();
