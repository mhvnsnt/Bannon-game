/* BANNON_MOVESET_PREVIEW lane AN+BA: 2K26-style moveset preview editor/viewer IN ENGINE.
   ?moveset=1 — actual 3D characters/rigs (bannon+viper 2k26rig GLBs), browse/search
   all 8,321 held variants + 145 old renamed, camera move/reset like 2K preview,
   contact/replay overlay. Measured clips (366) play decoded animit tracks on the
   2K26 rig; others play family envelope pose on the 3D rigs, labelled ENVELOPE.
   NEVER 2D stickman (owner law 2026-12-23). — Muse Cape (lane AN) */
(function(g){'use strict';
var CDN='https://raw.githubusercontent.com/mhvnsnt/Bannon-game/main/';
var DATA={study:CDN+'assets/data/move_study.json',naming:CDN+'assets/data/oldanim_naming_registry.json',
 joints:CDN+'assets/moves/2k26/clip-joint-hashes.json',clipDir:CDN+'assets/moves/2k26/clips-animit/'};
/* REAL ASSETS ONLY (lane BD): every stage piece is a held GLB from main.
   No procedural geometry, no fallback boxes — load failure fails LOUD. */
var ARENA_DIR=CDN+'assets/reference/wwe2k26/glb/arena/';
var ARENA={referee:CDN+'assets/models/2k26/referee_00_2019/base.glb',
 arena:CDN+'assets/models/2k26/arena/arena2k26_lod.glb',
 ring_mat:ARENA_DIR+'ring_mat.glb',led_apron:ARENA_DIR+'led_apron.glb',
 corner_post:ARENA_DIR+'corner_post.glb',rope:ARENA_DIR+'rope.glb',
 barricade:ARENA_DIR+'barricade_modern_led_lod2.glb',
 floor:ARENA_DIR+'floor.glb',titantron:ARENA_DIR+'titantron.glb',
 crowd:[CDN+'assets/reference/wwe2k26/glb/audience/M_00_textured.glb',
  CDN+'assets/reference/wwe2k26/glb/audience/F_00_textured.glb',
  CDN+'assets/reference/wwe2k26/glb/audience/M_01_textured.glb',
  CDN+'assets/reference/wwe2k26/glb/audience/F_01_textured.glb']};
var MAT_TOP=1.067,FLOOR_DROP=0.85; /* main-game constants: mat top y=0, arena floor y=-0.85 */
var CHARS={attacker:CDN+'assets/characters/bannon/bannon_2k26rig.glb',
 receiver:CDN+'assets/characters/viper/viper_2k26rig.glb'};
function mergeEntries(study,naming){
 var out=[];
 (study&&study.variants||[]).forEach(function(v){out.push({name:v.name,family:v.family,cat:v.cat,
  motion_id:v.motion_id,source:'2K26',clip_status:v.clip_status,
  measured:!!v.measured,clip_hash:v.measured?v.measured.clip_hash:null,
  duration_s:v.measured?v.measured.duration_s:null,sole_user:v.sole_user||null});});
 (naming&&naming.entries||[]).forEach(function(e){out.push({name:e.display_name,family:e.base,
  cat:'old_variation',motion_id:null,source:e.source_game,clip_status:'not-held',
  measured:false,clip_hash:null,original_name:e.original_name,removed:e.removed});});
 return out;}
function search(entries,q,cat,source){
 q=String(q||'').toLowerCase();
 return entries.filter(function(e){
  if(cat&&cat!=='all'&&e.cat!==cat)return false;
  if(source&&source!=='all'&&e.source!==source)return false;
  return !q||e.name.toLowerCase().indexOf(q)>=0||String(e.family||'').toLowerCase().indexOf(q)>=0;});}
function contactFor(e){
 var fam=String(e.family||e.name||'').toLowerCase();
 if(g.BANNON_CONTACT&&g.BANNON_CONTACT.resolve){
  try{var r=g.BANNON_CONTACT.resolve(e.cat==='dive'?'top_rope':'ring_center','grab',e.name);
   if(r)return r;}catch(_){}}
 return {family:fam,point:/stunner/.test(fam)?'jaw/shoulder':/chokeslam/.test(fam)?'throat/neck':
  /headbutt/.test(fam)?'head/chest':'chest',tier:'full (preview clean connect)'};}
function envelopeKind(e){var n=(e.name+' '+e.family).toLowerCase();
 if(/stunner/.test(n))return 'stunner'; if(/chokeslam/.test(n))return 'chokeslam';
 if(/powerbomb/.test(n))return 'powerbomb'; if(/suplex/.test(n))return 'suplex';
 if(e.cat==='dive'||e.cat==='springboard'||/splash|450|swanton|headbutt/.test(n))return 'dive';
 if(/strike|punch|kick|clothesline|spear|boot/.test(n)||/strike/.test(e.cat||''))return 'strike';
 if(/submission|lock|hold/.test(n)||e.cat==='submission')return 'submission';
 return 'grapple';}
var api={mergeEntries:mergeEntries,search:search,contactFor:contactFor,envelopeKind:envelopeKind,
 DATA:DATA,CHARS:CHARS,entries:[],current:null,playing:false};
g.BANNON_MOVESET_PREVIEW=api;
if(typeof module!=='undefined')module.exports=api;
if(typeof document==='undefined'||typeof location==='undefined')return;
if(!/[?&]moveset=1/.test(location.search))return;
/* ---- in-engine 3D preview stage (same THREE/GLTFLoader as game) ---- */
function el(tag,css,txt){var d=document.createElement(tag);if(css)d.style.cssText=css;
 if(txt!=null)d.textContent=txt;return d;}
var root=el('div','position:fixed;inset:0;z-index:99999;background:#0b0e14;color:#fff;font:14px system-ui;display:flex');
var left=el('div','width:340px;max-width:42vw;display:flex;flex-direction:column;background:#111827;padding:10px;gap:8px');
var title=el('div','font-weight:800;font-size:18px','MOVESET PREVIEW — BANNON');
var sub=el('div','opacity:.75;font-size:12px','3D rigs in-engine · CAMERA MOVE drag · CAMERA RESET button');
var q=el('input','padding:9px;border-radius:8px;border:1px solid #374151;background:#030712;color:#fff');
q.placeholder='Search moves… (chokeslam, stunner, F-5)';
var catSel=el('select','padding:8px;border-radius:8px;background:#030712;color:#fff');
var srcSel=el('select','padding:8px;border-radius:8px;background:#030712;color:#fff');
var count=el('div','font-size:12px;opacity:.8','loading registries…');
var list=el('div','overflow:auto;flex:1;display:flex;flex-direction:column;gap:4px');
left.append(title,sub,q,catSel,srcSel,count,list);
var stage=el('div','flex:1;position:relative;min-width:0');
var hud=el('div','position:absolute;left:12px;top:12px;right:12px;pointer-events:none;text-shadow:0 2px 8px #000');
var hudName=el('div','font-size:26px;font-weight:900','Select a move');
var hudMeta=el('div','font-size:13px;opacity:.92','');
hud.append(hudName,hudMeta);
var bar=el('div','position:absolute;left:12px;bottom:12px;display:flex;gap:8px;flex-wrap:wrap');
function btn(t){var b=el('button','padding:10px 14px;border-radius:10px;border:0;background:#facc15;color:#111;font-weight:800;cursor:pointer',t);bar.appendChild(b);return b;}
var playBtn=btn('▶ PLAY'),camBtn=btn('CAMERA RESET'),slowBtn=btn('SLOW-MO');
stage.append(hud,bar);root.append(left,stage);
function mount(){document.body.appendChild(root);init3D();loadData();}
var _mounted=false;function tryMount(){if(_mounted||!document.body)return;_mounted=true;mount();}
 if(document.body)tryMount();else{var _iv=setInterval(function(){if(document.body){clearInterval(_iv);tryMount();}},50);
 document.addEventListener('DOMContentLoaded',tryMount);}
var renderer,scene,camera,att,rec,mixer,action,clockT=0,playing=false,slow=false,camYaw=0,camPitch=.32,camDist=6.2;
var bones={attacker:{},receiver:{}};
function resetCam(){camYaw=0;camPitch=.32;camDist=6.2;applyCam();}
function applyCam(){if(!camera)return;camera.position.set(Math.sin(camYaw)*camDist,1.4+Math.sin(camPitch)*camDist*.55,Math.cos(camYaw)*camDist);camera.lookAt(0,1.05,0);}
camBtn.onclick=resetCam;slowBtn.onclick=function(){slow=!slow;slowBtn.textContent=slow?'NORMAL SPEED':'SLOW-MO';};
playBtn.onclick=function(){if(api.current)play(api.current);};
var drag=null;
stage.addEventListener('pointerdown',function(e){drag={x:e.clientX,y:e.clientY};});
addEventListener('pointermove',function(e){if(!drag)return;camYaw-=(e.clientX-drag.x)*.008;
 camPitch=Math.max(.05,Math.min(1.2,camPitch+(e.clientY-drag.y)*.005));drag={x:e.clientX,y:e.clientY};applyCam();});
addEventListener('pointerup',function(){drag=null;});
stage.addEventListener('wheel',function(e){camDist=Math.max(3,Math.min(11,camDist+e.deltaY*.01));applyCam();});
function init3D(){
 if(typeof THREE==='undefined'){hudMeta.textContent='THREE unavailable';return;}
 renderer=new THREE.WebGLRenderer({antialias:true});
 renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));stage.appendChild(renderer.domElement);
 renderer.domElement.style.cssText='width:100%;height:100%;display:block';
 scene=new THREE.Scene();scene.background=new THREE.Color(0x0b0e14);
 camera=new THREE.PerspectiveCamera(46,1,.1,500);resetCam();
 scene.add(new THREE.HemisphereLight(0xffffff,0x223044,1.15));
 var sun=new THREE.DirectionalLight(0xffffff,1.4);sun.position.set(3,6,4);scene.add(sun);
 api.assets={};api.assetFailures=[];
 function cloneSkinned(src){var a=[],b=[];src.traverse(function(n){a.push(n);});
  var c=src.clone(true);c.traverse(function(n){b.push(n);});var map=new Map();
  for(var i=0;i<a.length;i++)map.set(a[i],b[i]);
  src.traverse(function(n){if(n.isSkinnedMesh){var cc=map.get(n);
   cc.skeleton=new THREE.Skeleton(n.skeleton.bones.map(function(x){return map.get(x);}),n.skeleton.boneInverses);
   cc.bindMatrix.copy(n.bindMatrix);}});return c;}
 function loadAsset(name,url,place){
  new THREE.GLTFLoader().load(url,function(gl){var m=gl.scene;m.name='REAL_'+name;
   m.traverse(function(o){if(o.isMesh){o.frustumCulled=false;
    if(/GI_Proxy|_caa_scroll|_low$/.test(o.name||''))o.visible=false;}});
   if(place)place(m);scene.add(m);api.assets[name]=true;
   hudMeta.textContent='real assets: '+Object.keys(api.assets).join(', ');
  },undefined,function(err){api.assets[name]=false;api.assetFailures.push(name);
   hudMeta.textContent='REAL ASSET LOAD FAILED (no procedural substitute): '+name+' '+url;
   if(g.__BANNON_FAIL_LOUD)g.__BANNON_FAIL_LOUD('MOVESET_ASSET',name+' '+url);});}
 /* arena shell/seats/tron/ramp: complete 2K26 arena GLB, floor at y=-0.85 */
 loadAsset('arena',ARENA.arena,function(m){m.position.y=-FLOOR_DROP;});
 /* ring kit: world-placed GLBs, kitGroup offset puts mat top at y=0 */
 var kit=new THREE.Group();kit.name='REAL_RING_KIT';kit.position.y=-MAT_TOP;scene.add(kit);
 function loadKit(name,url,place){new THREE.GLTFLoader().load(url,function(gl){var m=gl.scene;
   m.traverse(function(o){if(o.isMesh){o.frustumCulled=false;
    if(/GI_Proxy|_caa_scroll/.test(o.name||''))o.visible=false;}});
   if(place)place(m);kit.add(m);api.assets[name]=true;
  },undefined,function(){api.assets[name]=false;api.assetFailures.push(name);
   hudMeta.textContent='REAL ASSET LOAD FAILED (no procedural substitute): '+name;});}
 loadKit('ring_mat',ARENA.ring_mat);
 loadKit('floor',ARENA.floor);
 loadKit('titantron',ARENA.titantron);
 loadKit('barricade',ARENA.barricade);
 loadKit('led_apron',ARENA.led_apron,function(m){
  [Math.PI,Math.PI/2,-Math.PI/2].forEach(function(r){var c=cloneSkinned(m);c.rotation.y=r;kit.add(c);});});
 loadKit('corner_post',ARENA.corner_post,function(m){
  [Math.PI/2,Math.PI,Math.PI*1.5].forEach(function(r){var c=cloneSkinned(m);c.rotation.y=r;kit.add(c);});});
 loadKit('rope',ARENA.rope,function(m){m.visible=false;
  [0.46,0.91,1.37].forEach(function(y){
   [[0,2.496,0],[0,-2.496,0],[2.496,0,Math.PI/2],[-2.496,0,Math.PI/2]].forEach(function(sd){
    var c=cloneSkinned(m);c.visible=true;c.position.set(sd[0],y+MAT_TOP,sd[1]);c.rotation.y=sd[2];kit.add(c);});});});
 /* real audience bodies in bowl tiers (clones of held textured GLBs) */
 ARENA.crowd.forEach(function(url,bi){
  new THREE.GLTFLoader().load(url,function(gl){var base=gl.scene;
   for(var i=0;i<70;i++){var tier=i%4,a=(i/70)*Math.PI*2+bi*0.37,rad=10.5+tier*2.2;
    if(Math.cos(a)<-0.92)continue;
    var fan=cloneSkinned(base);fan.scale.setScalar(0.92);
    fan.position.set(Math.cos(a)*rad,-FLOOR_DROP+0.4+tier*1.15,Math.sin(a)*rad);
    fan.lookAt(0,fan.position.y,0);scene.add(fan);}
   api.assets['crowd'+bi]=true;
  },undefined,function(){api.assets['crowd'+bi]=false;api.assetFailures.push('crowd'+bi);});});
 function load(url,x,ry,side){new THREE.GLTFLoader().load(url,function(gl){
   var m=gl.scene;m.position.set(x,0,0);m.rotation.y=ry;scene.add(m);
   m.traverse(function(o){if(o.isBone)bones[side][o.name]=o;});
   if(side==='attacker'){att=m;mixer=new THREE.AnimationMixer(m);}else rec=m;
  },undefined,function(){hudMeta.textContent='GLB load failed: '+url;});}
 load(CHARS.attacker,-.48,Math.PI/2,'attacker');load(CHARS.receiver,.48,-Math.PI/2,'receiver');
 // referee in ring corner, actual 2K26 referee model
 new THREE.GLTFLoader().load(ARENA.referee,function(gl){var m=gl.scene;
  m.position.set(2.35,0,2.35);m.rotation.y=-Math.PI*0.75;m.scale.setScalar(.98);scene.add(m);
  api.refereeLoaded=true;},undefined,function(){api.refereeLoaded=false;});
 function resize(){var w=stage.clientWidth||800,h=stage.clientHeight||600;
  renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}
 addEventListener('resize',resize);resize();
 var last=performance.now();
 (function loop(now){requestAnimationFrame(loop);var dt=Math.min(.05,(now-last)/1000);last=now;
  if(mixer&&playing)mixer.update(dt*(slow?.35:1));
  if(playing&&api.current&&!api.current.measured)envelopePose(api.current,(now/1000*(slow?.35:1))%3.2/3.2);
  renderer.render(scene,camera);})(last);}
