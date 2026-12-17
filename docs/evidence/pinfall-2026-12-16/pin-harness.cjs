// Bannon pinfall finish harness 2026-12-16. Real keyboard input only for gameplay:
// WASD approach, K heavy / L kick, G grapple -> J position -> K deliver,
// Shift+Space finisher at full momentum, S+Tab DOWN+ZONE pin cover.
// Capture-only (disclosed): phone-LOD arena GLB, procedural crowd on 2K layout,
// POTATO perf tier, same-key setArenaPreset guard, easiest difficulty, 600s rules
// backstop. Camera = game DEFAULT broadcast (closer framing fix under test).
const { chromium } = require('/home/hatch/workspace/bannon/work/tools/node_modules/playwright-core');
const http = require('http'), fs = require('fs'), path = require('path');
const REPO = '/home/hatch/workspace/bannon-lane-pinfall';
const OUT = __dirname;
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
const phases=[]; const phase=n=>{phases.push({t:+((Date.now()-t0)/1000).toFixed(1),name:n}); console.log(ts(),'PHASE',n);};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  const port=server.address().port;
  const proxy=process.env.https_proxy||process.env.HTTPS_PROXY||process.env.http_proxy;
  const browser=await chromium.launch({ executablePath:'/home/hatch/workspace/bannon-lane-pinfall/.browsers/chromium_headless_shell-1259/chrome-headless-shell-linux64/chrome-headless-shell', headless:true,
    proxy: proxy?{server:proxy,bypass:'127.0.0.1,localhost'}:undefined,
    args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required','--js-flags=--max-old-space-size=2048']});
  const ctx=await browser.newContext({ viewport:{width:640,height:360}, deviceScaleFactor:0.5,
    recordVideo:{dir:path.join(OUT,'video'), size:{width:320,height:180}} });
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
  const responses=[],pageErrs=[],consoleErrs=[];
  const rel=u=>{try{const x=new URL(u);return x.origin===`http://127.0.0.1:${port}`?decodeURIComponent(x.pathname).replace(/^\//,''):u;}catch(e){return u;}};
  page.on('response',r=>{const p=rel(r.url());responses.push({status:r.status(),path:p,t:+((Date.now()-t0)/1000).toFixed(1)}); if(/arena2k26/.test(p))phase('arena-glb '+r.status()+' '+p);});
  page.on('console',m=>{if(m.type()==='error')consoleErrs.push(m.text().slice(0,300));});
  page.on('pageerror',e=>pageErrs.push(String(e).slice(0,300)));
  const ev=async(fn,ms)=>Promise.race([page.evaluate(fn),sleep(ms||20000).then(()=>'EVAL-TIMEOUT')]).catch(e=>'EVAL-ERR '+e.message.split('\n')[0]);
  const arenaState=()=>ev(()=>({preset:window.ARENA_PRESET||null,
    arena2k:window.BANNON_ARENA_2K?window.BANNON_ARENA_2K.status():null,
    arenaLoadFailed:window.__arenaLoadFailed||null, guardSkips:window.__guardSkips||0}),15000);
  const fightState=()=>ev(()=>{ try{
    const F=(typeof fighters!=='undefined'&&fighters)?fighters:[];
    const meter=document.getElementById('subMeter');
    return { gameState:(typeof gameState!=='undefined')?gameState:null,
      camAngle:(typeof camAngle!=='undefined')?+camAngle.toFixed(3):null,
      camMode:(typeof CAM_CFG!=='undefined')?CAM_CFG.mode:null,
      camPos:(typeof camera!=='undefined'&&camera)?[+camera.position.x.toFixed(2),+camera.position.y.toFixed(2),+camera.position.z.toFixed(2)]:null,
      preset:window.ARENA_PRESET||null,
      arenaReady:!!(window.BANNON_ARENA_2K&&window.BANNON_ARENA_2K.status().ready),
      timer:(document.getElementById('timer')||{}).textContent||null,
      winnerName:(document.getElementById('winnerName')||{}).textContent||null,
      winnerShown:(()=>{const w=document.getElementById('winnerMenu');return !!(w&&!w.classList.contains('hidden'));})(),
      zoneLabel:(document.getElementById('zoneLabel')||{}).textContent||null,
      announce:(document.getElementById('announce-text')||{}).textContent||null,
      announceSub:(document.getElementById('announce-sub')||{}).textContent||null,
      official:(typeof window.__officialMatch!=='undefined')?window.__officialMatch:null,
      skipChip:!!document.getElementById('bannonSeqSkipAll'),
      pinActive:!!(meter&&meter._subActive), pinState:window.__pinState||null,
      hud:{p1:(document.getElementById('p1-name')||{}).textContent||null,p2:(document.getElementById('p2-name')||{}).textContent||null},
      fighters:F.slice(0,2).map(f=>({name:f.name,state:f.state,x:+f.x.toFixed(2),z:+f.z.toFixed(2),
        hp:Math.round(f.hp),maxHp:Math.round(f.maxHp),momentum:Math.round(f.momentum||0),finBank:f._finBank||0,attackPhase:+(f.attackPhase||0).toFixed(2),stamina:Math.round(f.stamina||0),maxStamina:Math.round(f.maxStamina||100),
        ragdoll:!!f.ragdoll,downStage:f.downStage||0,grappling:!!f.grappling,grappleStage:f.grappleStage||0,
        url:f.model&&f.model.userData?(f.model.userData.url||null):null,
        bones:f.__bonesCache||(f.model?(()=>{let b=0;f.model.traverse(o=>{if(o.isSkinnedMesh)b=Math.max(b,o.skeleton.bones.length);});f.__bonesCache=b;return b;})():0),
        down:!!(f.isDown&&f.isDown())}))};
  }catch(e){return{err:String(e).slice(0,200)};} },15000);
  const samples=[];
  const sample=async label=>{const st=await fightState();samples.push({t:+((Date.now()-t0)/1000).toFixed(1),label,st});return st;};
  const shot=async n=>{await page.screenshot({path:path.join(OUT,n),timeout:3000}).catch(e=>console.log('shot fail',n));console.log(ts(),'shot',n);};
  const dump=extra=>{try{fs.writeFileSync(path.join(OUT,'pin-log.json'),JSON.stringify({when:new Date().toISOString(),phases,samples: samples.filter((s,i)=>i%2===0||/pin|winner|finisher|down/.test(s.label)),responses,pageErrs,consoleErrs:[...new Set(consoleErrs)],...extra},null,1));}catch(e){}};
  setInterval(()=>dump({partial:true}),30000);

  phase('goto');
  try{await page.goto(`http://127.0.0.1:${port}/BANNON_v150.html`,{waitUntil:'commit',timeout:60000});}catch(e){console.log('goto note',e.message.split('\n')[0]);}
  let ready=false; const deadline=Date.now()+1200000;
  while(Date.now()<deadline){ await sleep(10000); const a=await arenaState();
    if(a&&typeof a==='object'){ console.log(ts(),'ARENA-WAIT',JSON.stringify(a).slice(0,300));
      if(a.arena2k&&a.arena2k.ready){ready=true;phase('ARENA-READY preset='+a.preset);break;}
      if(a.arenaLoadFailed){phase('ARENA-LOAD-FAILED');break;} } }
  if(!ready){dump({partial:false,ready});await ctx.close();await browser.close();server.close();return;}
  await shot('01-arena-ready.png');
  phase('start-fight');
  const sr=await ev(()=>{ window.MATCH_SETUP={p1Name:'BANNON',p2Name:'TITAN',p1Control:'YOU',p2Control:'CPU'};
    window.MATCH_RULES={time:'INF',rounds:'SINGLE',koWin:false}; try{difficulty=0;}catch(e){}
    if(typeof window.startFight==='function'){window.startFight();return 'startFight preset='+window.ARENA_PRESET;} return 'no-startFight'; },90000);
  phase('start-fight-result '+sr);
  let bound=false; const bindDeadline=Date.now()+600000;
  while(Date.now()<bindDeadline){ await sleep(4000); const st=await sample('wait-bind');
    if(st&&st.fighters&&st.fighters.length===2&&st.fighters.every(f=>f.url)){bound=true;
      phase('BOTH-BOUND '+st.fighters.map(f=>f.name+'='+f.url+' bones='+f.bones).join(' | '));break;} }
  if(!bound){dump({partial:false,ready,bound});await ctx.close();await browser.close();server.close();return;}
  // entrances on camera ~25s, then game's own SKIP chip
  phase('ENTRANCES-START'); const entStart=Date.now(); let entShots=0;
  while(Date.now()-entStart<180000){ await sleep(5000); const st=await sample('entrance');
    if(entShots<2){await shot('02-entrance-'+entShots+'.png');entShots++;}
    if(st&&st.official===true){phase('ENTRANCES-DONE official');break;}
    if(Date.now()-entStart>25000&&st&&st.skipChip){phase('ENTRANCES-SKIP game chip after 25s on camera');
      await ev(()=>{const c=document.getElementById('bannonSeqSkipAll');if(c)c.click();return 'clicked';},30000);
      await sleep(6000);break;}
    if(st&&!st.skipChip&&Date.now()-entStart>30000){phase('ENTRANCES-DONE no chip');break;} }
  await sleep(4000);
  let st=await sample('settled'); await shot('03-match-settled-defaultcam.png');
  phase('CAMERA default mode='+(st&&st.camMode)+' camPos='+JSON.stringify(st&&st.camPos));

  const dist=s=>(s&&s.fighters&&s.fighters.length===2)?Math.hypot(s.fighters[0].x-s.fighters[1].x,s.fighters[0].z-s.fighters[1].z):null;
  function keysToward(s){ const cam=(s&&s.camAngle!=null)?s.camAngle:Math.PI/2;
    const [a,b]=s.fighters; let dx=b.x-a.x,dz=b.z-a.z; const len=Math.hypot(dx,dz)||1; dx/=len;dz/=len;
    const strafe=dx*Math.sin(cam)+dz*(-Math.cos(cam)), fwd=dx*(-Math.cos(cam))+dz*(-Math.sin(cam));
    const keys=[]; if(strafe>0.3)keys.push('d');else if(strafe<-0.3)keys.push('a');
    if(fwd>0.3)keys.push('w');else if(fwd<-0.3)keys.push('ArrowDown');
    if(!keys.length)keys.push(strafe>=0?'d':'a'); return keys; }
  async function hold(keys,ms,label){ phase('INPUT '+label+' keys='+keys.join('+')+' '+ms+'ms');
    for(const k of keys)await page.keyboard.down(k).catch(()=>{});
    await sleep(ms);
    for(const k of keys)await page.keyboard.up(k).catch(()=>{}); }

  let pinAttempts=0,pinCountsSeen=[],winnerSeen=false,finisherCount=0,grappleCount=0,strikeCount=0,downSeen=0,lastAnnounce='';
  const seenCounts=new Set();
  const fightDeadline=Date.now()+1500000;
  let cycle=0,lastP2Hp=null,stall=0,centreTries=0,gateTries=0;
  while(Date.now()<fightDeadline){
    cycle++;
    st=await sample('loop');
    if(!st||!st.fighters||st.fighters.length<2){await sleep(2000);continue;}
    const [p1,p2]=st.fighters, d=dist(st);
    if(st.announce&&st.announce!==lastAnnounce){lastAnnounce=st.announce;phase('ANNOUNCE '+st.announce+' / '+(st.announceSub||''));}
    if(st.gameState==='winner'||st.winnerShown){winnerSeen=true;phase('WINNER '+st.winnerName+' announce='+st.announce);break;}
    if(st.pinActive){ const c=st.pinState?st.pinState.count:null;
      if(c!=null&&!seenCounts.has(pinAttempts+':'+c)){seenCounts.add(pinAttempts+':'+c);pinCountsSeen.push(c);
        phase('PIN-COUNT '+c+' label='+(st.pinState&&st.pinState.label)+' announce='+st.announce);
        await shot('pin-count-'+pinAttempts+'-'+c+'.png');}
      if(p1.state==='pinnedDown'){ phase('INPUT kickout mash Tab x12');
        for(let i=0;i<12;i++){ await page.keyboard.press('Tab').catch(()=>{}); await sleep(160); } }
      await sleep(250); continue; }
    const oppDown=(p2.state==='down'||p2.state==='falling'||p2.ragdoll);
    if(oppDown) downSeen++;
    // PIN: opponent down, get close fast and cover
    if(oppDown&&!['pinnedDown','grabbed','deliver'].includes(p1.state)){
      // Only fire ZONE when the game's own pin gate can accept it (opponent
      // state exactly 'down', distance <1.1). Firing s+Tab while the opponent
      // is merely falling, or from >1.1 near the ropes, falls through to
      // zoneAction ring-exit and puts the player on the apron (measured
      // 2026-12-17: finisher downed TITAN, pin spam exited the ring).
      if(p2.state==='down'&&d<1.0){
        pinAttempts++; phase('INPUT pin attempt='+pinAttempts+' keys=s+Tab dist='+d.toFixed(2)+' zone='+st.zoneLabel+' p2hp='+p2.hp+'/'+p2.maxHp);
        await page.keyboard.down('s').catch(()=>{}); await sleep(350);
        await page.keyboard.press('Tab').catch(()=>{}); await sleep(500);
        await page.keyboard.up('s').catch(()=>{});
        st=await sample('pin-after-'+pinAttempts);
        phase('PIN-STATE active='+st.pinActive+' p1='+st.fighters[0].state+' p2='+st.fighters[1].state+' pinState='+JSON.stringify(st.pinState));
        await shot('10-pin-'+pinAttempts+'.png'); continue;
      }
      if(d>0.9){ await hold(keysToward(st),650,'pin-approach'); continue; }
      await sleep(400); continue;
    }
    if(['down','getup','grabbed','stun','falling','stumble','hurt','flinch'].includes(p1.state)||p1.ragdoll){
      await page.keyboard.press('f').catch(()=>{}); await sleep(600);
      await page.keyboard.press('j').catch(()=>{}); await sleep(900); continue; }
    if(p1.grappling){ // finish the grapple: position then deliver
      if(p1.grappleStage<=1){phase('INPUT grapple-position j');await page.keyboard.press('j').catch(()=>{});await sleep(1500);}
      else {phase('grapple carry wait stage='+p1.grappleStage);await sleep(2600);}
      continue; }
    if(d>1.15){ if(['idle','walk'].includes(p1.state)) await hold(keysToward(st),1600,'approach'); else await sleep(800); continue; }
    if(['idle','walk'].includes(p1.state)&&(Math.abs(p1.x)>1.45||Math.abs(p1.z)>1.45)&&centreTries<6){ centreTries++; // capped: unlimited retreat oscillated approach/centre with no strikes (2026-12-17) // keep whole fight central: corner drift gave rope-break pins at victim z=-1.87 (threshold 1.83) repeatedly 2026-12-17
      phase('CENTRE retreat from ropes p1='+p1.x+','+p1.z);
      const cam=st.camAngle||Math.PI/2; let dx=-p1.x,dz=-p1.z; const len=Math.hypot(dx,dz)||1;dx/=len;dz/=len;
      const strafe=dx*Math.sin(cam)+dz*(-Math.cos(cam)),fwd=dx*(-Math.cos(cam))+dz*(-Math.sin(cam));
      const keys=[]; if(strafe>0.3)keys.push('d');else if(strafe<-0.3)keys.push('a');
      if(fwd>0.3)keys.push('w');else if(fwd<-0.3)keys.push('ArrowDown');
      await hold(keys.length?keys:['a'],1800,'centre'); continue; }
    if(!['idle','walk','attack'].includes(p1.state)){ await sleep(700); continue; }
    if(p1.momentum>=100||(p1.finBank||0)>=1){
      // Finisher ready: never fall through to strikes (measured 2026-12-17:
      // mom=100 for 800s+, 52 strikes, HP floor 5500, finisher never fired
      // because centre gate failed in the corner and strikes kept looping).
      phase('FINISHER-GATE state='+p1.state+' p1='+p1.x+','+p1.z+' p2='+p2.x+','+p2.z+' stamina='+p1.stamina+'/'+p1.maxStamina);
      if(p1.state==='attack'){ await sleep(900); continue; }
      if(!['idle','walk'].includes(p1.state)){ await sleep(700); continue; }
      if(gateTries<=30&&(Math.abs(p1.x)>=1.4||Math.abs(p1.z)>=1.2||Math.abs(p2.x)>=1.9||Math.abs(p2.z)>=1.4)){ // rope-break z threshold is ARENA_HALF*0.72-0.32=1.83; victim z=-1.88 broke the pin 2026-12-17
        // Centre both fighters before firing: finisher at p2 z=-2.59 gave
        // rope-break covers and pinAttempts=0 (2026-12-17). Retreat player
        // to centre; CPU follows. Never strike while finisher is ready.
        const cam=st.camAngle||Math.PI/2; let dx=-p1.x,dz=-p1.z; const len=Math.hypot(dx,dz)||1;dx/=len;dz/=len;
        const strafe=dx*Math.sin(cam)+dz*(-Math.cos(cam)),fwd=dx*(-Math.cos(cam))+dz*(-Math.sin(cam));
        const keys=[]; if(strafe>0.3)keys.push('d');else if(strafe<-0.3)keys.push('a');
        if(fwd>0.3)keys.push('w');else if(fwd<-0.3)keys.push('ArrowDown');
        gateTries++; await hold(keys.length?keys:['a'],1800,'centre-finisher'); continue; }
      if(p1.stamina<p1.maxStamina*0.90){ phase('REST for finisher lift stamina='+p1.stamina+'/'+p1.maxStamina); await sleep(4000); continue; }
      // Fire here, regardless of opponent rope distance: the later finisher
      // check re-gates on p2<2.2 and falls through to strikes (measured
      // 2026-12-17 gate p2=2.39,1.18 -> strike #21 at mom=100). Rope risk is
      // handled by the pin gate: ZONE only fires when opponent is exactly
      // 'down' within 1.0, so cover input cannot exit the ring.
      gateTries=0; finisherCount++; phase('INPUT FINISHER shift+space #'+finisherCount+' p2hp='+p2.hp+' bank='+(p1.finBank||0)+' mom='+p1.momentum+' p1='+p1.x+','+p1.z+' p2='+p2.x+','+p2.z);
      await page.keyboard.down('Shift').catch(()=>{}); await sleep(250);
      await page.keyboard.press('Space').catch(()=>{}); await sleep(400);
      await page.keyboard.up('Shift').catch(()=>{});
      await shot('finisher-'+finisherCount+'.png'); await sleep(2500); continue;
    }
    // in range, standing opponent: offense (player strikes instant-chain while stamina holds)
    if(p1.momentum>=50&&p1.momentum<100&&(p1.finBank||0)<1&&cycle%3===0&&['idle','walk'].includes(p1.state)){
      phase('INPUT SIGNATURE shift+j mom='+p1.momentum+' p2hp='+p2.hp);
      await page.keyboard.down('Shift').catch(()=>{}); await sleep(200);
      await page.keyboard.press('j').catch(()=>{}); await sleep(300);
      await page.keyboard.up('Shift').catch(()=>{}); await sleep(2500); continue; }
    if(((p1.finBank||0)>=1||p1.momentum>=100)&&['idle','walk'].includes(p1.state)&&Math.abs(p1.x)<2.0&&Math.abs(p1.z)<2.0&&Math.abs(p2.x)<2.2&&Math.abs(p2.z)<2.2){
      finisherCount++; phase('INPUT FINISHER shift+space #'+finisherCount+' p2hp='+p2.hp+' bank='+(p1.finBank||0)+' mom='+p1.momentum);
      await page.keyboard.down('Shift').catch(()=>{}); await sleep(250);
      await page.keyboard.press('Space').catch(()=>{}); await sleep(400);
      await page.keyboard.up('Shift').catch(()=>{});
      await shot('finisher-'+finisherCount+'.png'); await sleep(2500); continue;
    }
    if(lastP2Hp!=null&&p2.hp>=lastP2Hp)stall++;else stall=0; lastP2Hp=p2.hp;
    if(stall>=4){ stall=0; phase('REPOSITION circle (strikes whiffing, facing)');
      const cam=st.camAngle||Math.PI/2; const [a2,b2]=st.fighters;
      let dx=-(b2.z-a2.z),dz=(b2.x-a2.x); const len=Math.hypot(dx,dz)||1;dx/=len;dz/=len;
      const strafe=dx*Math.sin(cam)+dz*(-Math.cos(cam)),fwd=dx*(-Math.cos(cam))+dz*(-Math.sin(cam));
      const keys=[]; if(strafe>0.3)keys.push('d');else if(strafe<-0.3)keys.push('a');
      if(fwd>0.3)keys.push('w');else if(fwd<-0.3)keys.push('ArrowDown');
      await hold(keys.length?keys:['a'],2400,'circle'); continue; }
    const pick=cycle%9;
    if(pick===99){ grappleCount++; phase('INPUT grapple g #'+grappleCount+' dist='+d.toFixed(2));
      await page.keyboard.press('g').catch(()=>{}); await sleep(2200); continue; }
    const k=(pick===1||pick===4)?'l':'k'; strikeCount++;
    phase('INPUT strike '+k+' #'+strikeCount+' dist='+d.toFixed(2)+' p2hp='+p2.hp+' mom='+p1.momentum);
    await page.keyboard.press(k).catch(()=>{});
    // short wait, but break early if opponent drops (pin window is ~2.6s game time)
    for(let w=0;w<10;w++){ await sleep(500); const s2=await fightState();
      if(s2&&s2.fighters&&(s2.fighters[1].state==='down'||s2.fighters[1].ragdoll))break;
      if(s2&&s2.fighters&&(['idle','walk'].includes(s2.fighters[0].state)||s2.fighters[0].attackPhase>0.75)&&w>=3)break; }
    
  }
  phase('FIGHT-END winner='+winnerSeen+' pinAttempts='+pinAttempts+' counts='+JSON.stringify(pinCountsSeen)+' finishers='+finisherCount+' grapples='+grappleCount+' strikes='+strikeCount+' downSamples='+downSeen);
  await sleep(6000); st=await sample('winner-final'); await shot('11-winner.png');
  const arenaFinal=await arenaState(); phase('ARENA-FINAL '+JSON.stringify(arenaFinal).slice(0,300));
  const uniq=[...new Map(responses.map(r=>[r.status+' '+r.path,r])).values()];
  const byStatus={}; for(const r of responses)byStatus[r.status]=(byStatus[r.status]||0)+1;
  dump({partial:false,ready,bound,pinAttempts,pinCountsSeen,winnerSeen,finisherCount,grappleCount,strikeCount,downSeen,arenaFinal,totalResponses:responses.length,byStatus,notFound:uniq.filter(r=>r.status===404).map(r=>r.path).sort()});
  console.log(ts(),'TOTAL',responses.length,JSON.stringify(byStatus));
  console.log('404s:',uniq.filter(r=>r.status===404).map(r=>r.path).join(' | '));
  await ctx.close(); await browser.close(); server.close();
  console.log('video dir:',fs.readdirSync(path.join(OUT,'video')));
})().catch(e=>{console.error('FATAL',e);process.exit(1);});
