#!/usr/bin/env node
/* ref_probe.cjs — look at the in-ring referee: which body is bound, its arm direction, a close still.
 *   node tools/harness/ref_probe.cjs --out <dir> [--tag before]
 * Arm direction: unit vector shoulder->hand of the referee's bound skeleton in world space.
 * dirY near 0 = arms straight out (T-pose); dirY near -1 = arms hanging at the sides.
 */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
function arg(n, d){ const i = process.argv.indexOf('--' + n); return i > 0 && process.argv[i+1] ? process.argv[i+1] : d; }
const sleep = ms => new Promise(r => setTimeout(r, ms));
const REPO = path.dirname(path.dirname(__dirname));
const OUT = path.resolve(arg('out', '/tmp/refprobe')); fs.mkdirSync(OUT, { recursive: true });
const TAG = arg('tag', 'probe'), PORT = +arg('port', '8973');
const MIME = { '.html':'text/html','.js':'text/javascript','.json':'application/json','.glb':'model/gltf-binary','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.wasm':'application/wasm' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/BANNON_v150.html';
  const f = path.join(REPO, p); if (!f.startsWith(REPO) || !fs.existsSync(f) || fs.statSync(f).isDirectory()){ r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(PORT);
(async () => {
  const exe = fs.existsSync('/opt/pw-browsers/chromium-1243/chrome-linux/chrome') ? '/opt/pw-browsers/chromium-1243/chrome-linux/chrome' : undefined;
  const browser = await chromium.launch({ executablePath: exe, args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
  const errs = [], logs = []; page.on('pageerror', e => errs.push(String(e.message).slice(0, 160)));
  page.on('console', m => { const t = m.text(); if (/REF/.test(t)) logs.push(t.slice(0, 200)); });
  await page.route('**/*', r => { const u = r.request().url(); return (u.startsWith('http://127.0.0.1:' + PORT) || u.startsWith('data:') || u.startsWith('blob:')) ? r.continue() : r.abort(); });
  await page.addInitScript(() => { window.BANNON_PERF_TIER = 1; window.__SEQ_SKIP_ALL = true;
    window.__SS = { F: new Function('return typeof fighters!=="undefined"?fighters:null'), GS: new Function('return typeof gameState!=="undefined"?gameState:null') }; });
  await page.goto(`http://127.0.0.1:${PORT}/BANNON_v150.html`, { waitUntil: 'commit', timeout: 0 });
  for (let i = 0; i < 240; i++){ if (await page.evaluate(() => { try{ return window.__SS.GS(); }catch(e){ return null; } }) === 'menu') break; await sleep(500); }
  await sleep(2500);
  await page.evaluate(() => { window.MATCH_SETUP = { p1Name: 'BANNON', p2Name: 'VIPER', p1Control: 'CPU', p2Control: 'CPU' }; startFight(); });
  for (let i = 0; i < 120; i++){ const ok = await page.evaluate(() => { const F = window.__SS.F() || []; return F.length >= 2 && F[0].model && F[1].model && !F[0]._modelInFlight && !F[1]._modelInFlight; }); if (ok) break; await sleep(500); }
  await page.evaluate(() => { try{ window.BANNON_WALKOUT && window.BANNON_WALKOUT.skip && window.BANNON_WALKOUT.skip(); }catch(e){} });
  await sleep(6000);
  const res = [];
  for (let k = 0; k < 3; k++){
    const m = await page.evaluate(() => {
      const R = window.BANNON_REF && window.BANNON_REF.state; if (!R || !R.g) return { ref: 'NONE' };
      const g = R.g; let skinned = 0, bones = {}; const V = new THREE.Vector3(), W = new THREE.Vector3();
      g.traverse(o => { if (o.isSkinnedMesh) skinned++; if (o.isBone) bones[o.name] = o; });
      function dir(a, b){ if (!bones[a] || !bones[b]) return null; bones[a].getWorldPosition(V); bones[b].getWorldPosition(W); W.sub(V).normalize(); return +W.y.toFixed(3); }
      const out = { glb: g.userData._scale2kRef || 'procedural', skinned, nBones: Object.keys(bones).length, x: +R.x.toFixed(2), z: +R.z.toFixed(2),
        armL: dir('J_Shoulder_L', 'J_Wrist_L') ?? dir('LeftArm', 'LeftHand'), armR: dir('J_Shoulder_R', 'J_Wrist_R') ?? dir('RightArm', 'RightHand'),
        anim: g.userData._refAnim || null };
      if (!window.__refCam){ window.__refCam = 1; (function t(){ try{ const S = window.BANNON_REF.state;
        window.__camShot = { px: S.x + 1.8, py: 1.35, pz: S.z + 1.8, lx: S.x, ly: 0.95, lz: S.z, w: 1, speed: 40 }; }catch(e){} requestAnimationFrame(t); })(); }
      out.posed = (R.rig && R.rig.posed) || 0; out.poseErr = R.rig ? (R.rig.err || 0) + (R.rig.lastErr ? ' ' + R.rig.lastErr : '') : null;
      // crowd: how many fan materials carry a texture
      const cg = scene.getObjectByName('BANNON_CROWD_2K_REAL') || scene.getObjectByName('BANNON_CROWD_2K'); let cm = 0, ct = 0;
      if (cg) cg.traverse(o => { if (o.isMesh){ (Array.isArray(o.material) ? o.material : [o.material]).forEach(mt => { cm++; if (mt && mt.map) ct++; }); } });
      // every skinned body within 1.5 m of the ref: is there more than one referee standing here?
      const near = []; const wp = new THREE.Vector3();
      scene.traverse(o => { if (!o.isSkinnedMesh || !/Body/i.test(o.name)) return; o.getWorldPosition(wp);
        let top = o; while (top.parent && top.parent !== scene) top = top.parent;
        const inRef = (function(){ let q = o; while (q){ if (q === g) return true; q = q.parent; } return false; })();
        if (Math.hypot(wp.x - R.x, wp.z - R.z) < 1.5) near.push({ name: o.name, top: top.name || top.type, inRef, mapImg: !!(o.material && o.material.map && o.material.map.image && o.material.map.image.width === 64) }); });
      out.nearBodies = near.slice(0, 6);
      out.crowd = cg ? { group: cg.name, visible: cg.visible, materials: cm, textured: ct } : 'none';
      // which bone objects does the SKIN actually use? (a name lookup can find a different object)
      const named = [], skel = new Set(); g.traverse(o => { if (o.isBone && o.name === 'J_Shoulder_L') named.push(o.uuid);
        if (o.isSkinnedMesh) o.skeleton.bones.forEach(x => { if (x.name === 'J_Shoulder_L') skel.add(x.uuid); }); });
      out.shoulderObjs = { byName: named.length, inSkins: skel.size, same: named.length === 1 && skel.has(named[0]) };
      // where the SKINNED SURFACE is: the lowest+widest vertex extent of the body mesh, relative to the group
      let body = null; g.traverse(o => { if (o.isSkinnedMesh && /Body/.test(o.name)) body = o; });
      if (body){ const pos = body.geometry.attributes.position, v = new THREE.Vector3(); let maxLat = 0; const gp = new THREE.Vector3(); g.getWorldPosition(gp);
        const fx = Math.sin(R.yaw), fz = Math.cos(R.yaw);
        for (let i = 0; i < pos.count; i += 7){ v.fromBufferAttribute(pos, i); body.boneTransform(i, v); body.localToWorld(v);
          const lat = Math.abs((v.x - gp.x) * fz - (v.z - gp.z) * fx); if (lat > maxLat) maxLat = lat; }
        out.bodyHalfWidth = +maxLat.toFixed(3); }
      return out; });
    await sleep(1500);
    if (process.argv.includes('--clean')) await page.evaluate(() => { (window.__SS.F() || []).forEach(f => { if (f.model) f.model.visible = false; }); });
    if (process.argv.includes('--ab') && k === 2) await page.evaluate(() => { window.REF_POSE = false; const G = window.BANNON_REF.state.rig; if (G) G.names.forEach(n => G.B[n].quaternion.copy(G.bind[n])); });
    const file = `ref_${TAG}_${k}.png`; await page.screenshot({ path: path.join(OUT, file), timeout: 120000 });
    m.file = file; res.push(m); console.log(JSON.stringify(m));
    await sleep(2000);
  }
  fs.writeFileSync(path.join(OUT, `ref_${TAG}.json`), JSON.stringify({ res, logs, pageErrors: [...new Set(errs)] }, null, 1));
  console.log('logs', logs.slice(0, 5), 'errors', [...new Set(errs)].length);
  await browser.close(); srv.close();
})();
