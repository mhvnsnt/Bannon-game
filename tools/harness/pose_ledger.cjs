#!/usr/bin/env node
/* pose_ledger.cjs — WHO WRITES THE VISIBLE SKELETON, AND DOES THE ANIMATION EVER REACH IT?
 *
 *   node tools/harness/pose_ledger.cjs             # boot -> menu -> select -> match, drive idle/walk/strike/grapple
 *   node tools/harness/pose_ledger.cjs --json
 *   node tools/harness/pose_ledger.cjs --secs 8    # seconds per driven motion class
 *
 * WHY THIS AND NOT THE PIPELINE THAT WAS DESCRIBED TO ME.
 * The brief named RigAnalyzer -> CharacterRuntime -> PoseBuffer/AnimationClipAdapter -> PoseBlender ->
 * Inertializer -> PhysicsAnimationBridge. MEASURED FIRST: six of those seven identifiers appear
 * ZERO times anywhere in this repository, and the seventh is a two-line cross-fade patch. Building
 * an autopsy against a pipeline that does not exist would have produced a confident report about
 * fiction. OWNER LAW: derive from the data. So the layers here are the ones the CODE actually has,
 * and the writer of every bone is identified by its SOURCE LINE, not by a name I chose.
 *
 * THE REAL PIPELINE, read out of updateFighterModel:
 *   1. PROCEDURAL RETARGET  every mapped bone is slerped 30-40% per frame toward an aim computed
 *                           from the PROCEDURAL rig's joint positions (worldJoint(from)->worldJoint(to)).
 *   2. ARM LEASH            arms pulled part-way back to rest when no clip owns them.
 *   3. CLIP BLOCK           mocap replaces the aim, but ONLY on the bones that clip drives.
 *   4. SECONDARY MOTION     soft/cloth/hair bones.
 *   5. FOOT IK, GRIP IK     contact solvers, after the pose.
 *
 * WHAT IS MEASURED, three questions, each with a number:
 *
 *   A. AUTHORITY CENSUS — of the bones that make up the visible body, how many are driven by the
 *      CLIP this frame and how many are chasing the procedural rig? If the answer is "mostly
 *      procedural", then the body is a puppet of the procedural skeleton BY CONSTRUCTION and no
 *      amount of better mocap can change what it looks like. Read off the engine's own
 *      `userData.__driven` stamp, not inferred.
 *
 *   B. THE LAG — the retarget writes `bone.quaternion.slerp(aim, 0.3..0.4)`. That is a first-order
 *      filter with NO dt term, so the bone reaches only a third of the way to its own target each
 *      frame and how fast it converges depends on the FRAME RATE. This measures the angle between
 *      where the bone IS and where its own aim says it should be, in degrees, per bone per frame.
 *      A body permanently tens of degrees behind its own target is a body that reads as rubber.
 *
 *   C. THE WRITE LEDGER — every write to a visible bone's rotation is counted and attributed to the
 *      SOURCE LINE that made it, via the stack. Two different lines writing the same bone in the
 *      same frame is two authorities fighting, which is the single-final-authority question asked
 *      concretely instead of architecturally.
 *
 * FRAME-RATE DEPENDENCE IS TESTED, NOT ASSUMED: the same drive runs with the rasteriser stubbed
 * (fast) and live (slow). If the lag moves with the frame rate, the missing dt is proven rather
 * than argued from reading the line.
 */
const { chromium } = require('playwright');
const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = path.dirname(path.dirname(__dirname));
const OUT = path.join(ROOT, 'dist', 'playtest');
const MIME = { '.html':'text/html','.js':'text/javascript','.json':'application/json','.glb':'model/gltf-binary',
  '.fbx':'application/octet-stream','.bin':'application/octet-stream','.png':'image/png','.jpg':'image/jpeg',
  '.jpeg':'image/jpeg','.webp':'image/webp','.mp3':'audio/mpeg','.wav':'audio/wav','.ogg':'audio/ogg',
  '.css':'text/css','.svg':'image/svg+xml','.gltf':'model/gltf+json','.jgz':'application/octet-stream' };

const arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i > 0 && process.argv[i+1] ? process.argv[i+1] : d; };
const has = n => process.argv.indexOf('--' + n) > 0;
const sleep = ms => new Promise(r => setTimeout(r, ms));

function serve(port){
  const srv = http.createServer((req, res) => {
    let p = decodeURIComponent(req.url.split('?')[0]); if (p === '/') p = '/BANNON_v150.html';
    const f = path.join(ROOT, p);
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()){ res.writeHead(404); return res.end('no'); }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(f).toLowerCase()] || 'application/octet-stream',
                         'Access-Control-Allow-Origin':'*', 'Cache-Control':'no-cache' });
    fs.createReadStream(f).pipe(res);
  });
  return new Promise(r => srv.listen(port, () => r(srv)));
}

