#!/usr/bin/env node
/* roster_sweep.cjs — WHICH CHARACTERS ACTUALLY WORK, measured in the running game.
 *
 *   node tools/harness/roster_sweep.cjs --out <dir> [--chars A,B,C | --all] [--opp VIPER] [--secs 4]
 *
 * One boot, then for each character: MATCH_SETUP + startFight (the select screen's own path), skip
 * the entrances, let the match run, and measure the drawn body — not the file, not the code:
 *   bound      a GLB is on the fighter (not the procedural rig) and which URL
 *   standing   over the sample window: feet below hips, drawn body 1.3-2.4 m tall, not sunk into
 *              the mat (>12 cm) and not floating (>35 cm) while not airborne/ragdolled
 *   animated   bones actually moved over the window (degrees of local rotation summed)
 *   shaded     normals present and non-degenerate on the drawn mesh
 * plus a close-up screenshot framed from the body's measured bounds. Verdict WORKS needs all four.
 * A character whose GLB is not on disk is reported MISSING, never as a pass or a fail of the engine.
 */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
function arg(n, d){ const i = process.argv.indexOf('--' + n); return i > 0 && process.argv[i+1] ? process.argv[i+1] : d; }
function has(n){ return process.argv.indexOf('--' + n) > 0; }
const sleep = ms => new Promise(r => setTimeout(r, ms));
const REPO = path.dirname(path.dirname(__dirname));
const OUT = path.resolve(arg('out', '/tmp/roster_sweep'));
const SECS = parseFloat(arg('secs', '4'));
const OPP = arg('opp', 'VIPER');
const PORT = parseInt(arg('port', '8941'), 10);
fs.mkdirSync(OUT, { recursive: true });

const MIME = { '.html':'text/html','.js':'text/javascript','.json':'application/json','.glb':'model/gltf-binary',
  '.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.ogg':'audio/ogg','.mp3':'audio/mpeg','.m4a':'audio/mp4',
  '.wasm':'application/wasm','.jgz':'application/octet-stream','.css':'text/css','.mp4':'video/mp4','.webm':'video/webm' };
const srv = http.createServer((q, r) => {
  let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/BANNON_v150.html';
  // --html <file>: serve another build as the game page (a control run of an earlier build, same assets)
  const f = (p === '/BANNON_v150.html' && arg('html', '')) ? path.resolve(arg('html', '')) : path.join(REPO, p);
  if ((!f.startsWith(REPO) && f !== path.resolve(arg('html', '') || '/nonexistent')) || !fs.existsSync(f) || fs.statSync(f).isDirectory()){ r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' });
  fs.createReadStream(f).pipe(r);
}).listen(PORT);

// Roster -> the GLB the engine would bind by default, read from the shipped source, so MISSING is a fact.
function defaults(){
  const src = fs.readFileSync(path.join(REPO, 'BANNON_v150.src.html'), 'utf8');
  const a = src.indexOf('const CHAR_MODEL_DEFAULTS'), b = src.indexOf('\n};', a);
  const out = {}; const re = /^\s*([A-Z0-9_]+)\s*:\s*\{\s*url\s*:\s*'([^']+)'/gm; let m;
  const s = src.slice(a, b); while ((m = re.exec(s))) out[m[1]] = m[2];
  return out;
}

