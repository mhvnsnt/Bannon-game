// Bannon locomotion core-fix harness 2026-12-17. Real keyboard input: idle, walk toward,
// strafe both sides, backpedal, R+move run. In-page rAF sampler records fighter state,
// ANIMFIX mode (hash/rate), foot world positions, facing. Capture-only (disclosed):
// phone-LOD arena GLB, procedural crowd on 2K layout, POTATO perf tier, easiest difficulty,
// opponent passive via __godWithinRoam after entrances so locomotion is measured clean.
const { chromium } = require('/home/hatch/workspace/bannon/work/tools/node_modules/playwright-core');
const http = require('http'), fs = require('fs'), path = require('path');
const REPO = path.resolve(__dirname, '../../..');
const OUT = __dirname;
const P1 = process.env.P1 || 'BANNON', P2 = process.env.P2 || 'TITAN', TAG = process.env.TAG || 'main';
const MIME = { '.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.json':'application/json','.glb':'model/gltf-binary','.gltf':'model/gltf+json','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.css':'text/css','.mp3':'audio/mpeg','.wav':'audio/wav','.ogg':'audio/ogg','.m4a':'audio/mp4','.svg':'image/svg+xml','.wasm':'application/wasm','.txt':'text/plain','.bin':'application/octet-stream','.gz':'application/gzip' };
const server = http.createServer((req,res)=>{
  let p = decodeURIComponent(req.url.split('?')[0]); if (p==='/') p='/BANNON_v150.html';
  const f = path.join(REPO, p.replace(/^\//,''));
  if (!f.startsWith(REPO) || !fs.existsSync(f) || fs.statSync(f).isDirectory()){ res.writeHead(404); res.end('nf'); return; }
  const size = fs.statSync(f).size, type = MIME[path.extname(f).toLowerCase()]||'application/octet-stream';
  const range = req.headers.range && req.headers.range.match(/bytes=(\d+)-(\d*)/);
  if (range){ const s=+range[1], e=range[2]?+range[2]:size-1;
    res.writeHead(206,{'Content-Type':type,'Content-Range':`bytes ${s}-${e}/${size}`,'Accept-Ranges':'bytes','Content-Length':e-s+1,'Access-Control-Allow-Origin':'*'});
    fs.createReadStream(f,{start:s,end:e}).pipe(res);
  } else { res.writeHead(200,{'Content-Type':type,'Content-Length':size,'Accept-Ranges':'bytes','Access-Control-Allow-Origin':'*','Cache-Control':'no-store'});
    fs.createReadStream(f).pipe(res); }
});
const t0=Date.now(), ts=()=>((Date.now()-t0)/1000).toFixed(1)+'s';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const log=(...a)=>console.log(ts(),...a);
(async()=>{
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  const port=server.address().port;
  const proxy=process.env.https_proxy||process.env.HTTPS_PROXY||process.env.http_proxy;
  const browser=await chromium.launch({ executablePath:'/home/hatch/.cache/ms-playwright/chromium_headless_shell-1148/chrome-linux/headless_shell', headless:true,
    proxy: proxy?{server:proxy,bypass:'127.0.0.1,localhost'}:undefined,
    args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required','--js-flags=--max-old-space-size=2048']});
  const ctx=await browser.newContext({ viewport:{width:640,height:360}, deviceScaleFactor:0.5,
    recordVideo:{dir:path.join(OUT,'video-'+TAG), size:{width:480,height:270}} });
  const page=await ctx.newPage();
  await page.addInitScript(()=>{ try{
      localStorage.setItem('bannon_arena_2k26_lod','phone');
      localStorage.setItem('bannon_crowd_mode','2k');
      localStorage.setItem('bannon_match_rules', JSON.stringify({time:'INF',rounds:'SINGLE',koWin:false}));
    }catch(e){}
    window.CROWD_LOD_MAX=4; window.BANNON_PERF_TIER=4; window.BANNON_PERF_AUTO=false;
    const __gi=setInterval(()=>{ try{
      if (typeof window.setArenaPreset!=='function'||window.setArenaPreset.__guarded) return;
      const orig=window.setArenaPreset;
      window.setArenaPreset=function(name){ try{ if(name===window.ARENA_PRESET&&window.BANNON_ARENA_2K&&window.BANNON_ARENA_2K.status().ready){window.__guardSkips=(window.__guardSkips||0)+1;return;} }catch(e){} return orig.call(this,name); };
      window.setArenaPreset.__guarded=true;
    }catch(e){} },500);
  });
  const pageErrs=[]; page.on('pageerror',e=>pageErrs.push(String(e).slice(0,300)));
  const ev=async(fn,arg,ms)=>Promise.race([page.evaluate(fn,arg),sleep(ms||30000).then(()=>'EVAL-TIMEOUT')]).catch(e=>'EVAL-ERR '+e.message.split('\n')[0]);
  log('goto');
  try{await page.goto(`http://127.0.0.1:${port}/BANNON_v150.html`,{waitUntil:'commit',timeout:60000});}catch(e){log('goto note',e.message.split('\n')[0]);}
  let ready=false; const deadline=Date.now()+600000;
  while(Date.now()<deadline){ await sleep(8000);
    const a=await ev(()=>({preset:window.ARENA_PRESET||null,ready:!!(window.BANNON_ARENA_2K&&window.BANNON_ARENA_2K.status().ready),failed:window.__arenaLoadFailed||null}),null,15000);
    if(a&&typeof a==='object'){ log('ARENA-WAIT',JSON.stringify(a)); if(a.ready){ready=true;break;} if(a.failed)break; } }
  if(!ready){ log('ARENA NOT READY'); await ctx.close(); await browser.close(); server.close(); process.exit(2); }
  const sr=await ev(([p1,p2])=>{ window.MATCH_SETUP={p1Name:p1,p2Name:p2,p1Control:'YOU',p2Control:'CPU'};
    window.MATCH_RULES={time:'INF',rounds:'SINGLE',koWin:false}; try{difficulty=0;}catch(e){}
    if(typeof window.startFight==='function'){window.startFight();return 'startFight preset='+window.ARENA_PRESET;} return 'no-startFight'; },[P1,P2],90000);
  log('start',sr);
  const fightState=()=>ev(()=>{ try{ const F=(typeof fighters!=='undefined'&&fighters)?fighters:[];
    return { gameState:(typeof gameState!=='undefined')?gameState:null, camAngle:(typeof camAngle!=='undefined')?camAngle:null,
      official:(typeof window.__officialMatch!=='undefined')?window.__officialMatch:null,
      skipChip:!!document.getElementById('bannonSeqSkipAll'),
      hud:{p1:(document.getElementById('p1-name')||{}).textContent||null,p2:(document.getElementById('p2-name')||{}).textContent||null},
      fighters:F.slice(0,2).map(f=>({name:f.name,state:f.state,x:f.x,z:f.z,running:!!f.running,
        url:f.model&&f.model.userData?(f.model.userData.url||null):null,
        rig2k:!!(f.model&&f.model.userData&&f.model.userData.rig2k),
        mapped:!!(f.model&&f.model.userData&&f.model.userData.mapped)}))};
  }catch(e){return{err:String(e).slice(0,200)};} },null,15000);
  let bound=false; const bd=Date.now()+600000;
  while(Date.now()<bd){ await sleep(4000); const st=await fightState();
    log('BIND-WAIT',JSON.stringify(st).slice(0,300));
    if(st&&st.fighters&&st.fighters.length===2&&st.fighters.every(f=>f.url)){bound=true;log('BOUND',JSON.stringify(st.fighters));break;} }
  if(!bound){ log('NOT BOUND'); await ctx.close(); await browser.close(); server.close(); process.exit(3); }
  const entStart=Date.now();
  while(Date.now()-entStart<240000){ await sleep(5000); const st=await fightState();
    if(st&&st.official===true){log('ENTRANCES-DONE official');break;}
    if(Date.now()-entStart>25000&&st&&st.skipChip){ log('ENTRANCES-SKIP chip');
      await ev(()=>{const c=document.getElementById('bannonSeqSkipAll');if(c)c.click();return 'clicked';},null,30000);
      await sleep(6000);break;}
    if(st&&!st.skipChip&&Date.now()-entStart>40000){log('ENTRANCES-DONE no chip');break;} }
  await sleep(4000);
  // passive opponent + sampler
  await ev(()=>{ window.__godWithinRoam=true; window.__loco=[]; window.__phase='boot';
    const F=fighters[0];
    const bones={}; F.model.traverse(o=>{ if(o.isBone&&(o.name==='J_Foot_L'||o.name==='J_Foot_R'||o.name==='J_Toe_L'||o.name==='J_Toe_R')) bones[o.name]=o; });
    window.__locoBones=Object.keys(bones);
    const v=new THREE.Vector3();
    (function tick(){ requestAnimationFrame(tick);
      try{ const f=fighters[0], o=fighters[1]; if(!f||!f.model) return;
        const foot=n=>{ const b=bones[n]; if(!b) return null; b.getWorldPosition(v); return [+v.x.toFixed(3),+v.y.toFixed(3),+v.z.toFixed(3)]; };
        const mode=window.BANNON_ANIMFIX?window.BANNON_ANIMFIX.mode(f):null;
        window.__loco.push({ t:performance.now()/1000, phase:window.__phase, state:f.state, running:!!f.running,
          x:+f.x.toFixed(3), z:+f.z.toFixed(3), ox:o?+o.x.toFixed(3):null, oz:o?+o.z.toFixed(3):null,
          rotY:+f.model.rotation.y.toFixed(3), mode:mode?mode.kind+':'+mode.hash.slice(0,8):null,
          rate:mode?+mode.rate.toFixed(3):null, clipT:mode?+mode.t.toFixed(3):null,
          fL:foot('J_Foot_L'), fR:foot('J_Foot_R'), tL:foot('J_Toe_L'), tR:foot('J_Toe_R'),
          mxRole:(f._mx&&f._mx.P)?f._mx.P.role+':'+f._mx.P.hash.slice(0,8):null,
          mxRate:(f._mx&&f._mx.P)?+f._mx.P.rate.toFixed(3):null });
        if(window.__loco.length>20000) window.__loco.splice(0,5000);
      }catch(e){}
    })();
    return 'sampler on bones='+window.__locoBones.join(',');
  },null,30000).then(r=>log('SAMPLER',r));
  const shot=async n=>{await page.screenshot({path:path.join(OUT,TAG+'-'+n),timeout:5000}).catch(e=>log('shot fail',n));log('shot',n);};
  await shot('00-settled.png');
  function keysFor(st,dx,dz){ const cam=(st&&st.camAngle!=null)?st.camAngle:Math.PI/2;
    const len=Math.hypot(dx,dz)||1; dx/=len; dz/=len;
    const strafe=dx*Math.sin(cam)+dz*(-Math.cos(cam)), fwd=dx*(-Math.cos(cam))+dz*(-Math.sin(cam));
    const keys=[]; if(strafe>0.3)keys.push('d');else if(strafe<-0.3)keys.push('a');
    if(fwd>0.3)keys.push('w');else if(fwd<-0.3)keys.push('ArrowDown');
    if(!keys.length)keys.push(strafe>=0?'d':'a'); return keys; }
  async function phase(name,ms,dirFn,extraKeys){
    let st=null; for(let i=0;i<20;i++){ st=await fightState(); if(st&&st.fighters&&st.fighters.length===2)break; await sleep(3000); } const [a,b]=st.fighters;
    let dx=0,dz=0; if(dirFn){ const d=dirFn(a,b); dx=d[0]; dz=d[1]; }
    const keys=dirFn?keysFor(st,dx,dz):[];
    if(extraKeys)keys.push(...extraKeys);
    await ev(n=>{window.__phase=n;},name,10000);
    log('PHASE',name,'keys',keys.join('+')||'none','from',a.x.toFixed(2),a.z.toFixed(2),'opp',b.x.toFixed(2),b.z.toFixed(2),'cam',st.camAngle&&st.camAngle.toFixed(2));
    for(const k of keys)await page.keyboard.down(k).catch(()=>{});
    await sleep(ms/2); await shot(name+'.png'); await sleep(ms/2);
    for(const k of keys)await page.keyboard.up(k).catch(()=>{});
    await sleep(600);
  }
  const toward=(a,b)=>[b.x-a.x,b.z-a.z], away=(a,b)=>[a.x-b.x,a.z-b.z];
  const perpL=(a,b)=>{const dx=b.x-a.x,dz=b.z-a.z;return[-dz,dx];};
  const perpR=(a,b)=>{const dx=b.x-a.x,dz=b.z-a.z;return[dz,-dx];};
  await phase('idle',4000,null);
  await phase('walk-toward',3500,toward);
  await phase('strafe-a',3500,perpL);
  await phase('strafe-b',3500,perpR);
  await phase('backpedal',3500,away);
  await phase('walk-toward2',3000,toward);
  await phase('run-away',4000,away,['r']);
  await phase('run-toward',4000,toward,['r']);
  await phase('idle2',3000,null);
  const data=await ev(()=>({samples:window.__loco, bones:window.__locoBones,
    stats:window.BANNON_ANIMFIX?window.BANNON_ANIMFIX.stats():null,
    version:window.BANNON_ANIMFIX?window.BANNON_ANIMFIX.version:null,
    config:window.BANNON_ANIMFIX?window.BANNON_ANIMFIX.config:null}),null,60000);
  const st=await fightState();
  fs.writeFileSync(path.join(OUT,'loco-log-'+TAG+'.json'),JSON.stringify({when:new Date().toISOString(),p1:P1,p2:P2,pageErrs,finalState:st,...data},null,1));
  log('DONE samples',data&&data.samples?data.samples.length:0,'version',data&&data.version);
  log('STATS',JSON.stringify(data&&data.stats).slice(0,600));
  await ctx.close(); await browser.close(); server.close();
})().catch(e=>{console.error('FATAL',e);process.exit(1);});
