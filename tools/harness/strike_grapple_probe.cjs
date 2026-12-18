#!/usr/bin/env node
/* strike_grapple_probe.cjs — CORE FIX lane B measurement.
 * Boots the real game headless (system Chrome via CDP, no playwright dep),
 * starts a match with real models, throws a plain named strike at a set
 * distance and enters a grapple lockup, sampling every frame:
 *   - puppet (J) hand/elbow/shoulder/pelvis/feet, root, facing, phase
 *   - visible GLB hand bone world pos vs opponent head/chest bone world pos
 *   - lockup: both hands vs victim bones, gap, facings, feet world pos
 * Usage: node tools/harness/strike_grapple_probe.cjs [--dist 1.25] [--shots dir]
 *        [--move "LEO CROSS"] [--json out.json] [--explore]
 */
const http = require('http'); const fs = require('fs'); const path = require('path');
const { spawn } = require('child_process');
const ROOT = path.dirname(path.dirname(__dirname));
const arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i > 0 && process.argv[i + 1] ? process.argv[i + 1] : d; };
const DIST = parseFloat(arg('dist', '1.25'));
const MOVE = arg('move', 'LEO CROSS');
const SHOTS = arg('shots', '');
const JSONOUT = arg('json', '');
const EXPLORE = process.argv.includes('--explore');
const MIME = { '.html':'text/html','.js':'text/javascript','.json':'application/json','.glb':'model/gltf-binary','.fbx':'application/octet-stream','.bin':'application/octet-stream','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.mp3':'audio/mpeg','.wav':'audio/wav','.ogg':'audio/ogg','.css':'text/css','.svg':'image/svg+xml','.gltf':'model/gltf+json','.jgz':'application/octet-stream','.gz':'application/gzip' };
const sleep = ms => new Promise(r => setTimeout(r, ms));

function serve(port) {
  const srv = http.createServer((req, res) => {
    let p = decodeURIComponent(req.url.split('?')[0]); if (p === '/') p = '/BANNON_v150.html';
    const f = path.join(ROOT, p);
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end('no'); }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(f).toLowerCase()] || 'application/octet-stream', 'Access-Control-Allow-Origin': '*', 'Cache-Control': 'no-cache' });
    fs.createReadStream(f).pipe(res);
  });
  return new Promise(r => srv.listen(port, '127.0.0.1', () => r(srv)));
}

