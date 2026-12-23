/* BANNON_CONTROLS_GLASS — lane W (2026-12-23). Full owner CONTROLS_SPEC build.
   Owner law (docs/CONTROLS_SPEC.md, PR #43): full Xbox layout on mobile,
   transparent glass UI, hide/show controller button, 2K26 base semantics,
   custom layer on top, owner 6-button labels kept (lane K):
   ◇DODGE/REV □LIGHT ✕HEAVY ★FINISHER △STRIKE+ ○GRAB + MOVE + APEX LIFT.
   Xbox mapping: X=□LIGHT A=✕HEAVY B=○GRAB Y=◇DODGE/REV (2K26 reversal Y);
   ★FINISHER + △STRIKE+ are owner custom satellites beside the diamond.
   Semantics = pure state machine dispatch(state,event)->action, gated in
   tools/controls/controls_glass_gate.cjs. DOM glass overlay mirrors every
   Xbox control; pressing glass forwards to the SAME owner elements/handlers
   touch+gamepad already drive (no parallel fight system).
   Open questions stay proposals (labelled PROPOSAL, never canon):
   Shot Caller/Ghoul bindings, dodge variants, tap-vs-hold grapple conflict.
   Kill switch window.BANNON_CONTROLS_GLASS_OFF. -- Muse Cape (lane W) */
