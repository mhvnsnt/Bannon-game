/* BANNON_DIVE_HEADBUTT lane AI: flying/diving headbutt angle-dependent contact.
   Owner observation: moveset preview plays clean; in match receiver orientation
   (horizontal/vertical/diagonal/getting-up, head- or feet-toward) changes contact
   head-head/chest/stomach/knee/feet/full-body-across. Some dives force mid-air
   rotation (homing onto torso, preventing head-head/head-feet); others free-angle.
   Evidence: diving_param + attr_45000 mat-impact files, param contact bytes
   (head/torso/legs), 2K19 diving reanimation (registry JSON). Rotation defaults
   BANNON tuning, NOT measured per-variant. — Muse Cape (lane AI) */
(function(g){'use strict';
var VARIANTS={
 'Diving Headbutt 1':{motion:45111,mode:'forced_homing'},'Diving Headbutt 2':{motion:45127,mode:'forced_homing'},
 'Diving Headbutt 3':{motion:45113,mode:'forced_homing'},'Diving Headbutt 4':{motion:45036,mode:'forced_homing'},
 'Diving Headbutt 5':{motion:45282,mode:'forced_homing'},'Diving Headbutt 6':{motion:45130,mode:'forced_homing'},
 'Diving Headbutt (2k20) - sync':{motion:45282,mode:'forced_homing'},
 'Shooting Star Headbutt':{motion:55191,mode:'forced_homing'},
 'Springboard Headbutt 1':{motion:45320,mode:'partial_track'},'Springboard Headbutt 2':{motion:13000,mode:'partial_track'},
 'Running Springboard Headbutt 1':{motion:45320,mode:'partial_track'},'Running Springboard Headbutt 2':{motion:13000,mode:'partial_track'},
 'Middle Rope Headbutt 1':{motion:56006,mode:'free_angle'},'Middle Rope Headbutt 2':{motion:56033,mode:'free_angle'},
 'Middle Rope Headbutt 3':{motion:45222,mode:'free_angle'},'Middle Rope Headbutt 4':{motion:45212,mode:'free_angle'}};
var MODES={forced_homing:{yawCapDeg:180,forcesTorso:true},partial_track:{yawCapDeg:35,forcesTorso:false},free_angle:{yawCapDeg:0,forcesTorso:false}};
/* longitudinal: -1 receiver head end .. +1 feet end, where attacker head lands
   along receiver body axis before rotation correction. angleDeg: receiver axis
   vs attacker flight axis (0 aligned head-toward, 90 side-on/diagonal, 180 feet-toward).
   state: face_up|face_down|getting_up|kneeling|standing */
function contactPoint(lon,angleDeg,state){
 if(state==='getting_up'||state==='kneeling'||state==='standing')
   return lon<-0.33?'head':lon<0.2?'chest':'stomach';
 var a=Math.abs(((angleDeg%180)+180)%180);
 if(a>60&&a<120&&Math.abs(lon)<0.45)return 'full_body_across';
 if(lon<-0.72)return 'head'; if(lon<-0.3)return 'chest'; if(lon<0.15)return 'stomach';
 if(lon<0.45)return 'hips'; if(lon<0.75)return 'knee'; return 'feet';}
function resolve(o){o=o||{};var v=VARIANTS[o.name]||{motion:null,mode:'forced_homing'};
 var mode=o.mode||v.mode,m=MODES[mode]||MODES.forced_homing;
 var angle=(o.angleDeg==null?0:o.angleDeg),lon=(o.longitudinal==null?-0.1:o.longitudinal);
 var state=o.state||'face_up';
 /* forced rotation: yaw attacker toward receiver torso centre, pulling lon to torso band */
 var yawApplied=0,effLon=lon,effAngle=angle;
 if(mode==='forced_homing'){yawApplied=Math.max(-m.yawCapDeg,Math.min(m.yawCapDeg,angle));
   effAngle=angle-yawApplied;effLon=Math.max(-0.45,Math.min(0.1,lon));}
 else if(mode==='partial_track'){yawApplied=Math.max(-m.yawCapDeg,Math.min(m.yawCapDeg,angle));
   effAngle=angle-yawApplied;effLon=lon+(Math.max(-0.45,Math.min(0.1,lon))-lon)*0.4;}
 var point=contactPoint(effLon,effAngle,state);
 if(state==='face_down'&&point==='chest')point='back';
 var tier=point==='head'?'full_head':(point==='chest'||point==='stomach'||point==='back')?'full_torso':
   point==='full_body_across'?'full_across':(point==='hips'||point==='shoulder')?'partial':'glancing';
 var dmg={full_head:1.15,full_torso:1.0,full_across:0.95,partial:0.6,glancing:0.35}[tier];
 return {name:o.name||null,motion:v.motion,mode:mode,yawAppliedDeg:yawApplied,
  rawPoint:contactPoint(lon,angle,state),point:point,tier:tier,damageScale:dmg,
  state:state,angleDeg:angle,effectiveAngleDeg:effAngle,longitudinal:lon,effectiveLongitudinal:effLon,
  receiverReaction:state==='face_down'?'back_crush_sell':point==='head'?'head_snap_sell':
    point==='full_body_across'?'across_crush_sell':'torso_fold_sell',
  delivererReaction:point==='head'?'head_clutch_recoil':tier==='glancing'?'stumble_past':'land_across_recover',
  replay:{family:'dive_headbutt',mode:mode,point:point,tier:tier,angleDeg:angle,state:state}};}
g.BANNON_DIVE_HEADBUTT={VARIANTS:VARIANTS,MODES:MODES,resolve:resolve,contactPoint:contactPoint};
if(typeof module!=='undefined')module.exports=g.BANNON_DIVE_HEADBUTT;
})(typeof window!=='undefined'?window:globalThis);