function PROBE(){
  // A/B IN THE SAME BUILD (CLAUDE.md law: never compare to a number from a past session).
  if (window.__PL_NOSTATECLIP) window.STATE_CLIP = false;
  window.__PL = {
    on: false, frame: 0, bucket: 'idle', pixels: true,
    // per bucket: { frames, lagSum, lagN, lagMax, clipBones, procBones, boneFrames, writes:{line:n}, multi:n }
    b: {}, wired: false, bones: 0, errs: [], fps: {}
  };
  const PL = window.__PL;
  function lex(n){ try{ return new Function('return typeof '+n+'!=="undefined"?'+n+':null')(); }catch(e){ return null; } }
  const B = () => { const k = PL.bucket + '/' + (PL.state || '?');
    return PL.b[k] || (PL.b[k] = { frames:0, lagSum:0, lagN:0, lagMax:0, lagLimbSum:0, lagLimbN:0,
      lagClipSum:0, lagClipN:0, lagProcSum:0, lagProcN:0,
      clip:0, proc:0, boneFrames:0, allClip:0, allTot:0, writes:{}, multi:0, multiBones:{}, rafMs:0, rafN:0,
      flipFrames:0, flips:0, flipBones:{}, restSnaps:0, restSnapBones:{},
      final:{}, finalN:0, finalBones:{}, zig:0, zigBones:{}, dp0:null, dp1:null }); };
  // ---- E. WHO HAS THE LAST WORD. A bone written by three systems in one frame shows only the LAST
  // write. Counting writers says how crowded a bone is; this says which system the player is actually
  // LOOKING at, per bone, per frame. Keyed by SOURCE LINE only: one call like
  // `q.copy(rest).multiply(rq)` fires the change callback twice from the same line at two columns, and
  // keying by line:column counted that single write as two authorities fighting (it inflated the
  // 2K twist bones into the most "contested" bones in the body — an instrument artifact).
  PL.lastW = {};
  PL.lineOf = function(key){ return String(key).split(':')[0]; };

  PL.setPixels = function(on){
    PL.pixels = !!on;
    try{ const R = lex('renderer'), C = lex('composer');
      [R, C].forEach(function(o){ if (!o || !o.render) return;
        if (on){ if (o.render.__stub && o.render.__orig) o.render = o.render.__orig; }
        else if (!o.render.__stub){ const orig = o.render.bind(o);
          const w = function(){}; w.__stub = 1; w.__orig = orig; o.render = w; } });
    }catch(e){}
  };

  // ---- B. THE LAG. The engine hands us the aim it is about to slerp toward. The angle between the
  // bone's CURRENT rotation and that aim is exactly how far behind its own target the visible bone
  // is sitting at the moment of the write.
  window.__PL_AIM = function(bone, aim, isLimb, f){
    if (!PL.on) return;
    try{
      var d = Math.abs(bone.quaternion.dot(aim));
      if (d > 1) d = 1;
      var deg = 2 * Math.acos(d) * 180 / Math.PI;    // full angle between the two orientations
      var b = B();
      b.lagSum += deg; b.lagN++; if (deg > b.lagMax) b.lagMax = deg;
      if (isLimb){ b.lagLimbSum += deg; b.lagLimbN++; }
      // SPLIT BY OWNERSHIP. The retarget runs for EVERY mapped bone, including ones the clip block
      // is about to overwrite outright a few lines later — so a rising overall lag can just mean the
      // clip is moving the aim faster on bones whose lag no longer matters. Separating them stops a
      // clip working from reading as a regression.
      var drv = (f && f.model && f.model.userData.__driven) || null;
      var owned = !!(drv && (drv[bone.uuid] || 0) > 0.5);
      if (owned){ b.lagClipSum += deg; b.lagClipN++; } else { b.lagProcSum += deg; b.lagProcN++; }
    }catch(e){ if (PL.errs.length < 6) PL.errs.push('aim:' + String(e && e.message).slice(0,90)); }
  };

  // ---- C. THE WRITE LEDGER. three.js Quaternion carries a change callback (Object3D itself uses it
  // to flag a matrix update), so chaining it counts EVERY write to a bone's rotation with no polling
  // and no guesswork about who calls what. The writer is identified by the SOURCE LINE off the stack
  // — this game is one HTML file, so a line number IS an identity, and it cannot be wrong the way a
  // hand-written list of "layers" can be.
  function wire(){
    if (PL.wired) return true;
    const F = lex('fighters'); if (!F) return false;
    const p = F.find(f => f && f.isPlayer) || F[0];
    if (!p || !p.model) return false;
    const seen = {};
    let n = 0;
    p.model.traverse(function(o){
      if (!o.isBone || seen[o.uuid]) return;
      seen[o.uuid] = 1; n++;
      const q = o.quaternion;
      const prev = q._onChangeCallback;
      const name = o.name;
      q._onChange(function(){
        if (PL.on){
          try{
            // ATTRIBUTE TO A LINE IN THE GAME, NOT TO WHOEVER HAPPENED TO BE ON TOP OF THE STACK.
            // The first version took the first stack frame that was not this probe and every single
            // write in five motion classes came back as ONE key, `59:24` — a line inside the
            // vendored three.min.js, because Quaternion.slerp/copy fire the callback from in there.
            // A ledger where every writer is the same library function is not a clean result, it is
            // a broken instrument. Only frames that name the game FILE are writers; the deepest such
            // frame is the call site.
            const st = new Error().stack || '';
            const m = st.split('\n').find(function(L){ return L.indexOf('BANNON_v150.html:') > 0; });
            const key = m ? ((m.match(/BANNON_v150\.html:(\d+):(\d+)/) || [,'?'])[1]) : 'vendor';
            const b = B();
            b.writes[key] = (b.writes[key] || 0) + 1;
            PL.lastW[name] = key;
            const fk = name + '|' + PL.frame;
            if (!PL.__seenFrame) PL.__seenFrame = {};
            const rec = PL.__seenFrame[fk] || (PL.__seenFrame[fk] = {});
            rec[key] = 1;
            if (Object.keys(rec).length === 2){ b.multi++; b.multiBones[name] = (b.multiBones[name] || 0) + 1; }
          }catch(e){}
        }
        if (prev) prev.call(q);
      });
    });
    PL.boneUuids = {}; PL.boneRefs = []; PL.hist = {};
    p.model.traverse(function(o){ if (o.isBone){ PL.boneUuids[o.name] = o.uuid; PL.boneRefs.push(o); } });
    // BIND rest per bone, read from the skeleton itself (never the live pose), for the rest-snap test.
    PL.rest = {};
    p.model.traverse(function(o){ if (o.isSkinnedMesh && o.skeleton){ const sk = o.skeleton;
      sk.bones.forEach(function(bn, i){ if (PL.rest[bn.uuid]) return; try{
        const inv = sk.boneInverses[i].clone().invert(); const par = bn.parent;
        let pw = new THREE.Matrix4();
        if (par && par.isBone){ const j = sk.bones.indexOf(par); if (j >= 0) pw = sk.boneInverses[j].clone().invert(); }
        const local = pw.clone().invert().multiply(inv); const q = new THREE.Quaternion(); local.decompose(new THREE.Vector3(), q, new THREE.Vector3());
        PL.rest[bn.uuid] = q; }catch(e){} }); } });
    PL.bones = n; PL.wired = n > 0;
    return PL.wired;
  }
  PL.wire = wire;

  // ---- A. AUTHORITY CENSUS, once per frame, read off the engine's own __driven stamp.
  let last = 0;
  (function tick(){
    requestAnimationFrame(tick);
    const now = performance.now();
    if (!PL.on){ last = now; return; }
    try{
      if (!PL.wired) wire();
      const F = lex('fighters'); if (!F) return;
      const p = F.find(f => f && f.isPlayer) || F[0];
      if (!p || !p.model) return;
      // BUCKET BY THE FIGHTER'S ACTUAL STATE, NOT BY THE WALL-CLOCK DRIVE WINDOW. The first version
      // bucketed by which key the driver had just pressed, so the "strike" bucket was six seconds of
      // mostly IDLE frames after a half-second punch — and when idle started playing a clip, "strike"
      // duly reported 16% -> 80% clip-driven. That is not a strike measurement, it is idle wearing a
      // strike label. The state the fighter is actually in is the only honest bucket key.
      PL.state = p.state || 'idle';
      const b = B();
      b.frames++;
      if (last){ b.rafMs += (now - last); b.rafN++; }
      const drv = p.model.userData.__driven || {};
      let clip = 0, tot = 0;
      const mapped = p.model.userData.mapped || [];
      for (let i = 0; i < mapped.length; i++){
        const mp = mapped[i]; if (!mp || !mp.bone) continue;
        tot++;
        if ((drv[mp.bone.uuid] || 0) > 0.5) clip++;
      }
      b.clip += clip; b.proc += (tot - clip); b.boneFrames += tot;
      // AND OVER THE WHOLE SKELETON, not just the retarget's 19-bone mapped set. A clip can drive a
      // bone the retarget never touches (BOX_IDLE carries 52 tracks), and counting only the mapped
      // set understates what the animation actually reaches.
      let allClip = 0, allTot = 0;
      for (const bn in PL.boneUuids){ allTot++; if ((drv[PL.boneUuids[bn]] || 0) > 0.5) allClip++; }
      b.allClip += allClip; b.allTot += allTot;
      // ---- D. SNAP-BACK ("resetting every frame"). The probe's rAF runs BEFORE the engine's each frame,
      // so what the bones hold here is the FINAL pose of the previous frame. A bone that moves > 20 deg
      // in one frame and is back within 6 deg of where it was two frames ago did not animate — it was
      // written to two different places on alternate frames. And a bone sitting on its BIND rest while
      // both neighbouring frames are > 20 deg away was reset to rest for one frame.
      // E. tally the LAST writer of every bone written since the previous tick (= the pose on screen).
      for (const nm in PL.lastW){ const k = PL.lastW[nm]; b.final[k] = (b.final[k] || 0) + 1; b.finalN++;
        const fb = b.finalBones[k] || (b.finalBones[k] = {}); fb[nm] = (fb[nm] || 0) + 1; }
      PL.lastW = {};
      // DE-POP clamps since the last tick (BANNON_ANIMFIX exports its live DEPOP object; both bodies).
      try{ const D = window.BANNON_ANIMFIX && window.BANNON_ANIMFIX.depop;
        if (D){ if (PL.dpLast){ b.dpClamped = (b.dpClamped || 0) + (D.clamped - PL.dpLast.c); b.dpChain = (b.dpChain || 0) + (D.chainHits - PL.dpLast.h); }
          PL.dpLast = { c: D.clamped, h: D.chainHits }; } }catch(e){}
      if (PL.boneRefs){
        b.flipFrames++;
        const ang = function(a, c){ let d = Math.abs(a.x*c.x + a.y*c.y + a.z*c.z + a.w*c.w); if (d > 1) d = 1; return 2*Math.acos(d)*57.2958; };
        for (let i = 0; i < PL.boneRefs.length; i++){
          const bn = PL.boneRefs[i], q = bn.quaternion.clone(), h = PL.hist[bn.uuid] || (PL.hist[bn.uuid] = []);
          if (h.length === 2){
            const d1 = ang(h[1], q), back = ang(h[0], q), away = ang(h[0], h[1]);
            if (away > 20 && back < 6){ b.flips++; b.flipBones[bn.name] = (b.flipBones[bn.name] || 0) + 1; }
            const r = PL.rest[bn.uuid];
            if (r && ang(h[1], r) < 3 && ang(h[0], h[1]) > 20 && d1 > 20){ b.restSnaps++; b.restSnapBones[bn.name] = (b.restSnapBones[bn.name] || 0) + 1; }
            // ZIG-ZAG (shimmer). A rate limiter downstream caps a two-writer flip under the 20-degree flip
            // bar, so the fight survives as a small back-and-forth every frame instead. Detect REVERSAL:
            // two consecutive frame deltas, each > 4 deg, turning about opposite axes.
            const da = h[1].clone().multiply(h[0].clone().invert()), db = q.clone().multiply(h[1].clone().invert());
            if (da.w < 0){ da.x=-da.x; da.y=-da.y; da.z=-da.z; da.w=-da.w; }
            if (db.w < 0){ db.x=-db.x; db.y=-db.y; db.z=-db.z; db.w=-db.w; }
            const aa = 2*Math.acos(Math.min(1, da.w))*57.2958, ab = 2*Math.acos(Math.min(1, db.w))*57.2958;
            if (aa > 4 && ab > 4){ const la = Math.hypot(da.x,da.y,da.z) || 1, lb = Math.hypot(db.x,db.y,db.z) || 1;
              if ((da.x*db.x + da.y*db.y + da.z*db.z) / (la*lb) < -0.5){ b.zig++; b.zigBones[bn.name] = (b.zigBones[bn.name] || 0) + 1; } }
          }
          h.push(q); if (h.length > 2) h.shift();
        }
      }
      PL.frame++;
      PL.__seenFrame = {};          // the multi-writer test is PER FRAME; reset the window
    }catch(e){ if (PL.errs.length < 6) PL.errs.push('tick:' + String(e && e.message).slice(0,90)); }
    last = now;
  })();

  PL.start = function(bucket){ PL.bucket = bucket; PL.on = true; };
  PL.stop  = function(){ PL.on = false; };
  setInterval(function(){
    try{ if (window.BANNON_PERF && window.BANNON_PERF.setTier && !window.__plTier){
      window.BANNON_PERF.setTier(4); window.BANNON_PERF_AUTO = false; window.__plTier = 1; } }catch(e){}
    if (!PL.pixels) PL.setPixels(false);
  }, 300);
}

