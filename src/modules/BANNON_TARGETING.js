/* BANNON_TARGETING lane BE: targeting/mapping/IK/skeleton/rig for ALL new
   animations in previewer + match. Every move gets a plan BEFORE playback:
   facing (each other, never camera), spacing offset, grip pairs on real
   2K26 rig bones (J_Wrist, J_Neck, J_Hips, J_Head), contact point/tier
   via BANNON_CONTACT.evaluate (correct object signature), receiver sync
   timeline (grip-lock -> lift pinned to grip -> slam -> sell, grounded
   clamp = no floating). IK math via BANNON_IK_GRIP.solve when present.
   Owner law 2026-12-23: use the targeting/mapping for new animations.
   — Muse Cape (lane BE) */
(function(g){'use strict';
var BONES={neck:'J_Neck',head:'J_Head',jaw:'J_Head',chest:'J_Chest',waist:'J_Hips',
 shoulder:'J_Shoulder_R',shoulder_l:'J_Shoulder_L',wrist_r:'J_Wrist_R',wrist_l:'J_Wrist_L',
 knee:'J_Knee_R',ankle:'J_Foot_R',spine:'J_Spine2'};
/* family -> targeting spec. offset = receiver root rel attacker root (m),
   facing: 'front' receiver faces attacker, 'back' receiver back to attacker,
   'grounded' receiver down, 'dive' attacker airborne to grounded receiver. */
var SPECS={
 chokeslam:{facing:'front',offset:[0.62,0,0],grips:[['wrist_r','neck']],point:'neck',
  lift:0.85,fold:{spine:.35,hip:.25,knee_l:.5,knee_r:.5},contactAt:.62,ik:'front_grapple'},
 stunner:{facing:'front',offset:[0.5,0,0],grips:[['wrist_r','jaw'],['wrist_l','head']],point:'neck',
  lift:0,fold:{spine:.6,hip:.4},contactAt:.55,ik:'front_grapple',drop:true},
 powerbomb:{facing:'front',offset:[0.55,0,0],grips:[['wrist_l','waist'],['wrist_r','waist']],point:'waist',
  lift:1.05,fold:{spine:.9,hip:1.2,knee_l:1,knee_r:1},contactAt:.68,ik:'powerbomb'},
 suplex:{facing:'front',offset:[0.5,0,0],grips:[['wrist_l','neck'],['wrist_r','waist']],point:'waist',
  lift:0.9,fold:{spine:-.8,hip:.9,knee_l:.7,knee_r:.7},contactAt:.65,ik:'suplex'},
 back_grapple:{facing:'back',offset:[0.5,0,0],grips:[['wrist_l','waist'],['wrist_r','shoulder']],point:'waist',
  lift:0.55,fold:{spine:-.4,hip:.3},contactAt:.6,ik:'back_grapple'},
 grapple:{facing:'front',offset:[0.55,0,0],grips:[['wrist_l','neck'],['wrist_r','waist']],point:'neck',
  lift:0.45,fold:{spine:.5,hip:.4},contactAt:.6,ik:'front_grapple'},
 strike:{facing:'front',offset:[0.85,0,0],grips:[],point:'chest',strikeBone:'wrist_r',
  lift:0,fold:{spine:.45},contactAt:.42,ik:null},
 dive:{facing:'grounded',offset:[0.4,0,0],grips:[],point:'chest',strikeBone:'chest',
  lift:0,fold:{spine:.6},contactAt:.58,ik:'dive',airborne:true},
 submission:{facing:'grounded',offset:[0.6,0,0],grips:[['wrist_l','ankle'],['wrist_r','knee']],point:'leg',
  lift:0,fold:{hip:.8,knee_l:1.4},contactAt:.5,ik:'submission_ground',grounded:true},
 reversal:{facing:'front',offset:[0.55,0,0],grips:[['wrist_l','wrist_r']],point:'shoulder',
  lift:0.2,fold:{spine:.4},contactAt:.5,ik:'front_grapple'}};
function familyOf(e){var n=((e&&e.name)||'')+' '+((e&&e.family)||''),c=(e&&e.cat)||'';
 n=n.toLowerCase();
 if(/chokeslam/.test(n))return'chokeslam';
 if(/stunner/.test(n))return'stunner';
 if(/powerbomb|power bomb/.test(n))return'powerbomb';
 if(/suplex/.test(n))return'suplex';
 if(/submission|sharpshooter|armbar|ankle lock|sleeper|figure.?4|chokehold/.test(n)||c==='submission')return'submission';
 if(c==='dive'||c==='springboard'||/splash|450|swanton|diving|moonsault|headbutt/.test(n))return'dive';
 if(/reversal|counter/.test(n))return'reversal';
 if(/back grapple|rear|behind/.test(n)||c==='grapple_back')return'back_grapple';
 if(/strike|punch|kick|clothesline|spear|boot|elbow|knee strike|chop|superkick/.test(n)||/strike/.test(c))return'strike';
 return'grapple';}
function headings(spec){/* attacker at origin facing +X toward receiver.
   Receiver faces attacker (-X) front, same way (+X) back, down grounded. */
 return{attackerYaw:Math.PI/2,
  receiverYaw:spec.facing==='back'?Math.PI/2:-Math.PI/2,
  receiverPitch:spec.facing==='grounded'?-Math.PI/2:0};}
function planFor(e){
 var fam=familyOf(e),spec=SPECS[fam],h=headings(spec);
 var contact=null;
 if(g.BANNON_CONTACT&&g.BANNON_CONTACT.evaluate){
  try{contact=g.BANNON_CONTACT.evaluate({name:e&&e.name,
   position:fam==='dive'?'top_rope':fam==='submission'?'downed':'ring_center',
   input:fam==='strike'?'light':'grab',overlap:1,alignment:1,speed:1,
   point:spec.point,log:false});}catch(_){contact=null;}}
 return{family:fam,spec:spec,attackerYaw:h.attackerYaw,receiverYaw:h.receiverYaw,
  receiverPitch:h.receiverPitch,offset:spec.offset.slice(),
  grips:spec.grips.map(function(p){return{hand:p[0],handBone:BONES[p[0]],
   point:p[1],pointBone:BONES[p[1]]};}),
  contactPoint:spec.point,contact:contact,contactAt:spec.contactAt,
  lift:spec.lift,fold:spec.fold,ikFamily:spec.ik,
  /* receiver sync timeline, t 0..1: approach/grip-lock/lift/contact/sell */
  timeline:[{phase:'approach',until:.28},{phase:'grip_lock',until:.45},
   {phase:'lift',until:spec.contactAt},{phase:'contact',until:spec.contactAt+.12},
   {phase:'sell',until:1}]};}
/* Receiver root at time t. NO FLOATING: receiver Y rises ONLY while a grip
   is locked (t in lift window) and only to spec.lift; grounded families
   stay clamped to mat; after contact receiver settles to mat (sell). */
function receiverPose(plan,t){
 var s=plan.spec,ease=function(x){x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
 var grip=ease(t/.45);
 var liftT=t<.45?0:t<plan.contactAt?ease((t-.45)/(plan.contactAt-.45)):
  Math.max(0,1-ease((t-plan.contactAt)/.14));
 var y=s.grounded||s.facing==='grounded'?0:plan.lift*liftT*(grip>=1?1:grip);
 var slam=ease((t-plan.contactAt)/.16);
 var x=plan.offset[0]+slam*.45;
 var pitch=s.facing==='grounded'?-Math.PI/2:slam*1.42*(s.drop?1:1);
 if(s.facing==='grounded')pitch=-Math.PI/2;
 return{x:x,y:Math.max(0,y),z:plan.offset[2],yaw:plan.receiverYaw,pitch:pitch,
  grip:grip,liftT:liftT,slam:slam,gripLocked:grip>=1&&t<plan.contactAt+.05,
  grounded:y<=0.001};}
function attackerPose(plan,t){
 var s=plan.spec,ease=function(x){x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
 var grip=ease(t/.45),slam=ease((t-plan.contactAt)/.16);
 if(s.airborne)return{x:-1.5+ease(t/plan.contactAt)*1.35,
  y:Math.sin(Math.min(1,t/plan.contactAt)*Math.PI)*1.35,z:0,yaw:plan.attackerYaw,
  pitch:ease(t/plan.contactAt)*1.1,grip:grip,slam:slam};
 if(plan.family==='strike')return{x:-.55+ease(t/plan.contactAt)*.55,y:0,z:0,
  yaw:plan.attackerYaw,pitch:0,grip:grip,slam:slam};
 return{x:0,y:s.drop?-slam*.55:0,z:0,yaw:plan.attackerYaw,pitch:0,grip:grip,slam:slam};}
/* IK solve for plan at phase: builds deliverer/opponent point sets from
   poses and runs BANNON_IK_GRIP.solve; returns grip errors (m). */
function ikSolve(plan,t){
 if(!g.BANNON_IK_GRIP||!plan.ikFamily)return null;
 var a=attackerPose(plan,t),r=receiverPose(plan,t);
 var gy=plan.spec.facing==='grounded'?-0.85:0;
 var pts={neck:[r.x,1.55+r.y+gy,0],head:[r.x,1.72+r.y+gy,0],jaw:[r.x-.08,1.62+r.y+gy,0],
  chest:[r.x,1.35+r.y+gy,0],waist:[r.x,.95+r.y+gy,0],shoulder:[r.x,1.5+r.y+gy,.22],
  knee:[r.x,Math.max(.18,.5+r.y+gy),0],ankle:[r.x,.12+r.y,0],wrist_r:[r.x-.3,1.1+r.y+gy,.25]};
 pts.ankle_l=pts.ankle;pts.knee_l=pts.knee;pts.shoulder_l=pts.shoulder;
 var crouch=plan.spec.facing==='grounded'?.75:0;
 var arm=function(side){return{root:[a.x,1.48+a.y-crouch,side*.24],
  end:[a.x+.35,1.25+a.y-crouch,side*.24],l1:.32,l2:.30,pole:[0,-1,side*.4]};};
 try{return g.BANNON_IK_GRIP.solve(plan.ikFamily,
  {root:[a.x,a.y,0],arms:{hand_l:arm(-1),hand_r:arm(1)}},
  {root:[r.x,r.y,0],points:pts,fold:{}},Math.min(1,t/.45));}catch(_){return null;}}
var api={SPECS:SPECS,BONES:BONES,familyOf:familyOf,planFor:planFor,
 receiverPose:receiverPose,attackerPose:attackerPose,ikSolve:ikSolve};
g.BANNON_TARGETING=api;
if(typeof module!=='undefined')module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