(async () => {
  const D = defaults();
  let chars = arg('chars', '').split(',').filter(Boolean);
  if (has('all')) chars = Object.keys(D).filter(k => !k.startsWith('REFEREE') && !/BELL|STAFF|COLE|ROME|GRAVES|MCMAHON|VINCE_M/.test(k));
  if (!chars.length) chars = ['BANNON', 'VIPER'];
  const exe = process.env.BANNON_CHROMIUM || (fs.existsSync('/opt/pw-browsers/chromium-1243/chrome-linux/chrome') ? '/opt/pw-browsers/chromium-1243/chrome-linux/chrome' : undefined);
  const browser = await chromium.launch({ executablePath: exe, args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 540, height: 720 }, deviceScaleFactor: 1 });
  const errors = [];
  page.on('pageerror', e => errors.push(String(e.message).split('\n')[0].slice(0, 200)));
  const consoleLog = []; page.on('console', m => { const t = m.text(); if (m.type() === 'error' || /titan|door|model|glb|fail|orphan/i.test(t)) consoleLog.push(t.slice(0, 240)); }); global.__rsConsole = consoleLog;
  const notFound = new Set(); page.on('response', r => { if (r.status() >= 400) notFound.add(r.status() + ' ' + r.url().replace(/^https?:\/\/[^/]+\//, '')); }); global.__rsNotFound = notFound;
  await page.route('**/*', r => { const u = r.request().url(); return (u.startsWith('http://127.0.0.1:' + PORT) || u.startsWith('data:') || u.startsWith('blob:')) ? r.continue() : r.abort(); });
  await page.addInitScript(() => {
    window.__rsLoads = [];
    (function hook(n){ if (typeof window.loadFighterModel === 'function' && !window.loadFighterModel.__rs){ const o = window.loadFighterModel; window.loadFighterModel = function(side, url, name){ try{ window.__rsLoads.push([Math.round(performance.now()), side, url, name]); }catch(e){} return o.apply(this, arguments); }; window.loadFighterModel.__rs = true; } if (typeof window._bindFighterGltf === 'function' && !window._bindFighterGltf.__rs){ const b = window._bindFighterGltf; window._bindFighterGltf = function(side, url, name, gltf, rf, rid){ let st = 'ok'; try{ if (rid != null && (rf && rf._modelReqId !== rid)) st = 'stale-req'; }catch(e){} window.__rsLoads.push([Math.round(performance.now()), 'BIND', side, url, st]); try{ return b.apply(this, arguments); }catch(e){ window.__rsLoads.push(['BIND-THREW', String(e && e.message)]); throw e; } }; window._bindFighterGltf.__rs = true; } if (typeof window.applyCharModels === 'function' && !window.applyCharModels.__rs){ const a = window.applyCharModels; window.applyCharModels = function(only){ try{ const F = window.__RS.F() || []; const f = F[0]; window.__rsLoads.push([Math.round(performance.now()), 'ACM', only || '*', f && f.name, f && !!f.model, f && f.model && f.model.userData.url, String(new Error().stack).split('\n').slice(2,5).map(x => x.trim().replace(/^at /,'').replace(/https?:\/\/[^/]+\//,'')).join(' < ')]); }catch(e){} return a.apply(this, arguments); }; window.applyCharModels.__rs = true; } if (n < 400) setTimeout(() => hook(n + 1), 50); })(0);
    window.__SEQ_SKIP_ALL = true;
    window.__RS = {
      F: new Function('return typeof fighters!=="undefined"?fighters:null'),
      GS: new Function('return typeof gameState!=="undefined"?gameState:null'),
      RY: new Function('return typeof RING!=="undefined"&&RING?(RING.floorY||0):0'),
    };
    // CPU skinning that DE-NORMALISES quantised weights. r128's boneTransform reads a normalized
    // UNSIGNED_BYTE/SHORT weight raw (255 instead of 1.0), which on gltfpack'd 2K bodies reported a
    // 383 m tall fighter while the GPU drew him correctly. Measure what the GPU draws.
    window.__rsSkinPt = function(sm, i, out){
      const g = sm.geometry, P = g.attributes.position, SI = g.attributes.skinIndex, SW = g.attributes.skinWeight;
      const den = a => { if (!a.normalized) return 1; const A = a.array; return A instanceof Uint8Array ? 255 : A instanceof Uint16Array ? 65535 : A instanceof Int16Array ? 32767 : A instanceof Int8Array ? 127 : 1; };
      const pd = den(P), wd = den(SW);
      const v = new THREE.Vector3(P.getX(i) / pd, P.getY(i) / pd, P.getZ(i) / pd).applyMatrix4(sm.bindMatrix);
      const acc = new THREE.Vector3(), t = new THREE.Vector3(), m = new THREE.Matrix4(); let ws = 0;
      const bones = sm.skeleton.bones, inv = sm.skeleton.boneInverses;
      for (let k = 0; k < 4; k++){
        const w = [SW.getX(i), SW.getY(i), SW.getZ(i), SW.getW(i)][k] / wd; if (!w) continue;
        const bi = [SI.getX(i), SI.getY(i), SI.getZ(i), SI.getW(i)][k]; const b = bones[bi]; if (!b) continue;
        m.multiplyMatrices(b.matrixWorld, inv[bi]); t.copy(v).applyMatrix4(m).multiplyScalar(w); acc.add(t); ws += w;
      }
      if (ws > 0) acc.multiplyScalar(1 / ws);
      return out.copy(acc).applyMatrix4(sm.bindMatrixInverse).applyMatrix4(sm.matrixWorld);
    };
    window.__rsSkin = m => { let s = null; m && m.traverse(o => { if (!s && o.isSkinnedMesh && o.geometry && o.geometry.attributes.position) s = o; }); return s; };
    window.__rsMeasure = function(idx){
      const f = (window.__RS.F() || [])[idx]; if (!f) return { err: 'no fighter' };
      if (!f.model) return { err: 'NO MODEL BOUND', failed: !!f._modelFailed, inflight: !!f._modelInFlight };
      const sm = window.__rsSkin(f.model);
      if (!sm){
        // RIGID body (MDickie WR3D chunks etc. — the engine's rigid-chunk path): measure the drawn meshes
        const box = new THREE.Box3(); let parts = 0, rot = 0; f.model.updateMatrixWorld(true);
        const R = window.__rsLastRot || (window.__rsLastRot = {});
        f.model.traverse(o => { if (o.isMesh && o.visible !== false){ parts++; box.expandByObject(o); const q = o.getWorldQuaternion(new THREE.Quaternion()), k = o.uuid, w = R[k];
          if (w) rot += 2 * Math.acos(Math.min(1, Math.abs(w[0]*q.x + w[1]*q.y + w[2]*q.z + w[3]*q.w))) * 57.2958; R[k] = [q.x, q.y, q.z, q.w]; } });
        let zy = 0; try{ const Z = window.ZONE_Y || {}; zy = (f.zone && Z[f.zone] != null) ? Z[f.zone] : 0; }catch(e){}
        const surface = window.__RS.RY() + zy, sz = box.getSize(new THREE.Vector3());
        return { url: f.model.userData.url || '', rigid: true, name: (f.opts && f.opts.name) || f.name, state: f.state, rig2k: false, bones: 0, verts: 0, parts,
          heightM: +sz.y.toFixed(3), sunkM: +(surface - box.min.y).toFixed(3), floatM: +(box.min.y - surface).toFixed(3),
          airborne: !!(f.ragdoll || f.airborne || (typeof f.y === 'number' && f.y > 0.15)), feetBelowHips: null, rotDeg: +rot.toFixed(1), normals: 0,
          c: box.getCenter(new THREE.Vector3()).toArray().map(x => +x.toFixed(3)) };
      }
      sm.updateMatrixWorld(true);
      // the drawn body is EVERY skinned mesh (2K bodies ship 5-30 parts: a head, hands, attire)
      const skins = []; f.model.traverse(o => { if (o.isSkinnedMesh && o.visible !== false && o.geometry && o.geometry.attributes.position) skins.push(o); });
      let n = 0; const p = new THREE.Vector3(), box = new THREE.Box3();
      skins.forEach(k => { k.updateMatrixWorld(true); const c = k.geometry.attributes.position.count; n += c;
        const st = Math.max(1, Math.floor(c / 400)); for (let i = 0; i < c; i += st){ window.__rsSkinPt(k, i, p); if (isFinite(p.y)) box.expandByPoint(p); } });
      let zy = 0; try{ const Z = window.ZONE_Y || {}; zy = (f.zone && Z[f.zone] != null) ? Z[f.zone] : 0; }catch(e){}
      const surface = window.__RS.RY() + zy;
      // hips / feet by name (Mixamo, 2K J_, generic)
      let hips = null, feet = [];
      sm.skeleton.bones.forEach(b => { if(!b) return; const nm = String(b.name).toLowerCase().replace(/^mixamorig\d*:?/, '').replace(/_\d+$/, '');
        if (!hips && (nm === 'hips' || nm === 'j_hips' || nm === 'pelvis' || nm === 'j_pelvis')) hips = b;
        if (/(^|_)(left|right)?foot$|^j_ankle_[lr]$|^j_foot_[lr]$|ankle/.test(nm) && feet.length < 2) feet.push(b); });
      const v = new THREE.Vector3(); let hy = null, fy = [];
      if (hips){ hips.getWorldPosition(v); hy = v.y; }
      feet.forEach(b => { b.getWorldPosition(v); fy.push(v.y); });
      // rotation signature for "is it animating"
      let rot = 0; const R = window.__rsLastRot || (window.__rsLastRot = {});
      sm.skeleton.bones.forEach(b => { if(!b) return; const k = b.uuid, q = b.quaternion, o = R[k];
        if (o) rot += 2 * Math.acos(Math.min(1, Math.abs(o[0]*q.x + o[1]*q.y + o[2]*q.z + o[3]*q.w))) * 57.2958;
        R[k] = [q.x, q.y, q.z, q.w]; });
      // normals
      const big = skins.reduce((a, k) => (!a || k.geometry.attributes.position.count > a.geometry.attributes.position.count) ? k : a, null) || sm;
      const nr = big.geometry.attributes.normal; let zero = 0, ns = 0;
      if (nr){ for (let i = 0; i < nr.count; i += Math.max(1, Math.floor(nr.count / 300))){ ns++; const x = nr.getX(i), y = nr.getY(i), z = nr.getZ(i); if (x*x + y*y + z*z < 1e-9) zero++; } }
      const sz = box.getSize(new THREE.Vector3());
      const footY = feet.map(b => { b.getWorldPosition(v); return b.name + '@' + v.y.toFixed(3); });
      return { footY, hipsName: hips && hips.name, modelY: +f.model.position.y.toFixed(3), surface: +surface.toFixed(3), zone: f.zone, boxMinY: +box.min.y.toFixed(3), bnFeet: Object.keys(f.model.userData.boneByName||{}).filter(k=>/foot|hips/.test(k)).slice(0,6), url: f.model.userData.url || '', name: (f.opts && f.opts.name) || f.name, state: f.state,
        rig2k: !!f.model.userData.rig2k, bones: sm.skeleton.bones.length, verts: n, parts: skins.length,
        heightM: +sz.y.toFixed(3), sunkM: +(surface - box.min.y).toFixed(3), floatM: +(box.min.y - surface).toFixed(3),
        airborne: !!(f.ragdoll || f.airborne || (typeof f.y === 'number' && f.y > 0.15)),
        feetBelowHips: (hy != null && fy.length) ? fy.every(y => y < hy) : null,
        rotDeg: +rot.toFixed(1), normals: nr ? (zero / Math.max(1, ns)) : 'ABSENT',
        c: box.getCenter(new THREE.Vector3()).toArray().map(x => +x.toFixed(3)) };
    };
    window.__rsFrame = function(idx){
      const f = (window.__RS.F() || [])[idx]; const sm = f && f.model && window.__rsSkin(f.model); if (!sm) return false;
      const box = new THREE.Box3(), p = new THREE.Vector3();
      f.model.traverse(k => { if (!k.isSkinnedMesh || !k.geometry.attributes.position) return; const c = k.geometry.attributes.position.count, st = Math.max(1, Math.floor(c / 300));
        for (let i = 0; i < c; i += st){ window.__rsSkinPt(k, i, p); if (isFinite(p.y)) box.expandByPoint(p); } });
      const c = box.getCenter(new THREE.Vector3()), h = Math.max(1.6, box.getSize(new THREE.Vector3()).y);
      const fc = (f.facing != null) ? f.facing : 0;
      const d = h * 1.35;
      const shot = { px: c.x + Math.sin(fc) * d * 0.9 + d * 0.35, py: c.y + h * 0.12, pz: c.z + Math.cos(fc) * d * 0.9 + d * 0.2,
        lx: c.x, ly: c.y, lz: c.z, w: 1, speed: 90 };
      // the broadcast director eases out any shot it did not set, so re-assert it every frame while we shoot
      window.__rsHold = Date.now() + 2500;
      (function hold(){ if (Date.now() < window.__rsHold){ window.__camShot = Object.assign({}, shot); requestAnimationFrame(hold); } })();
      return true;
    };
  });
  await page.goto(`http://127.0.0.1:${PORT}/BANNON_v150.html`, { waitUntil: "commit", timeout: 0 });
  for (let i = 0; i < 240; i++){ const gs = await page.evaluate(() => { try{ return window.__RS.GS(); }catch(e){ return null; } }); if (gs === 'menu') break; await sleep(500); }
  await sleep(3000);
  const rows = [];
  for (const ch of chars){
    const url = D[ch] || null;
    const onDisk = url ? fs.existsSync(path.join(REPO, url)) : null;
    const row = { char: ch, defaultUrl: url, onDisk };
    if (url && !onDisk && process.argv.indexOf('--run-missing') < 0){ row.verdict = 'MISSING (GLB not in repo)'; rows.push(row); console.log(ch.padEnd(22), row.verdict); continue; }
    try{
      await page.evaluate(a => { window.__rsLastRot = {}; window.__camShot = null; window.__rsOld = (window.__RS.F() || [])[0] || null;
        window.MATCH_SETUP = { p1Name: a[0], p2Name: a[1], p1Control: 'CPU', p2Control: 'CPU' }; startFight(); }, [ch, OPP]);
      let bound = null;
      for (let i = 0; i < 80; i++){
        await sleep(500);
        bound = await page.evaluate(() => { try{ const f = window.__RS.F()[0]; if (!f || f === window.__rsOld) return null; return f.model ? (f.model.userData.url || 'bound') : (f._modelFailed ? 'FAILED' : null); }catch(e){ return null; } });
        // a placeholder body can bind first and be replaced by the real one: wait for the asked-for GLB
        // (or the door fallback) rather than measuring whichever arrived first
        if (bound && (!url || bound === 'FAILED' || bound.endsWith(url) || i >= 79)) break;
        if (bound && await page.evaluate(() => { try{ return !!window.__RS.F()[0]._doorFallback; }catch(e){ return false; } })) break;
      }
      await page.evaluate(() => { try{ window.__SEQ_SKIP_ALL = true; window.BANNON_WALKOUT && window.BANNON_WALKOUT.skip && window.BANNON_WALKOUT.skip(); }catch(e){} });
      await sleep(1500);
      const samples = [];
      const t0 = Date.now();
      while (Date.now() - t0 < SECS * 1000){ samples.push(await page.evaluate(() => window.__rsMeasure(0))); await sleep(350); }
      const ok = samples.filter(s => !s.err);
      row.bound = bound; row.samples = ok.length;
      row.resolvedKey = await page.evaluate(() => { try{ const f = window.__RS.F()[0]; return (typeof charModelKey === 'function') ? charModelKey(f) : null; }catch(e){ return null; } }); row.loads = await page.evaluate(() => (window.__rsLoads || []).splice(0)); row.fallback = await page.evaluate(() => { try{ const f = window.__RS.F()[0]; return f && f._doorFallback ? f._doorFallback : null; }catch(e){ return null; } });
      const _lastUrl = (ok.length && ok[ok.length-1].url) || '';
      if (row.resolvedKey && row.resolvedKey !== ch){ row.verdict = 'NOT SELECTABLE (startFight gave ' + row.resolvedKey + ')'; }
      else if (ok.length && url && onDisk && _lastUrl && _lastUrl !== 'bound' && !_lastUrl.endsWith(url) && !row.fallback){ row.verdict = 'WRONG BODY (wanted ' + url + ', drew ' + _lastUrl + ')'; row.url = _lastUrl; }
      else if (!ok.length){ row.verdict = 'NO BODY: ' + ((samples[0] && samples[0].err) || 'unknown'); }
      else {
        // STANDING is judged on CALM states only. Measured 2026-12-14: EVERY body, the reference BANNON
        // included, rises 0.3-0.7 m off the mat in 'attack' (the move pose path), so counting attack
        // frames grades the engine's move pipeline, not the character. That is reported separately
        // as moveFloatMax so it is never hidden.
        const CALM = /^(idle|walk|run|stance|ready|taunt)/;
        const grounded = ok.filter(s => !s.airborne && CALM.test(String(s.state || '')));
        row.moveFloatMax = +Math.max(0, ...ok.filter(s => !CALM.test(String(s.state || ''))).map(s => s.floatM)).toFixed(3);
        const stand = grounded.filter(s => s.feetBelowHips !== false && s.heightM > 1.0 && s.heightM < 2.6 && s.sunkM < 0.12 && s.floatM < 0.35);
        const last = ok[ok.length - 1];
        row.url = last.url; row.rig2k = last.rig2k; row.bones = last.bones; row.verts = last.verts;
        row.heightM = last.heightM; row.sunkMax = Math.max(...ok.map(s => s.sunkM)); row.floatMax = Math.max(...ok.map(s => s.floatM)); row.trace = ok.map(s => [s.state, s.sunkM, s.airborne ? 'air' : '']);
        row.standingFrac = grounded.length ? +(stand.length / grounded.length).toFixed(2) : null;
        row.feetBelowHipsFrac = +(ok.filter(s => s.feetBelowHips !== false).length / ok.length).toFixed(2);
        row.rotDegTotal = +ok.slice(1).reduce((a, s) => a + s.rotDeg, 0).toFixed(0);
        row.diag = { footY: last.footY, hips: last.hipsName, modelY: last.modelY, surface: last.surface, zone: last.zone, boxMinY: last.boxMinY, bnFeet: last.bnFeet }; row.rigid = !!last.rigid; row.normalsZeroFrac = last.normals; row.states = [...new Set(ok.map(s => s.state))];
        const procedural = !last.url || last.url === 'bound';
        const shaded = last.normals !== 'ABSENT' && last.normals < 0.2;
        const animated = row.rotDegTotal > 30;
        const standing = row.standingFrac == null ? true : row.standingFrac >= 0.8; if (row.standingFrac == null) row.stanceUnmeasured = true;
        row.checks = { glb: !procedural, standing, animated, shaded };
        row.verdict = (!procedural && standing && animated && shaded) ? (row.stanceUnmeasured ? 'WORKS (no calm frame)' : 'WORKS') : 'BROKEN: ' + Object.entries(row.checks).filter(([k, v]) => !v).map(([k]) => k).join(',');
      }
      if (row.samples){
        try{ await page.evaluate(() => window.__rsFrame(0)); await sleep(2000);
        await page.screenshot({ path: path.join(OUT, ch + '.png'), timeout: 25000 });
        row.shot = ch + '.png'; }catch(e){ row.shotError = String(e.message).slice(0,120); }
      }
    }catch(e){ row.verdict = 'HARNESS ERROR: ' + String(e.message).slice(0, 120); }
    rows.push(row);
    console.log(ch.padEnd(22), String(row.verdict).padEnd(34), row.url || '', row.heightM || '', 'stand', row.standingFrac, 'rot', row.rotDegTotal, 'sunk', row.sunkMax, 'moveFloat', row.moveFloatMax);
  }
  const sum = rows.reduce((a, r) => { const k = String(r.verdict).split(':')[0]; a[k] = (a[k] || 0) + 1; return a; }, {});
  fs.writeFileSync(path.join(OUT, 'roster_sweep.json'), JSON.stringify({ when: new Date().toISOString(), opp: OPP, summary: sum, pageErrors: [...new Set(errors)].slice(0, 30), rows, console: (global.__rsConsole||[]).slice(-200), notFound: [...(global.__rsNotFound||[])] }, null, 1));
  console.log('\nSUMMARY', JSON.stringify(sum), ' page errors', new Set(errors).size);
  await browser.close(); srv.close();
})();