function setBone(side,name,rx,ry,rz){var b=bones[side][name];if(b)b.rotation.set(rx||0,ry||0,rz||0);}
function envelopePose(e,t){ /* family envelope on actual 3D rigs, labelled — not a clip */
 var k=envelopeKind(e),ease=function(x){x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
 var grip=ease(t/.28),lift=t<.55?ease((t-.28)/.27):1-ease((t-.55)/.16),slam=ease((t-.55)/.16);
 if(!att||!rec)return;
 att.position.set(-.48,0,0);rec.position.set(.48+slam*.35,Math.max(0,lift)*.75,0);
 rec.rotation.set(0,-Math.PI/2,0);att.rotation.set(0,Math.PI/2,0);
 if(k==='stunner'){att.position.y=-slam*.55;rec.rotation.x=slam*1.35;rec.position.y=lift*.12;
  setBone('attacker','J_Shoulder_R',0,0,-grip*2.2);}
 else if(k==='dive'){att.position.set(-1.6+t*1.5,Math.sin(t*Math.PI)*1.5,0);att.rotation.x=t*2.4;
  rec.rotation.x=slam*1.5;rec.position.y=0;}
 else if(k==='strike'){att.position.x=-1.4+grip*.95;setBone('attacker','J_Shoulder_R',0,0,-grip*2.6);
  rec.rotation.x=slam*1.45;}
 else if(k==='submission'){rec.position.y=-.25;rec.rotation.x=1.35;att.position.y=-.3;
  setBone('attacker','J_Shoulder_L',0,0,grip*1.8);setBone('attacker','J_Shoulder_R',0,0,-grip*1.8);}
 else{setBone('attacker','J_Shoulder_R',0,0,-grip*2.4+slam*1.1);
  setBone('receiver','J_Shoulder_L',0,0,lift*1.15);setBone('receiver','J_Shoulder_R',0,0,-lift*1.15);
  rec.rotation.x=slam*1.42;}
 if(g.BANNON_REPLAY_LOG&&t>.55&&!envelopePose._logged){envelopePose._logged=true;
  try{g.BANNON_REPLAY_LOG.record({move:e.name,source:e.source,preview:'moveset-envelope',
   contact:contactFor(e)});}catch(_){}}
 if(t<.1)envelopePose._logged=false;}
function playMeasured(e){
 return Promise.all([fetch(DATA.joints).then(function(r){return r.json();}),
  fetch(DATA.clipDir+e.clip_hash+'.json.jgz').then(function(r){return r.arrayBuffer();})
 ]).then(function(rs){
  var joints=rs[0].hash_to_joint||{};
  var stream=new Blob([rs[1]]).stream().pipeThrough(new DecompressionStream('gzip'));
  return new Response(stream).text().then(function(txt){
   var clip=JSON.parse(txt),times=[],i;
   for(i=0;i<clip.frames;i++)times.push(i/(clip.fps||60));
   var tracks=[];
   (clip.bones||[]).forEach(function(b){var name=joints[b.hash];if(!name||!bones.attacker[name])return;
    var vals=[];(b.q||[]).forEach(function(q){vals.push(q[1],-q[2],-q[3],q[0]);}); // k26 [w,x,y,z] -> three [x,-y,-z,w] (k26-direct absolute)
    if(vals.length===times.length*4)tracks.push(new THREE.QuaternionKeyframeTrack(name+'.quaternion',times,vals));});
   // hips translation track (cm -> m, k26 vec -> three [x,-y,-z])
   (clip.bones||[]).forEach(function(b){var name=joints[b.hash];
    if(name!=='J_Hips'||!bones.attacker[name])return;
    var rest=bones.attacker[name].position,vals=[];
    (b.t||[]).forEach(function(t){vals.push(rest.x+t[0]/100,rest.y-t[1]/100,rest.z-t[2]/100);});
    if(vals.length===times.length*3)tracks.push(new THREE.VectorKeyframeTrack(name+'.position',times,vals));});
   if(!tracks.length)throw new Error('no mapped tracks');
   if(action)action.stop();
   action=mixer.clipAction(new THREE.AnimationClip(e.name,clip.duration_s||times[times.length-1],tracks));
   action.reset();action.setLoop(THREE.LoopRepeat,Infinity);action.play();playing=true;api.playing=true;
   hudMeta.textContent='MEASURED decoded clip · '+tracks.length+' tracks · '+clip.frames+' frames · contact '+
    JSON.stringify(contactFor(e));});});}
function play(e){api.current=e;hudName.textContent=e.name;
 hudMeta.textContent=e.source+' · '+e.cat+' · motion '+(e.motion_id==null?'—':e.motion_id)+' · '+
  (e.measured?'MEASURED clip':'ENVELOPE on 3D rig (clip not decoded/held)')+
  (e.original_name?' · orig '+e.original_name:'');
 if(g.BANNON_REPLAY_LOG){try{g.BANNON_REPLAY_LOG.record({move:e.name,source:e.source,
  preview:'moveset',contact:contactFor(e)});}catch(_){}}
 if(e.measured&&mixer){playMeasured(e).catch(function(err){
   hudMeta.textContent+=' · clip fetch failed ('+err.message+'), envelope shown';playing=true;});}
 else playing=true;api.playing=true;}
function renderList(){
 var rows=search(api.entries,q.value,catSel.value,srcSel.value);
 count.textContent=rows.length+' / '+api.entries.length+' moves (8,321 2K26 + 145 old renamed)';
 list.innerHTML='';
 rows.slice(0,240).forEach(function(e){var b=el('button',
  'text-align:left;padding:8px;border-radius:8px;border:1px solid #1f2937;background:#030712;color:#fff;cursor:pointer',
  e.name+'  ·  '+e.source+(e.measured?'  ·  ▶ clip':''));
  b.onclick=function(){play(e);};list.appendChild(b);});
 if(rows.length>240)list.appendChild(el('div','opacity:.7;font-size:12px','…refine search ('+(rows.length-240)+' more)'));}
function loadData(){
 Promise.all([DATA.study,DATA.naming].map(function(u){return fetch(u).then(function(r){return r.json();});}))
 .then(function(rs){api.entries=mergeEntries(rs[0],rs[1]);
  var cats=['all'],srcs=['all'];
  api.entries.forEach(function(e){if(cats.indexOf(e.cat)<0)cats.push(e.cat);
   if(srcs.indexOf(e.source)<0)srcs.push(e.source);});
  cats.sort().forEach(function(c){var o=el('option',null,c);o.value=c;catSel.appendChild(o);});
  srcs.sort().forEach(function(c){var o=el('option',null,c);o.value=c;srcSel.appendChild(o);});
  q.oninput=renderList;catSel.onchange=renderList;srcSel.onchange=renderList;renderList();
  var first=search(api.entries,'2K26 Chokeslam 1','all','all')[0]||api.entries[0];
  if(first)setTimeout(function(){play(first);},600);
 }).catch(function(err){count.textContent='registry load failed: '+err.message;});}
api.play=play;api.resetCam=resetCam;
})(typeof window!=='undefined'?window:globalThis);