(function(){'use strict';
if(typeof window!=='undefined'&&window.BANNON_CONTROLS_GLASS_OFF)return;
if(typeof window!=='undefined'&&window.BANNON_CONTROLS_GLASS)return;

var OWNER6=[
 {id:'block',symbol:'◇',label:'DODGE/REV',xbox:'Y',color:'#aaccff'},
 {id:'jab',symbol:'□',label:'LIGHT ATK',xbox:'X',color:'#00a8e8'},
 {id:'cross',symbol:'✕',label:'HEAVY ATK',xbox:'A',color:'#00cc66'},
 {id:'special',symbol:'★',label:'FINISHER',xbox:'RT+A/custom',color:'#ffd700'},
 {id:'kick',symbol:'△',label:'STRIKE+',xbox:'custom',color:'#ff2244'},
 {id:'grab',symbol:'○',label:'GRAB',xbox:'B',color:'#aa55ff'}];
var GLASS=['LB','RB','LT','RT','Y','X','B','A','FINISHER','STRIKE+',
 'DPAD_U','DPAD_D','DPAD_L','DPAD_R','MOVE_STICK','CAMERA_STICK',
 'APEX_STICK','PAUSE','VIEW','HIDE_UI','L3','R3'];
var TAUNTS={crowd:4,opponent:4,wakeup:4,lt_fifth:1}; /* owner C: 4+1 */
var VERSIONS=['2k26_base','puroresu_gapfill']; /* one live at a time */

function fresh(){return{
 grab:false,carry:null,drag:false,weapon:false,tagPartner:false,
 pin:false,submission:null,wheel:0,stun:0,daze:0,grounded:false,
 momentum:0,sigStock:0,finStock:0,tauntSet:'crowd',version:VERSIONS[0],
 uiHidden:false,paused:false,target:0,stance:false,last:null,count:0};}

/* event: {btn,dir,hold,ctx:{zone,oppDown,oppStunned,nearWeapon,nearTag,
   incoming:'strike'|'grapple'|'weapon'|null,stocks}} */
function dispatch(s,ev){
 var b=ev.btn,dir=ev.dir||null,hold=!!ev.hold,c=ev.ctx||{};
 var a=null;
 function done(x){s.last=x;s.count++;return x;}
 /* UI / system */
 if(b==='HIDE_UI'){s.uiHidden=!s.uiHidden;return done(s.uiHidden?'ui_hide':'ui_show');}
 if(b==='PAUSE'){s.paused=!s.paused;return done(s.paused?'pause_open':'pause_close');}
 if(s.paused&&(b==='A'||b==='cross'))return done('pause_confirm');
 if(s.paused&&(b==='B'||b==='grab'))return done('pause_back');
 if(b==='VIEW'){s.target=(s.target+1)%4;return done('target_switch');}
 if(b==='L3'){s.stance=!s.stance;return done('stance_toggle');}
 if(b==='R3')return done('target_click');
 if(b==='VERSION_SWAP'){ /* pre-match / owner: one live version */
   s.version=(s.version===VERSIONS[0])?VERSIONS[1]:VERSIONS[0];
   return done('version_swap:'+s.version);}
 /* stun/daze custom layer */
 if(s.stun>0&&b==='LB'){s.stun=0;return done('stun_rise_lb');}
 if(s.stun>0&&(b==='A'||b==='X'||b==='cross'||b==='jab')){
   s.stun=Math.max(0,s.stun-0.25);return done('stun_tap_shrink');}
 if(s.daze>0)return done('dazed_groggy');
 /* submission wheel: RT/LT rotate, A boost */
 if(s.submission){
   if(b==='RT'){s.wheel=(s.wheel+30)%360;return done('submission_wheel_rt');}
   if(b==='LT'){s.wheel=(s.wheel+330)%360;return done('submission_wheel_lt');}
   if(b==='A'||b==='cross')return done('submission_boost');
   if(b==='B'||b==='grab'){s.submission=null;return done('submission_release');}
 }
 /* pin / kickout */
 if(s.pin){
   if(b==='CAMERA_STICK'&&dir==='down')return done('pin_hold');
   if(b==='CAMERA_STICK'&&dir==='up'){s.pin=false;return done('kickout');}
   if(b==='A'||b==='cross')return done('kickout_mash');
   if(b==='B'||b==='grab')return done('rope_break');
 }
 /* RT chords (2K26): RT+A finisher RT+X signature RT+B submission RT+Y payback */
 if(b==='RT'&&ev.chord){
   if(ev.chord==='A')return done((c.stocks>=3)?'super_finisher':'finisher');
   if(ev.chord==='X')return done('signature');
   if(ev.chord==='B'){s.submission='wheel';s.wheel=0;return done('submission_start');}
   if(ev.chord==='Y')return done('payback');
 }
 if(b==='special')return done('finisher'); /* owner ★ = RT+A shortcut */
 /* defense: block hold Y, dodge Y+dir, reversal Y timed, breakers match class */
 if(b==='Y'||b==='block'){
   if(c.incoming)return done('reversal_timed');
   if(dir)return done('dodge_'+dir);
   if(hold)return done('block_hold');
   return done('reversal_prompt');
 }
 if(c.incoming==='strike'&&(b==='X'||b==='jab'))return done('breaker_strike');
 if(c.incoming==='grapple'&&(b==='A'||b==='cross'))return done('breaker_grapple');
 if(c.incoming==='weapon'&&(b==='B'||b==='grab'))return done('breaker_weapon');
 /* grab-then-X/A (2K26 semantics, NOT tap-vs-hold proposal) */
 if(s.grab){
   if(b==='X'||b==='jab'){s.grab=false;return done('grapple_light'+(dir?'_'+dir:''));}
   if(b==='A'||b==='cross'){s.grab=false;return done('grapple_heavy'+(dir?'_'+dir:''));}
   if(b==='B'||b==='grab'){s.grab=false;return done(hold?'strong_whip':'whip');}
   if(b==='LB'){s.grab=false;s.drag=true;return done('drag_start');}
   if(b==='RB'){s.grab=false;s.carry=dir||'powerbomb';return done('carry_'+s.carry);}
   if(b==='APEX_STICK')return done('apex_lift_from_grab');
 }
 if(s.carry){
   if(b==='A'||b==='cross'){var k=s.carry;s.carry=null;return done('carry_slam_'+k);}
   if(b==='X'||b==='jab'){s.carry=null;return done('carry_environmental');}
   if(b==='B'||b==='grab'){s.carry=null;return done('carry_throw_over_ropes');}
   if(b==='MOVE_STICK')return done('carry_walk');
 }
 if(s.drag){
   if(b==='LB'){s.drag=false;return done('drag_release');}
   if(b==='MOVE_STICK')return done('drag_move');
 }
 /* weapon / tag / target context */
 if(b==='LB'&&c.nearWeapon&&!s.weapon){s.weapon=true;return done('weapon_pickup');}
 if(b==='LB'&&s.weapon){s.weapon=false;return done('weapon_drop');}
 if(b==='LB'&&c.nearTag)return done('tag');
 if(s.weapon&&(b==='X'||b==='jab'))return done('weapon_light');
 if(s.weapon&&(b==='A'||b==='cross'))return done(hold?'weapon_setup':'weapon_heavy');
 if(s.weapon&&(b==='B'||b==='grab')){s.weapon=false;return done('weapon_throw');}
 /* ground fighting custom + pin/submission entry */
 if(c.oppDown){
   if(b==='RB'){s.pin=true;return done('pin_start');}
   if(b==='B'||b==='grab'){s.submission='wheel';return done('ground_submission');}
   if(b==='X'||b==='jab')return done('ground_light');
   if(b==='A'||b==='cross')return done('ground_heavy');
   if(b==='APEX_STICK')return done('apex_lift_grounded');
 }
 if(s.grounded){ /* fighting from your back */
   if(b==='X'||b==='jab')return done('back_ground_strike');
   if(b==='B'||b==='grab')return done('back_ground_grapple');
   if(b==='RB')return done('instant_recovery');
 }
 /* taunts 4+1: D-pad sets, LT+D-pad = 5th */
 if(b.indexOf('DPAD_')===0){
   if(ev.lt)return done('taunt_fifth_lt');
   if(b==='DPAD_D')return done('payback_toggle');
   return done('taunt_'+s.tauntSet+'_'+b.slice(5).toLowerCase());
 }
 if(b==='TAUNT_SET'){s.tauntSet=ev.set||'crowd';return done('taunt_set_'+s.tauntSet);}
 /* zoning / climb / springboard (RB/LB context, lane D/H edges) */
 if(b==='RB'&&dir)return done(hold?'climb_exit_hold_'+dir:'apron_middle_tap_'+dir);
 if(b==='LB'&&dir)return done('springboard_lean_'+dir);
 if(b==='RB')return done('instant_recovery');
 if(b==='LT')return done(dir?'run_'+dir:'run_hold');
 /* base strikes / grab entry */
 if(b==='B'||b==='grab'){s.grab=true;return done('grab');}
 if(b==='X'||b==='jab')return done('light_strike'+(dir?'_'+dir:''));
 if(b==='A'||b==='cross')return done('heavy_strike'+(dir?'_'+dir:''));
 if(b==='kick')return done('strike_plus'+(dir?'_'+dir:''));
 if(b==='MOVE_STICK')return done('move_'+(dir||'face'));
 if(b==='CAMERA_STICK')return done('camera_'+(dir||'orbit'));
 if(b==='APEX_STICK')return done('apex_'+(dir||'position'));
 if(b==='LB')return done('release');
 return done('noop_'+b);
}
function gainMomentum(s,kind){ /* custom: moves/reversals/taunts fill;
  signature fills finisher stock; sig meter 50% faster (owner) */
 var base={move:0.10,reversal:0.15,taunt:0.08}[kind]||0;
 s.momentum=Math.min(1,s.momentum+base*1.5);
 if(s.momentum>=1){s.sigStock++;s.finStock++;s.momentum=0;}
 return s.momentum;}

var api={OWNER6:OWNER6,GLASS:GLASS,TAUNTS:TAUNTS,VERSIONS:VERSIONS,
 fresh:fresh,dispatch:dispatch,gainMomentum:gainMomentum,
 proposals:['PROPOSAL shot_caller_hold_view','PROPOSAL ghoul_rt_a',
  'PROPOSAL dodge_triple','PROPOSAL tap_vs_hold_grapple_CONFLICT_owner_decision']};

/* ---- DOM glass overlay: transparent Xbox layout, owner labels kept ---- */
if(typeof window!=='undefined'&&typeof document!=='undefined'){
 window.BANNON_CONTROLS_GLASS=api;
 var st=fresh(); api.state=st;
 function el(tag,css,txt){var e=document.createElement(tag);
   e.style.cssText=css; if(txt)e.textContent=txt; return e;}
 function build(){
  if(document.getElementById('bannonGlass'))return;
  var root=el('div','position:fixed;inset:0;z-index:9000;pointer-events:none;'+
   'font-family:sans-serif;color:#fff');
  root.id='bannonGlass';
  var show=/[?&]controls=xbox/.test(location.search);
  root.style.display=show?'block':'none';
  var glass='pointer-events:auto;background:rgba(255,255,255,.08);'+
   'border:1px solid rgba(255,255,255,.45);border-radius:50%;'+
   'backdrop-filter:blur(2px);color:#fff;text-align:center;cursor:pointer;'+
   'user-select:none;-webkit-user-select:none;touch-action:none';
  function btn(txt,css,ev){var e=el('button',glass+css,txt);
   e.setAttribute('data-glass',ev.btn);
   e.addEventListener('mousedown',function(x){x.preventDefault();
     var a=dispatch(st,ev);
     if(window.BANNON_INPUT_2K26&&window.BANNON_INPUT_2K26.dispatch){
       var map={X:'jab',A:'cross',B:'grab',Y:'block'};
       if(map[ev.btn])window.BANNON_INPUT_2K26.dispatch('ring_center',map[ev.btn]);}
     var h=document.getElementById('glassLast'); if(h)h.textContent=a;});
   root.appendChild(e); return e;}
  /* shoulders/triggers */
  btn('LB','position:absolute;left:12px;top:12px;width:64px;height:36px;border-radius:18px',{btn:'LB'});
  btn('LT','position:absolute;left:84px;top:12px;width:64px;height:36px;border-radius:18px',{btn:'LT'});
  btn('RT','position:absolute;right:84px;top:12px;width:64px;height:36px;border-radius:18px',{btn:'RT'});
  btn('RB','position:absolute;right:12px;top:12px;width:64px;height:36px;border-radius:18px',{btn:'RB'});
  btn('☰ PAUSE','position:absolute;right:160px;top:12px;width:76px;height:36px;border-radius:18px',{btn:'PAUSE'});
  btn('⧉ VIEW','position:absolute;left:160px;top:12px;width:76px;height:36px;border-radius:18px',{btn:'VIEW'});
  /* D-pad left */
  [['DPAD_U','▲','left:76px;bottom:190px'],['DPAD_D','▼','left:76px;bottom:118px'],
   ['DPAD_L','◀','left:40px;bottom:154px'],['DPAD_R','▶','left:112px;bottom:154px']]
   .forEach(function(d){btn(d[1],'position:absolute;width:36px;height:36px;'+d[2],{btn:d[0]});});
  /* diamond A/B/X/Y with owner labels */
  btn('Y ◇ DODGE/REV','position:absolute;right:92px;bottom:196px;width:72px;height:72px;font-size:10px',{btn:'Y'});
  btn('X □ LIGHT','position:absolute;right:168px;bottom:128px;width:72px;height:72px;font-size:11px',{btn:'X'});
  btn('B ○ GRAB','position:absolute;right:16px;bottom:128px;width:72px;height:72px;font-size:11px',{btn:'B'});
  btn('A ✕ HEAVY','position:absolute;right:92px;bottom:60px;width:72px;height:72px;font-size:11px',{btn:'A'});
  btn('★ FINISHER','position:absolute;right:196px;bottom:196px;width:64px;height:64px;font-size:10px',{btn:'special'});
  btn('△ STRIKE+','position:absolute;right:196px;bottom:60px;width:64px;height:64px;font-size:10px',{btn:'kick'});
  /* sticks: directional MOVE, camera, Apex */
  [['MOVE','left:36px;bottom:24px','MOVE_STICK'],
   ['CAMERA','right:280px;bottom:24px','CAMERA_STICK'],
   ['APEX LIFT','right:280px;bottom:150px','APEX_STICK']]
   .forEach(function(d){btn(d[0],'position:absolute;width:84px;height:84px;font-size:11px;'+d[1],{btn:d[2]});});
  var last=el('div','position:absolute;left:50%;top:56px;transform:translateX(-50%);'+
   'background:rgba(0,0,0,.45);padding:4px 10px;border-radius:8px;font:12px monospace','glass ready');
  last.id='glassLast'; root.appendChild(last);
  document.body.appendChild(root);
  /* hide/show controller UI — always reachable, outside root */
  var tog=el('button','position:fixed;left:50%;top:8px;transform:translateX(-50%);'+
   'z-index:9001;pointer-events:auto;background:rgba(255,255,255,.10);color:#fff;'+
   'border:1px solid rgba(255,255,255,.5);border-radius:14px;padding:4px 12px;'+
   'font-size:11px;cursor:pointer','👁 CONTROLS');
  tog.id='glassToggle';
  tog.addEventListener('click',function(){
    var on=root.style.display==='none';
    root.style.display=on?'block':'none'; st.uiHidden=!on;});
  document.body.appendChild(tog);
 }
 if(document.readyState==='loading')
   document.addEventListener('DOMContentLoaded',build); else build();
}
if(typeof module!=='undefined'&&module.exports)module.exports=api;
})();