function loadPlaywright(){
  for (const m of ['playwright','playwright-core','/tmp/bprobe/node_modules/playwright-core']){
    try { return require(m); } catch(e){}
  }
  return null;
}
(async () => {
  const httpPort = 18765;
  const srv = await serve(httpPort);
  const pw = loadPlaywright();
  if (!pw) throw new Error('playwright/playwright-core not found (npm i playwright-core && npx playwright-core install chromium)');
  const browser = await pw.chromium.launch({ executablePath: process.env.BANNON_CHROMIUM || [process.env.HOME+'/.cache/ms-playwright/chromium-1148/chrome-linux/chrome','/opt/pw-browsers/chromium-1243/chrome-linux/chrome','/opt/pw-browsers/chromium-1194/chrome-linux/chrome'].find(f=>fs.existsSync(f)),
    args: ['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-sandbox','--disable-dev-shm-usage'] });
  const page = await browser.newPage({ viewport: { width: 480, height: 300 } });
  const pageErrors = []; page.on('pageerror', e => pageErrors.push(String(e.message).slice(0,200)));
  const c = { evaluate: (expr) => page.evaluate(expr), close: async () => { try{ await browser.close(); }catch(e){} } };
  const out = { dist: DIST, move: MOVE, errors: [] };
  try {
    await page.route('**/*', r => { const u = r.request().url();
      return (u.startsWith('http://127.0.0.1:' + httpPort) || u.startsWith('data:') || u.startsWith('blob:')) ? r.continue() : r.abort(); });
    await page.addInitScript(() => { window.BANNON_PERF_TIER = 4; window.__SEQ_SKIP_ALL = true;
      // swiftshader: hide arena/crowd dressing, keep lights + fighter models.
      // Measurement is skeleton/contact; rendering the full show at 0.35fps
      // starves the very frames being measured.
      setInterval(function(){ try{
        var scene=new Function('return typeof scene!=="undefined"?scene:null')();
        var F=new Function('return typeof fighters!=="undefined"?fighters:[]')()||[];
        if(!scene||!scene.children) return;
        var keep=new Set(); F.forEach(function(f){ if(f){ if(f.model)keep.add(f.model); if(f.root)keep.add(f.root); if(f.shadow)keep.add(f.shadow); }});
        scene.children.forEach(function(ch){ if(ch.isLight) return; ch.visible = keep.has(ch); });
        var R=new Function('return typeof renderer!=="undefined"?renderer:null')();
        if(R&&R.setPixelRatio) R.setPixelRatio(0.35);
      }catch(e){} }, 1500);
    });
    await page.goto(`http://127.0.0.1:${httpPort}/BANNON_v150.html`, { waitUntil: 'commit', timeout: 90000 });
    const waitFor = async (expr, label, timeout = 90000) => {
      const t0 = Date.now();
      while (Date.now() - t0 < timeout) { try { if (await c.evaluate(expr)) return true; } catch (e) {} await sleep(700); }
      throw new Error('timeout waiting: ' + label);
    };
    await waitFor(`(function(){try{return new Function('return gameState')()==='menu';}catch(e){return false}})()`, 'menu', 120000);
    await sleep(2000);
    await c.evaluate(`window.MATCH_SETUP={p1Name:'BANNON',p2Name:'VIPER',p1Control:'HUMAN',p2Control:'CPU'}; startFight();`);
    { const t0=Date.now(); let ok=false;
      while (Date.now()-t0 < 360000){
        const st = await c.evaluate(`(function(){try{var F=new Function('return fighters')();
          return {gs:new Function('return gameState')(), n:F?F.length:0,
            m:F&&F[0]?!!F[0].model:null, m2:F&&F[1]?!!F[1].model:null,
            inf:F&&F[0]?!!F[0]._modelInFlight:null, inf2:F&&F[1]?!!F[1]._modelInFlight:null,
            s:F&&F[0]?F[0].state:null, s2:F&&F[1]?F[1].state:null};}catch(e){return {err:e.message}}})()`).catch(e=>({err:String(e.message).slice(0,120)}));
        console.error('boot-wait', Math.round((Date.now()-t0)/1000)+'s', JSON.stringify(st));
        if (st.gs==='fight' && st.m && st.m2 && !st.inf && !st.inf2){ ok=true; break; }
        await sleep(10000);
      }
      if (!ok) throw new Error('timeout waiting: fight+models');
    }
    await c.evaluate(`try{window.BANNON_WALKOUT&&window.BANNON_WALKOUT.skip&&window.BANNON_WALKOUT.skip();}catch(e){} try{window.__ceremonyUntil=0;}catch(e){}`);
    await sleep(3500);
    // Bricks live at the end of a 9.5MB single file: the game boots and
    // fights while the parser is still working through late scripts.
    // GRIPIK/SOURCE_IK only exist once parsing finishes — wait for them.
    for (let i=0;i<24;i++){
      const st = await c.evaluate(`({ready:document.readyState, grip:!!window.BANNON_GRIPIK, src:!!window.BANNON_SOURCE_IK, scripts:document.scripts.length})`).catch(()=>null);
      console.error('brick-wait', i*5+'s', JSON.stringify(st));
      if (st && st.grip) break;
      await sleep(5000);
    }
    out.boot = await c.evaluate(`(function(){
      var F=new Function('return fighters')();
      function info(f){ return { name:f.opts&&f.opts.name, state:f.state, x:+f.x.toFixed(2), z:+f.z.toFixed(2),
        facing:+f.facing.toFixed(2), model:!!f.model, rig2k:!!(f.model&&f.model.userData.rig2k),
        mapped:f.model&&f.model.userData.mapped?f.model.userData.mapped.map(function(m){return m.fromJ+'->'+m.toJ+':'+m.bone.name+' child='+(m.bone.children.find(function(x){return x.isBone})||{}).name;}):null,
        uArm:f.uArmLen, fArm:f.fArmLen }; }
      var mv=null; try{ var G=new Function('return typeof getMoves!=="undefined"?getMoves:null')();
        if(G){ var ms=G(F[0])||[]; mv=ms.map(function(m){return m.name+'|'+m.limb+'|'+m.traj+'|clip='+(m.clip||'');}).slice(0,40); } }catch(e){ mv='err '+e.message; }
      return { p1:info(F[0]), p2:info(F[1]), moves:mv,
        sourceIK: !!window.BANNON_SOURCE_IK, gripIK: !!window.BANNON_GRIPIK, ccd: !!(window.THREE&&window.THREE.CCDIKSolver), animfix: !!window.BANNON_ANIMFIX, scripts: document.scripts.length, bannonKeys: Object.keys(window).filter(function(k){return k.indexOf('BANNON_')===0;}), ready: document.readyState, scriptTails: Array.from(document.scripts).slice(-6).map(function(x){return (x.textContent||'').slice(0,80).replace(/\s+/g,' ');}), hasGripText: document.documentElement.innerHTML.indexOf('BANNON_GRIPIK')>-1, hasSourceText: document.documentElement.innerHTML.indexOf('BANNON_SOURCE_IK')>-1,
        gameState: (function(){try{return new Function('return gameState')()}catch(e){return '?'}})() };
    })()`);
    await c.evaluate(`try{ if(window.BANNON_PERF&&window.BANNON_PERF.setTier){window.BANNON_PERF.setTier(4);window.BANNON_PERF_AUTO=false;} }catch(e){}
      try{ var R=new Function('return typeof renderer!=="undefined"?renderer:null')(); if(R){R.setPixelRatio(0.5); if(R.shadowMap)R.shadowMap.enabled=false;} }catch(e){}`);
    if (EXPLORE) { console.log(JSON.stringify(out, null, 1)); return; }

    // ---- in-page recorder + scenario driver ----
    await c.evaluate(`(function(){
      var F=new Function('return fighters')();
      window.__probe={rows:[],on:false};
      function boneW(f,names){ if(!f.model||!window.__boneOf) return null;
        for(var i=0;i<names.length;i++){ var b=window.__boneOf(f.model,names[i]); if(b){ b.updateWorldMatrix(true,false);
          var e=b.matrixWorld.elements; return {x:e[12],y:e[13],z:e[14],bone:b.name}; } } return null; }
      window.__boneW=boneW;
      function snap(tag){
        var a=F[0],o=F[1]; if(!a||!o) return;
        function J(f,n){ var j=f.J&&f.J[n]; return j?{x:+j.pos.x.toFixed(3),y:+j.pos.y.toFixed(3),z:+j.pos.z.toFixed(3)}:null; }
        function W(f,n){ try{var w=f.worldJoint(n);return{x:+w.x.toFixed(3),y:+w.y.toFixed(3),z:+w.z.toFixed(3)};}catch(e){return null;} }
        window.__probe.rows.push({tag:tag,t:Math.round(performance.now()),
          aState:a.state,oState:o.state,phase:a.attackPhase!=null?+a.attackPhase.toFixed(3):null,
          stage:a.grappleStage||0,gpos:a.grapplePos||null,
          ax:+a.x.toFixed(3),az:+a.z.toFixed(3),ox:+o.x.toFixed(3),oz:+o.z.toFixed(3),
          aFace:+a.facing.toFixed(3),oFace:+o.facing.toFixed(3),
          gap:+Math.hypot(o.x-a.x,o.z-a.z).toFixed(3),
          clip:(a.attackData&&a.attackData.clip)||null, clipAge:a._clipDriveAt?Math.round(performance.now()-a._clipDriveAt):null,
          haR:J(a,'haR'),haL:J(a,'haL'),elR:J(a,'elR'),shR:J(a,'shR'),shL:J(a,'shL'),
          pelvis:J(a,'pelvis'),chest:J(a,'chest'),ftL:J(a,'ftL'),ftR:J(a,'ftR'),
          oFtL:J(o,'ftL'),oFtR:J(o,'ftR'),
          wHaR:W(a,'haR'),wHaL:W(a,'haL'),wOHead:W(o,'head'),wOChest:W(o,'chest'),
          gHaR:boneW(a,['RightHand','J_Wrist_R']),gHaL:boneW(a,['LeftHand','J_Wrist_L']),
          gOHead:boneW(o,['Head','J_Head']),gOChest:boneW(o,['Spine2','J_Chest']),
          gOElL:boneW(o,['LeftForeArm','J_Elbow_L']),gOShL:boneW(o,['LeftArm','J_Shoulder_L']),
          oHaL:boneW(o,['LeftHand','J_Wrist_L']),oHaR:boneW(o,['RightHand','J_Wrist_R']),
          gAChest:boneW(a,['Spine2','J_Chest']),gAShL:boneW(a,['LeftArm','J_Shoulder_L']),
          gFtL:boneW(a,['LeftFoot','J_Foot_L']),gFtR:boneW(a,['RightFoot','J_Foot_R']),
          goFtL:boneW(o,['LeftFoot','J_Foot_L']),goFtR:boneW(o,['RightFoot','J_Foot_R']),
          hp:o.hp });
      }
      window.__snap=snap;
      (function loop(){ var o=F[1];
        if(window.__pinOpp && o && o.state!=='grabbed'){ o.x=window.__pinOpp.x; o.z=window.__pinOpp.z; o.facing=Math.PI; if(o.state!=='hurt'&&o.state!=='flinch')o.state='idle'; }
        if(window.__probe.on) snap(window.__probe.tag||''); requestAnimationFrame(loop); })();
      // neutralise AI + ceremony so the measurement is the strike/grapple, not the match
      F[1].isPlayer=true; F[0].hp=F[0].maxHp; F[1].hp=F[1].maxHp;
      try{ window.__ceremonyUntil=0; }catch(e){}
    })()`);
    const shot = async (name) => {
      if (!SHOTS) return;
      fs.mkdirSync(SHOTS, { recursive: true });
      try{ const cdp = await page.context().newCDPSession(page);
        const r = await cdp.send('Page.captureScreenshot', { format:'png' });
        fs.writeFileSync(path.join(SHOTS, name + '.png'), Buffer.from(r.data,'base64'));
      }catch(e){ console.error('shot failed', name, String(e.message).slice(0,100)); }
    };
    const place = async (dist) => c.evaluate(`(function(){
      var F=new Function('return fighters')(); var a=F[0],o=F[1];
      a.grappling=false;o.grabbedBy=null;a.grabTarget=null;
      a.state='idle';o.state='idle';a.stateTime=0;o.stateTime=0;a.ragdoll=false;o.ragdoll=false;
      a.x=-${dist}/2;a.z=0;o.x=${dist}/2;o.z=0;a.facing=0;o.facing=Math.PI;a.dir=1;o.dir=-1;
      a.vx=a.vz=o.vx=o.vz=0;a.hp=a.maxHp;o.hp=o.maxHp;o.invuln=0;
      if(a.root)a.root.position.set(a.x,a.root.position.y,0);
      if(o.root)o.root.position.set(o.x,o.root.position.y,0);
      return {ax:a.x,ox:o.x};
    })()`);

    // Deterministic manual stepping: swiftshader renders this arena at
    // ~0.35 fps, so wall-clock sampling measures the renderer, not the
    // strike. Pause the loop and step the real Fighter.update at the
    // loop's own sdt (1/60 * SIM_PACE 1.8), snapping every step.
    await c.evaluate(`try{ new Function('gameState="pause"')(); }catch(e){}`);
    const runStrike = async (d) => c.evaluate(`(function(){
      var F=new Function('return fighters')(); var a=F[0], o=F[1];
      a.grappling=false;o.grabbedBy=null;a.grabTarget=null;a.ragdoll=false;o.ragdoll=false;
      a.state='idle';o.state='idle';a.stateTime=0;o.stateTime=0;
      a.x=-${'${d}'}/2;a.z=0;o.x=${'${d}'}/2;o.z=0;a.facing=0;o.facing=Math.PI;a.dir=1;o.dir=-1;
      a.vx=a.vz=o.vx=o.vz=0;a.hp=a.maxHp;o.hp=o.maxHp;o.invuln=0;a.stamina=a.maxStamina||100;
      var mv=null; try{ var G=new Function('return typeof getMoves!=="undefined"?getMoves:null')();
        var ms=G?G(a):[]; mv=ms.find(function(m){return m.name===${JSON.stringify(MOVE)};}); }catch(e){}
      if(!mv) mv={name:${JSON.stringify(MOVE)},limb:'RIGHT CROSS',traj:'STRAIGHT',height:'HIGH',power:62,speed:74,cat:'STRIKE'};
      window.__probeMove={name:mv.name,limb:mv.limb,traj:mv.traj,clip:mv.clip||null};
      window.__probe.rows=[]; window.__probe.tag='strike';
      for(var i=0;i<6;i++){ window.__lastDt=0.03; o.x=${'${d}'}/2;o.z=0;o.facing=Math.PI;o.state='idle';
        F.forEach(function(f){try{f.update(0.03);}catch(e){}}); window.__snap('idle'); }
      var started=a.startAttack(Object.assign({},mv));
      for(var i2=0;i2<90;i2++){ window.__lastDt=0.03;
        o.x=${'${d}'}/2;o.z=0;o.facing=Math.PI; if(o.state!=='hurt'&&o.state!=='flinch')o.state='idle';
        F.forEach(function(f){try{f.update(0.03);}catch(e){window.__probeErr=String(e.message).slice(0,160);}});
        window.__snap('strike');
        if(a.attackPhase>=1){ window.__done=(window.__done||0)+1; if(window.__done>=3) break; } else window.__done=0;
        if(a.state!=='attack'&&i2>10) break;
      }
      return {started:started, move:window.__probeMove, rows:window.__probe.rows, err:window.__probeErr||null};
    })()`.replaceAll('${d}', String(d)));
    for (const d of [DIST, 0.8]) {
      const r = await runStrike(d);
      out['strike_' + d] = summariseStrike(r.rows, r.started, r.move);
      out['strike_' + d].rows = r.rows; out['strike_' + d].err = r.err;
    }
    const gr = await c.evaluate(`(function(){
      var F=new Function('return fighters')(); var a=F[0], o=F[1];
      a.grappling=false;o.grabbedBy=null;a.grabTarget=null;a.ragdoll=false;o.ragdoll=false;
      a.state='idle';o.state='idle';a.stateTime=0;o.stateTime=0;
      a.x=-0.7;a.z=0;o.x=0.7;o.z=0;a.facing=0;o.facing=Math.PI;a.dir=1;o.dir=-1;
      a.vx=a.vz=o.vx=o.vz=0;a.hp=a.maxHp;o.hp=o.maxHp;o.invuln=0;a.stamina=a.maxStamina||100;
      window.__probe.rows=[]; window.__probe.tag='grapple';
      for(var i=0;i<6;i++){ window.__lastDt=0.03; F.forEach(function(f){try{f.update(0.03);}catch(e){}}); window.__snap('idle'); }
      var grabbed=a.startGrab();
      for(var i2=0;i2<80;i2++){ window.__lastDt=0.03;
        F.forEach(function(f){try{f.update(0.03);}catch(e){window.__probeErr=String(e.message).slice(0,160);}});
        window.__snap('grapple');
        if(a.grappleStage>=2) break;
      }
      return {grabbed:grabbed, rows:window.__probe.rows, err:window.__probeErr||null,
              stage:a.grappleStage, gpos:a.grapplePos};
    })()`);
    out.grapple = summariseGrapple(gr.rows, gr.grabbed);
    out.grapple.rows = gr.rows; out.grapple.err = gr.err; out.grapple.endStage = gr.stage;
    await c.evaluate(`try{ new Function('gameState="fight"')(); }catch(e){}`);
    out.sourceIKStats = await c.evaluate(`window.BANNON_SOURCE_IK?window.BANNON_SOURCE_IK.stats():null`);
    out.gripIKStats = await c.evaluate(`window.BANNON_GRIPIK?window.BANNON_GRIPIK.stats():null`);
    await shot('final');
    out.pageErrors = pageErrors.slice(0,8);
    await c.close();
  } catch (e) {
    out.errors.push(String(e && e.message).slice(0, 500));
    out.pageErrors = pageErrors.slice(0,8);
  } finally {
    try { await browser.close(); } catch (e) {}
    srv.close();
  }
  const slim = JSON.parse(JSON.stringify(out));
  for (const k of Object.keys(slim)) if (slim[k] && slim[k].rows) delete slim[k].rows;
  console.log(JSON.stringify(slim, null, 1));
  if (JSONOUT) { fs.mkdirSync(path.dirname(JSONOUT), { recursive: true }); fs.writeFileSync(JSONOUT, JSON.stringify(out, null, 1)); }
  process.exit(out.errors.length ? 1 : 0);
})();