(async () => {
  const port = parseInt(arg('port', String(9600 + Math.floor(Math.random() * 300))), 10);
  const SECS = parseFloat(arg('secs', '6'));
  fs.mkdirSync(OUT, { recursive: true });
  const REMOTE = arg('url', null);   // --url: measure the HOSTED build the owner plays (through the CONNECT-only agent proxy)
  const relay = REMOTE ? await require('./http_relay.cjs').start({}) : null;
  const srv = await serve(port);
  const browser = await chromium.launch({ ...(relay ? { proxy: { server: relay.url, bypass: '127.0.0.1,localhost' } } : {}), executablePath: (process.env.BANNON_CHROMIUM || (require('fs').existsSync('/opt/pw-browsers/chromium-1194/chrome-linux/chrome') ? '/opt/pw-browsers/chromium-1194/chrome-linux/chrome' : undefined)),
    args: relay ? ['--use-gl=swiftshader','--no-sandbox','--ssl-version-max=tls1.2'] : ['--use-gl=swiftshader','--no-sandbox','--no-proxy-server','--proxy-bypass-list=<-loopback>'] });
  const page = await browser.newPage({ viewport:{ width:412, height:915 } });
  const pageErrors = [];
  page.on('pageerror', e => pageErrors.push(String(e.message).split('\n')[0].slice(0, 160)));

  const report = { when: new Date().toISOString(), pageErrors, blockers: [] };
  const block = m => report.blockers.push(m);
  const gs = () => page.evaluate(() => { try{ return new Function('return gameState')(); }catch(e){ return null; } }).catch(() => null);
  const waitFor = async (pred, ms, what) => { const end = Date.now() + ms;
    while (Date.now() < end){ let ok = false; try{ ok = await pred(); }catch(e){} if (ok) return true; await sleep(300); }
    block('TIMEOUT: ' + what); return false; };
  const key = async (k, hold) => {
    await page.evaluate(x => dispatchEvent(new KeyboardEvent('keydown', { key: x, bubbles: true })), k);
    await sleep(hold || 40);
    await page.evaluate(x => dispatchEvent(new KeyboardEvent('keyup', { key: x, bubbles: true })), k);
  };

  try{
    if (has('nostateclip')) await page.addInitScript(() => { window.__PL_NOSTATECLIP = true; });
    if (has('noauthority')) await page.addInitScript(() => { window.CLIP_AUTHORITY = false; });
    // --depopoff: the same build with BANNON_ANIMFIX's per-bone speed cap OFF, so the fights it hides
    // (two systems writing one bone to two places) are visible to the flip/zig-zag counters again.
    if (has('depopoff')) await page.addInitScript(() => { window.ANIMFIX_DEPOP = false; });
    // --notwistfix: control arm for the twist-helper rest fix (BANNON_TWIST rest-relative).
    if (has('notwistfix')) await page.addInitScript(() => { window.TWIST_REST_RELATIVE = false; });
    // --noaction: control arm for ANIMFIX v1.4's native 2K26 strike playback.
    if (has('noaction')) await page.addInitScript(() => { window.ANIMFIX_ACTION = false; });
    if (has('action')) await page.addInitScript(() => { window.ANIMFIX_ACTION = true; });
    // --swap <file>: serve a local build in place of the hosted HTML, so a change is measured against the exact
    // assets the phone loads (everything else still comes from --url).
    if (arg('swap', null)) await page.route('**/BANNON_v150.html', r => r.fulfill({ status: 200, contentType: 'text/html', body: fs.readFileSync(arg('swap')) }));
    await page.addInitScript(PROBE);
    await page.goto(REMOTE || `http://127.0.0.1:${port}/BANNON_v150.html`, { waitUntil:'domcontentloaded', timeout:180000 });
    if (await waitFor(async () => (await gs()) === 'menu', 120000, 'the menu')){
      if (arg('p1', null)){
        await page.evaluate(a => { window.__SEQ_SKIP_ALL = true; window.MATCH_SETUP = { p1Name: a[0], p2Name: a[1], p1Control:'YOU', p2Control:'CPU' }; startFight(); },
          [arg('p1', 'BANNON'), arg('p2', 'VIPER')]);
      } else {
      await page.evaluate(() => { const b = document.getElementById('btnFight'); if (b) b.click(); });
      await waitFor(() => page.evaluate(() => { const s = document.getElementById('csStart'); return !!(s && s.offsetParent !== null); }), 20000, 'the select screen');
      await page.evaluate(() => { const s = document.getElementById('csStart'); if (s) s.click(); });
      }
      await waitFor(async () => (await gs()) === 'fight', 40000, 'the match');
    }
    await page.evaluate(() => window.__PL.setPixels(false));
    const bound = await waitFor(() => page.evaluate(() => { try{ const F = new Function('return fighters')();
      const p = (F||[]).find(f => f && f.isPlayer) || (F||[])[0]; return !!(p && p.model); }catch(e){ return false; } }),
      45000, 'the player to bind a GLB');
    if (!bound) block('the player never bound a GLB — nothing about the visible skeleton can be measured');
    await sleep(1500);
    report.wired = await page.evaluate(() => window.__PL.wire());
    report.bones = await page.evaluate(() => window.__PL.bones);
    if (!report.wired) block('could not hook the bone rotations — the ledger would be empty, not clean');

    // FREEZE THE AI so a motion class is the motion class and not a live fight.
    await page.evaluate(() => { try{ const FP = new Function('return Fighter')();
      if (FP && FP.prototype.updateAI && !FP.prototype.updateAI.__plFreeze){
        const o = FP.prototype.updateAI;
        const w = function(){ if (!this.isPlayer) return; return o.apply(this, arguments); };
        w.__plFreeze = 1; FP.prototype.updateAI = w; } }catch(e){} });

    const run = async (bucket, drive, undrive) => {
      await page.evaluate(b => window.__PL.start(b), bucket);
      if (drive) await drive();
      await sleep(SECS * 1000);
      if (undrive) await undrive();
      await page.evaluate(() => window.__PL.stop());
      await sleep(300);
    };
    const holdKey = k => () => page.evaluate(x => dispatchEvent(new KeyboardEvent('keydown', { key: x, bubbles: true })), k);
    const relKey  = k => () => page.evaluate(x => dispatchEvent(new KeyboardEvent('keyup',   { key: x, bubbles: true })), k);
    const close = () => page.evaluate(() => { try{ const F = new Function('return fighters')().filter(Boolean);
      const p = F.find(f => f.isPlayer) || F[0], o = F.find(f => f !== p);
      if (p && o){ const d = p.dir || 1; p.x = -d*0.4; p.z = 0; o.x = d*0.4; o.z = 0;
        [p,o].forEach(f => { f.state='idle'; f.stateTime=0; f.grappling=false; f.grabTarget=null; f.grabbedBy=null; f.grappleStage=0; f.ragdoll=false; }); } }catch(e){} });

    await close();
    // OWNER LAW: SEE IT. A 99%-clip-driven idle can be a perfectly measured boxing stance on a
    // wrestler. The number says the animation ARRIVED; only the render says it is the right one.
    const shot = async (n) => {
      if (!has('shot')) return;
      await page.evaluate(() => window.__PL.setPixels(true));
      // FORCE A CLEAN IDLE FOR THE FRAME. The first shot caught a PIN — six seconds of match had
      // happened inside the sampling window and the render showed two men on the mat, which says
      // nothing about an idle stance. The picture has to be of the thing being claimed.
      await page.evaluate(() => { try{ const F = new Function('return fighters')().filter(Boolean);
        const p = F.find(f => f.isPlayer) || F[0];
        F.forEach(f => { f.ragdoll = false; f.state = 'idle'; f.stateTime = 0; f.grappling = false;
          f.grabTarget = null; f.grabbedBy = null; f.grappleStage = 0; f.hp = f.maxHp || f.hp; });
        if (p){ p.x = 0; p.z = 0; }
        F.forEach(f => { if (f !== p){ f.x = 2.4; f.z = 1.6; } });
      }catch(e){} });
      await sleep(700);
      await page.evaluate(() => { try{ const F = new Function('return fighters')().filter(Boolean);
        const p = F.find(f => f.isPlayer) || F[0]; if (!p) return;
        window.__camShot = { px: p.x + 1.5, py: 1.3, pz: p.z + 1.2, lx: p.x, ly: 1.05, lz: p.z, w: 1, speed: 14 }; }catch(e){} });
      await sleep(1600);
      try{ await page.screenshot({ path: path.join(OUT, 'pose_' + (has('nostateclip') ? 'ctl_' : '') + n + '.png') }); }catch(e){}
      await page.evaluate(() => { try{ window.__camShot = null; }catch(e){} });
      await page.evaluate(() => window.__PL.setPixels(false));
    };
    await run('idle');
    await shot('idle');
    await run('walk', holdKey('d'), relKey('d'));
    await close(); await run('strike', async () => { await key('j'); await sleep(500); await key('k'); });
    await close(); await run('grapple', async () => { await key('g'); await sleep(700); await key('j'); });

    // FRAME-RATE DEPENDENCE. Same drive, rasteriser live. If the lag moves with the frame rate then
    // the missing dt in the retarget slerp is proven rather than read off the line.
    await close();
    await page.evaluate(() => window.__PL.setPixels(true));
    await sleep(1200);
    await run('walk_slowfps', holdKey('d'), relKey('d'));
    await page.evaluate(() => window.__PL.setPixels(false));

    // MAPPING CENSUS. play_and_record reports "clip bone refs 290859, RESOLVED 84186 (28.9%)" and
    // that number ALONE proves nothing: a capture carries ~50 finger tracks per key that a 58-joint
    // rig will never have, so most of the miss is expected. The question that matters is WHICH bones
    // fail — a missing pinky is nothing, a missing forearm is the animation not reaching the body.
    report.mapping = await page.evaluate(() => {
      try{
        const F = new Function('return fighters')();
        const p = (F||[]).find(f => f && f.isPlayer) || (F||[])[0];
        const S = (typeof STUDIO !== 'undefined' && STUDIO.clips) ? STUDIO.clips : null;
        if (!p || !p.model || !S) return { err: 'no model or no resident clips' };
        // CORE = anything that carries the BODY. The first version of this list left out `Chest`,
        // and 290 shipped clips use the MDickie rig convention where the torso bone IS `J_Chest` —
        // so the census reported those as harmless non-core misses when they are the torso not
        // arriving. A filter that is too narrow reports a clean result for the thing it cannot see.
        const CORE = /(hips|pelvis|waist|torso|chest|spine|neck|head|clav|shoulder|upperarm|lowerarm|forearm|elbow|wrist|hand|arm|thigh|upleg|shin|calf|knee|ankle|foot|toe|leg|root)$/i;
        const seen = {}, missCore = {}, missOther = {};
        let refs = 0, ok = 0, clips = 0;
        for (const cn in S){
          const c = S[cn]; if (!c || !c.keys || !c.keys.length) continue;
          clips++;
          const b = c.keys[0].bones || {};
          for (const bn in b){
            if (seen[bn] != null){ refs++; if (seen[bn]) ok++; continue; }
            const hit = !!(window.__boneOf && window.__boneOf(p.model, bn));
            seen[bn] = hit; refs++; if (hit) ok++;
            if (!hit){
              const bare = bn.replace(/^mixamorig:?/i, '');
              if (CORE.test(bare)) missCore[bare] = (missCore[bare]||0)+1;
              else missOther[bare] = (missOther[bare]||0)+1;
            }
          }
        }
        return { clips, distinctBones: Object.keys(seen).length, refs, resolved: ok,
                 missCore: Object.keys(missCore).sort(), missOtherCount: Object.keys(missOther).length,
                 missOtherSample: Object.keys(missOther).slice(0, 10) };
      }catch(e){ return { err: String(e && e.message).slice(0,140) }; }
    });
    report.stateclip = await page.evaluate(() => { try{ return window.BANNON_STATECLIP ? window.BANNON_STATECLIP.stats() : null; }catch(e){ return null; } });
    report.ledger = await page.evaluate(() => ({ b: window.__PL.b, errs: window.__PL.errs, bones: window.__PL.bones }));
  }catch(e){
    block('HARNESS: ' + String(e && e.message).split('\n')[0].slice(0, 180));
  }

  try{ await browser.close(); }catch(e){}
  try{ srv.close(); }catch(e){}

  // ---- analysis
  const L = report.ledger && report.ledger.b || {};
  report.summary = {};
  for (const k in L){
    const b = L[k];
    report.summary[k] = {
      frames: b.frames,
      fps: b.rafN ? +(1000 / (b.rafMs / b.rafN)).toFixed(1) : 0,
      clipShare: b.boneFrames ? +(b.clip / b.boneFrames).toFixed(3) : 0,
      clipShareAll: b.allTot ? +(b.allClip / b.allTot).toFixed(3) : 0,
      bonesPerFrame: b.frames ? +(b.boneFrames / b.frames).toFixed(1) : 0,
      lagMeanDeg: b.lagN ? +(b.lagSum / b.lagN).toFixed(2) : 0,
      lagLimbDeg: b.lagLimbN ? +(b.lagLimbSum / b.lagLimbN).toFixed(2) : 0,
      lagProcDeg: b.lagProcN ? +(b.lagProcSum / b.lagProcN).toFixed(2) : 0,
      lagClipDeg: b.lagClipN ? +(b.lagClipSum / b.lagClipN).toFixed(2) : 0,
      lagMaxDeg: +b.lagMax.toFixed(1),
      multiWriterBoneFrames: b.multi,
      topWriters: Object.keys(b.writes).sort((x, y) => b.writes[y] - b.writes[x]).slice(0, 6)
        .map(x => x + ' x' + b.writes[x]),
      snapBack: { frames: b.flipFrames, flips: b.flips, perBoneFrame: b.flipFrames ? +(b.flips / Math.max(1, b.flipFrames * (report.bones || 1))).toFixed(5) : null,
        topFlipping: Object.keys(b.flipBones || {}).sort((x, y) => b.flipBones[y] - b.flipBones[x]).slice(0, 8).map(x => x + ' x' + b.flipBones[x]),
        restSnaps: b.restSnaps, topRestSnaps: Object.keys(b.restSnapBones || {}).sort((x, y) => b.restSnapBones[y] - b.restSnapBones[x]).slice(0, 6).map(x => x + ' x' + b.restSnapBones[x]) },
      topContested: Object.keys(b.multiBones || {}).sort((x, y) => b.multiBones[y] - b.multiBones[x]).slice(0, 6)
        .map(x => x + ' x' + b.multiBones[x]),
      // WHO THE PLAYER IS LOOKING AT: share of bone-frames whose LAST write came from each source line.
      finalAuthority: Object.keys(b.final || {}).sort((x, y) => b.final[y] - b.final[x]).slice(0, 8)
        .map(x => ({ line: x, share: +(b.final[x] / Math.max(1, b.finalN)).toFixed(3),
          bones: Object.keys(b.finalBones[x] || {}).sort((p, q) => b.finalBones[x][q] - b.finalBones[x][p]).slice(0, 6) })),
      zigzag: { reversals: b.zig || 0, perFrame: b.frames ? +((b.zig || 0) / b.frames).toFixed(2) : 0,
        top: Object.keys(b.zigBones || {}).sort((x, y) => b.zigBones[y] - b.zigBones[x]).slice(0, 8).map(x => x + ' x' + b.zigBones[x]) },
      depop: { clamped: b.dpClamped || 0, chainHits: b.dpChain || 0, clampedPerFrame: b.frames ? +((b.dpClamped || 0) / b.frames).toFixed(2) : 0 }
    };
  }
  fs.writeFileSync(path.join(OUT, 'pose_ledger.json'), JSON.stringify(report, null, 1));
  if (has('json')){ console.log(JSON.stringify(report, null, 1)); process.exit(0); }

  console.log('\n===== POSE LEDGER =====');
  console.log('  bones hooked ' + (report.bones || 0) + '   page errors ' + pageErrors.length +
    '   STATECLIP ' + (has('nostateclip') ? 'OFF (control)' : 'ON'));
  const SC = report.stateclip;
  if (SC && SC.calls) console.log('\n  LOCOMOTION COVERAGE FUNNEL — the first large drop is the defect' +
    '\n    poseGuard walking=true   ' + String(SC.calls.walk).padStart(6) +
    '\n    poseGuard walking=false  ' + String(SC.calls.idle).padStart(6) +
    '\n    rejected: ' + JSON.stringify(SC.gate) +
    '\n    APPLIED by category      ' + JSON.stringify(SC.appliedBy));
  if (report.stateclip) console.log('  STATECLIP applied ' + report.stateclip.applied + ' · resident ' +
    report.stateclip.resident + '/' + report.stateclip.poolSize + ' · stood down for a higher layer ' +
    report.stateclip.skippedHigher + ' · missing ' + report.stateclip.missing +
    ' · loopable ' + report.stateclip.loopable + ' · rejected-no-loop ' + JSON.stringify(report.stateclip.rejectedNoLoop) +
    ' · closure ' + JSON.stringify(report.stateclip.closure) +
    ' · clips ' + JSON.stringify(report.stateclip.byClip) + (report.stateclip.lastErr ? ' · err ' + report.stateclip.lastErr : ''));
  if (report.blockers.length) console.log('  BLOCKERS: ' + report.blockers.join(' | '));
  console.log('');
  const MP = report.mapping;
  if (MP && !MP.err) console.log('  MAPPING: ' + MP.clips + ' resident clips · ' + MP.distinctBones +
    ' distinct bone tracks · ' + MP.resolved + '/' + MP.refs + ' resolve (' +
    Math.round(100*MP.resolved/Math.max(1,MP.refs)) + '%)\n           CORE bones that do NOT resolve: ' +
    (MP.missCore.length ? MP.missCore.join(', ') : 'NONE') + '\n           non-core unresolved: ' +
    MP.missOtherCount + ' (' + MP.missOtherSample.join(', ') + (MP.missOtherCount>10?', ...':'') + ')');
  else if (MP) console.log('  MAPPING: ' + MP.err);
  console.log('');
  console.log('  drive/state           frames    fps   clip(mapped)  clip(all)   lag PROC   lag CLIP   contested');
  const rows = Object.keys(report.summary).filter(k => report.summary[k].frames >= 8)
    .sort((a,b) => report.summary[b].frames - report.summary[a].frames);
  for (const k of rows){
    const s = report.summary[k];
    console.log('  ' + k.padEnd(20) + String(s.frames).padStart(6) + '  ' + String(s.fps).padStart(5) + '   ' +
      (Math.round(s.clipShare * 100) + '%').padStart(12) + (Math.round(s.clipShareAll * 100) + '%').padStart(11) + '   ' +
      (s.lagProcDeg + '°').padStart(8) + '   ' + (s.lagClipDeg + '°').padStart(8) + '   ' +
      String(s.multiWriterBoneFrames).padStart(9));
  }
  console.log('  (buckets under 8 frames are omitted — a verdict on six frames is noise wearing a number)');
  console.log('\n  WRITERS (source line in BANNON_v150.html x writes):');
  for (const k of rows) console.log('    ' + k.padEnd(20) + (report.summary[k].topWriters.join('  ') || '—'));
  console.log('\n  BONES WRITTEN BY TWO DIFFERENT LINES IN ONE FRAME:');
  for (const k of rows) console.log('    ' + k.padEnd(20) + (report.summary[k].topContested.slice(0,4).join('  ') || 'none'));
  if (report.ledger && report.ledger.errs && report.ledger.errs.length)
    console.log('\n  probe errors: ' + report.ledger.errs.join(' | '));
  console.log('\n  report -> ' + path.join(OUT, 'pose_ledger.json') + '\n');
  process.exit(0);
})();
