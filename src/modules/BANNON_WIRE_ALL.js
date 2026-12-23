/* BANNON_WIRE_ALL lane BG: wire EVERYTHING pulled into playable.
   Aggregates cross-game/pack/old moves + modes + arenas + universe/GM/RPG/flow
   into one selectable catalog with 2K26 position, targeting/IK plan, contact
   evaluation, replay fields. Counts wired (clip held / system live) vs
   slot-only honestly. ?wire=1 overlay. Actual 3D rigs only, never stickman.
   — Muse Cape (lane BG) */
(function(g){'use strict';
function arr(x){return Array.isArray(x)?x:[];}
function norm(e,src){if(!e)return null;
 var name=e.display_name||e.name||e.original_name; if(!name)return null;
 return {slot:e.slot||null,name:name,source:src,
  source_game:e.source_game||e.port_source_game||src,
  position:e.position_2k26||e.category||e.kind||'grapple_front',
  clip_held:!!(e.clip_held||e.clip_held_local),
  selectable:e.selectable!==false,previewer:e.previewer!==false,
  raw:e};}
function catalog(){
 var out=[];
 arr(g.OLDANIM_145).forEach(function(e){out.push(norm(e,'oldanim145'));});
 arr(g.MODPACK_BEYOND145).forEach(function(e){out.push(norm(e,'modpack94'));});
 arr(g.BANNON_MOREPACKS).forEach(function(e){out.push(norm(e,'morepacks'));});
 arr(g.BANNON_BACKYARD).forEach(function(e){out.push(norm(e,'backyard'));});
 if(g.BANNON_CROSSGAME_AQ)arr(g.BANNON_CROSSGAME_AQ.slots).forEach(function(e){out.push(norm(e,'crossgame_aq'));});
 return out.filter(Boolean);}
function counts(){
 var c=catalog(),held=c.filter(function(e){return e.clip_held;}).length;
 var by={};c.forEach(function(e){by[e.source]=by[e.source]||{total:0,clip_held:0,slot_only:0};
  by[e.source].total++; if(e.clip_held)by[e.source].clip_held++; else by[e.source].slot_only++;});
 return {moves_total:c.length,clip_held:held,slot_only:c.length-held,by_source:by,
  tekken:g.BANNON_CROSSGAME_MOVES?g.BANNON_CROSSGAME_MOVES.COUNTS:null,
  modes:arr(g.BANNON_MODES).length,arenas:arr(g.BANNON_ARENAS_CROSSGAME).length,
  positions:g.BANNON_2K26_POSITIONS?g.BANNON_2K26_POSITIONS.POSITIONS.length:0,
  systems:{targeting:!!g.BANNON_TARGETING,ik:!!g.BANNON_IK_GRIP,contact:!!g.BANNON_CONTACT,
   previewer:!!g.BANNON_MOVESET_PREVIEW,flow:!!g.BANNON_FLOW_2K26,
   universe:!!g.BANNON_UNIVERSE_SIM,gm:!!g.BANNON_GM_SEASON,rpg:!!g.BANNON_RPG_MODES,
   dive_headbutt:!!g.BANNON_DIVE_HEADBUTT,gameplay:!!g.BANNON_GAMEPLAY_2K26,
   replay:!!g.BANNON_REPLAY_LOG,coverage:!!g.BANNON_COVERAGE,sim:!!g.BANNON_SIM}};}
function resolve(name){name=(name||'').toLowerCase();
 var hit=catalog().filter(function(e){return e.name.toLowerCase().indexOf(name)>=0;})[0];
 if(!hit)return null;
 var plan=null,contact=null;
 if(g.BANNON_TARGETING&&g.BANNON_TARGETING.planFor)
   plan=g.BANNON_TARGETING.planFor({name:hit.name,cat:hit.position});
 if(plan&&plan.contact)contact=plan.contact;
 else if(g.BANNON_CONTACT&&g.BANNON_CONTACT.evaluate)
   try{contact=g.BANNON_CONTACT.evaluate({family:hit.position,name:hit.name});}catch(_){}
 var out={entry:hit,targeting:plan,contact:contact,
  replay:{move:hit.name,source:hit.source_game,position:hit.position,
   clip_held:hit.clip_held,wired:hit.clip_held?'clip':'slot-only'}};
 if(g.BANNON_REPLAY_LOG&&g.BANNON_REPLAY_LOG.record)
   try{g.BANNON_REPLAY_LOG.record(out.replay);}catch(_){}
 return out;}
function feedPreviewer(){
 var p=g.BANNON_MOVESET_PREVIEW; if(!p)return 0;
 var entries=catalog().map(function(e){return{name:e.name,cat:e.position,
  src:e.source_game,clip_held:e.clip_held,slot:e.slot};});
 if(p.addMoves)return p.addMoves(entries);
 if(Array.isArray(p.entries)){var have={};p.entries.forEach(function(e){have[e.name]=1;});
  var add=entries.filter(function(e){return!have[e.name];});
  add.forEach(function(e){p.entries.push(e);});return add.length;}
 return 0;}
function overlay(){
 if(typeof document==='undefined')return;
 if(!/[?&]wire=1/.test(location.search))return;
 var c=counts(),d=document.createElement('div');
 d.id='bannon-wire-all';
 d.style.cssText='position:fixed;inset:auto 8px 8px 8px;z-index:99999;background:rgba(8,8,16,.92);color:#fff;font:13px system-ui;padding:12px;border:1px solid #f5c518;max-height:55vh;overflow:auto';
 d.innerHTML='<b>BANNON WIRE-ALL (lane BG)</b><br>moves '+c.moves_total+
  ' · clip-held '+c.clip_held+' · slot-only '+c.slot_only+
  '<br>modes '+c.modes+' · arenas '+c.arenas+' · positions '+c.positions+
  '<br>systems '+Object.keys(c.systems).filter(function(k){return c.systems[k];}).join(', ')+
  '<br><small>slot-only = selectable/previewer/targeting/contact wired, clip extraction owed. Never stickman.</small>';
 document.body.appendChild(d);}
var api={catalog:catalog,counts:counts,resolve:resolve,feedPreviewer:feedPreviewer};
g.BANNON_WIRE_ALL=api;
if(typeof module!=='undefined'&&module.exports)module.exports=api;
if(typeof document!=='undefined'){
 var tries=0,t=setInterval(function(){tries++;
  if(feedPreviewer()>0||tries>20)clearInterval(t);},500);
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',overlay);
 else overlay();}
})(typeof window!=='undefined'?window:globalThis);
// — Muse Cape (lane BG)