function d3(a, b) { return (a && b) ? Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) : null; }
function summariseStrike(rows, started, mv) {
  const atk = rows.filter(r => r.aState === 'attack');
  const peak = atk.reduce((m, r) => (!m || (r.haR && r.haR.x > m.haR.x)) ? r : m, null);
  const fistHead = atk.map(r => d3(r.gHaR, r.gOHead)).filter(v => v != null);
  const fistHeadPuppet = atk.map(r => d3(r.wHaR, r.wOHead)).filter(v => v != null);
  const footSlide = (key) => {
    let s = 0; for (let i = 1; i < atk.length; i++) { const a = atk[i - 1][key], b = atk[i][key]; if (a && b) s += Math.hypot(b.x - a.x, b.z - a.z); } return +s.toFixed(3);
  };
  const rootTravel = atk.length ? +(atk[atk.length - 1].ax - atk[0].ax).toFixed(3) : null;
  return { started, move: mv, frames: rows.length, attackFrames: atk.length,
    phases: atk.length ? [atk[0].phase, atk[atk.length - 1].phase] : null,
    peakHandLocal: peak && peak.haR, peakElbowLocal: peak && peak.elR, peakShoulderLocal: peak && peak.shR,
    peakPelvisLocal: peak && peak.pelvis, peakChestLocal: peak && peak.chest,
    peakGap: peak && peak.gap, rootTravel,
    minFistToHeadGLB: fistHead.length ? +Math.min(...fistHead).toFixed(3) : null,
    minFistToHeadPuppet: fistHeadPuppet.length ? +Math.min(...fistHeadPuppet).toFixed(3) : null,
    footSlideGLB_L: footSlide('gFtL'), footSlideGLB_R: footSlide('gFtR'),
    hpAfter: rows.length ? rows[rows.length - 1].hp : null,
    clipSeen: [...new Set(atk.map(r => r.clip).filter(Boolean))] };
}
function summariseGrapple(rows, grabbed) {
  const lock = rows.filter(r => r.stage === 1 && r.aState === 'grab');
  const late = lock.slice(Math.floor(lock.length / 2));
  const med = (arr) => { const a = arr.filter(v => v != null).sort((x, y) => x - y); return a.length ? +a[Math.floor(a.length / 2)].toFixed(3) : null; };
  const handErr = (hk) => late.map(r => Math.min(...[d3(r[hk], r.gOChest), d3(r[hk], r.gOHead), d3(r[hk], r.gOElL), d3(r[hk], r.gOShL)].filter(v => v != null)));
  const footSlide = (key) => { let s = 0; for (let i = 1; i < late.length; i++) { const a = late[i - 1][key], b = late[i][key]; if (a && b) s += Math.hypot(b.x - a.x, b.z - a.z); } return +s.toFixed(3); };
  return { grabbed, frames: rows.length, lockupFrames: lock.length,
    gapStart: lock.length ? lock[0].gap : null, gapLateMedian: med(late.map(r => r.gap)),
    aFace: late.length ? late[late.length - 1].aFace : null, oFace: late.length ? late[late.length - 1].oFace : null,
    facingDiffDeg: late.length ? Math.round(Math.abs(((late[late.length - 1].oFace - late[late.length - 1].aFace) * 180 / Math.PI + 540) % 360 - 180)) : null,
    handLtoVictimMedian: med(handErr('gHaL')), handRtoVictimMedian: med(handErr('gHaR')),
    victimHandLtoAttackerMedian: med(late.map(r => Math.min(...[d3(r.oHaL, r.gAChest), d3(r.oHaL, r.gAShL)].filter(v => v != null)))),
    victimHandRtoAttackerMedian: med(late.map(r => Math.min(...[d3(r.oHaR, r.gAChest), d3(r.oHaR, r.gAShL)].filter(v => v != null)))),
    footSlideAttL: footSlide('gFtL'), footSlideAttR: footSlide('gFtR'),
    footSlideVicL: footSlide('goFtL'), footSlideVicR: footSlide('goFtR'),
    gpos: [...new Set(lock.map(r => r.gpos))] };
}
