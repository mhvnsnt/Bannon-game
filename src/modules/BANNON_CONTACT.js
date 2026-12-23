/* BANNON_CONTACT lane AD: strike/dive/springboard/running contact deep.
   Subfamilies front/back/corner/light/heavy/running strikes, dives, springboards
   with contact points/reactions/triggers hit/partial/glancing/whiff.
   Denominators = held animit registry named variants (lane AA/M); thresholds
   BANNON tuning labelled (no 2K26 threshold table held), structure evidence-based.
   — Muse Cape (lane AD) */
(function(g){'use strict';
var FAMILIES={
 strike_light_front:{points:["head", "chest", "abdomen", "arm"],full:0.58,partial:0.28,glancing:0.08,faceUp:'light_stagger',faceDown:'light_back',named:1333},
 strike_heavy_front:{points:["head", "chest", "abdomen"],full:0.68,partial:0.34,glancing:0.1,faceUp:'heavy_knockback',faceDown:'heavy_back',named:1333},
 strike_back:{points:["back", "neck", "shoulder", "head"],full:0.62,partial:0.3,glancing:0.09,faceUp:'back_stagger_forward',faceDown:'back_crush',named:154},
 strike_corner:{points:["head", "chest", "abdomen", "shoulder"],full:0.66,partial:0.32,glancing:0.1,faceUp:'corner_slump',faceDown:'corner_back',named:652},
 strike_running:{points:["head", "chest", "shoulder", "arm"],full:0.68,partial:0.34,glancing:0.1,faceUp:'running_press',faceDown:'running_back',named:144},
 punch:{points:["head", "chest", "abdomen"],full:0.6,partial:0.29,glancing:0.08,faceUp:'punch_snap',faceDown:'punch_back',named:178},
 kick:{points:["head", "chest", "abdomen", "leg"],full:0.64,partial:0.31,glancing:0.09,faceUp:'kick_fold',faceDown:'kick_back',named:314},
 knee:{points:["head", "chest", "abdomen"],full:0.66,partial:0.33,glancing:0.1,faceUp:'knee_fold',faceDown:'knee_back',named:303},
 elbow:{points:["head", "neck", "chest", "back"],full:0.62,partial:0.3,glancing:0.09,faceUp:'elbow_snap',faceDown:'elbow_back',named:93},
 chop:{points:["chest", "neck", "shoulder"],full:0.58,partial:0.27,glancing:0.07,faceUp:'chop_sting',faceDown:'chop_back',named:15},
 superkick:{points:["head", "chin", "chest"],full:0.72,partial:0.38,glancing:0.12,faceUp:'superkick_flat',faceDown:'superkick_back',named:54},
 clothesline:{points:["neck", "chest", "shoulder", "head"],full:0.75,partial:0.4,glancing:0.14,faceUp:'lariat_flip',faceDown:'lariat_back',named:143},
 dropkick:{points:["head", "chest", "abdomen", "legs"],full:0.7,partial:0.36,glancing:0.11,faceUp:'dropkick_flat',faceDown:'dropkick_back',named:159},
 spear_running:{points:["abdomen", "hips", "chest"],full:0.74,partial:0.4,glancing:0.13,faceUp:'spear_fold',faceDown:'spear_back',named:47},
 big_boot:{points:["head", "chest"],full:0.7,partial:0.35,glancing:0.11,faceUp:'boot_flat',faceDown:'boot_back',named:30},
 dive:{points:["head", "chest", "abdomen", "hips", "legs"],full:0.72,partial:0.38,glancing:0.12,faceUp:'splash_press',faceDown:'back_crush',named:489},
 dive_splash:{points:["chest", "abdomen", "hips"],full:0.73,partial:0.39,glancing:0.12,faceUp:'splash_press',faceDown:'splash_back',named:108},
 dive_moonsault:{points:["chest", "abdomen", "head"],full:0.74,partial:0.4,glancing:0.13,faceUp:'moonsault_press',faceDown:'moonsault_back',named:83},
 dive_headbutt:{points:["head", "chest", "shoulder"],full:0.74,partial:0.4,glancing:0.14,faceUp:'headbutt_face',faceDown:'headbutt_back',named:17},
 dive_elbow:{points:["chest", "abdomen", "head"],full:0.71,partial:0.37,glancing:0.11,faceUp:'elbow_drop_press',faceDown:'elbow_drop_back',named:93},
 dive_legdrop:{points:["neck", "chest", "head"],full:0.71,partial:0.37,glancing:0.11,faceUp:'legdrop_press',faceDown:'legdrop_back',named:68},
 dive_450:{points:["chest", "abdomen"],full:0.76,partial:0.42,glancing:0.14,faceUp:'450_press',faceDown:'450_back',named:10},
 dive_swanton:{points:["chest", "abdomen", "hips"],full:0.75,partial:0.41,glancing:0.13,faceUp:'swanton_press',faceDown:'swanton_back',named:7},
 springboard:{points:["head", "chest", "shoulder", "abdomen"],full:0.7,partial:0.36,glancing:0.12,faceUp:'springboard_press',faceDown:'springboard_back',named:161},
 springboard_strike:{points:["head", "chest", "shoulder"],full:0.69,partial:0.35,glancing:0.11,faceUp:'sb_strike_sell',faceDown:'sb_strike_back',named:161},
 springboard_dive:{points:["chest", "abdomen", "head"],full:0.72,partial:0.38,glancing:0.12,faceUp:'sb_dive_press',faceDown:'sb_dive_back',named:161},
 rope_strike:{points:["head", "chest", "neck"],full:0.64,partial:0.31,glancing:0.09,faceUp:'rope_stagger',faceDown:'rope_back',named:186},
 running:{points:["head", "chest", "shoulder", "arm"],full:0.68,partial:0.34,glancing:0.1,faceUp:'running_press',faceDown:'running_back',named:144},
 strike:{points:["head", "chest", "abdomen", "arm", "leg"],full:0.65,partial:0.32,glancing:0.1,faceUp:'strike_sell',faceDown:'strike_back',named:1333},
 headbutt_dive:{points:["head", "chest", "shoulder"],full:0.74,partial:0.4,glancing:0.14,faceUp:'headbutt_face',faceDown:'headbutt_back',named:17}
};
function clamp01(x){return Math.max(0,Math.min(1,+x||0));}
/* resolve owner input/position to contact subfamily */
function resolve(o){o=o||{};if(o.family&&FAMILIES[o.family])return o.family;
 var p=o.position||o.zone||'',i=o.input||'';
 if(p==='corner')return 'strike_corner';
 if(p==='apron'||p==='springboard')return i==='heavy'?'springboard_dive':'springboard_strike';
 if(p==='top_rope'||p==='middle_rope'||p==='dive')return o.name&&/moonsault/i.test(o.name)?'dive_moonsault':o.name&&/headbutt/i.test(o.name)?'dive_headbutt':o.name&&/450/.test(o.name)?'dive_450':o.name&&/swanton/i.test(o.name)?'dive_swanton':'dive_splash';
 if(p==='running')return i==='heavy'?'clothesline':'strike_running';
 if(p==='back'||p==='grapple_back')return 'strike_back';
 if(i==='light')return 'strike_light_front';
 if(i==='heavy')return 'strike_heavy_front';
 return 'strike';}
function evaluate(o){o=o||{};var fam=resolve(o),f=FAMILIES[fam];
 var overlap=clamp01(o.overlap),align=clamp01(o.alignment==null?1:o.alignment),
 speed=Math.max(0,Math.min(1.5,(o.speed||1))),point=o.point||f.points[0],
 pointOk=f.points.indexOf(point)>=0,
 score=overlap*(0.35+0.65*align)*Math.min(1,speed)*(pointOk?1:0.55);
 var tier=score>=f.full?'full':score>=f.partial?'partial':score>=f.glancing?'glancing':'whiff';
 var face=o.opponentFace==='down'?'down':'up';
 var receiver=tier==='full'?(face==='up'?f.faceUp:f.faceDown)+'_full_sell':
  tier==='partial'?(face==='up'?'partial_stagger_back':'partial_roll_side'):
  tier==='glancing'?'glancing_clutch_'+point:'no_reaction';
 var deliverer=tier==='full'?'land_through_follow':
  tier==='partial'?'deflect_roll_through':
  tier==='glancing'?'stumble_past':'whiff_recover';
 var dmg=tier==='full'?1:tier==='partial'?0.55:tier==='glancing'?0.22:0;
 var sellScale=(0.6+0.4*clamp01(o.receiverDamage==null?0.5:o.receiverDamage))*(o.propLanding?1.35:1);
 var variants=['sell_a','sell_b','sell_c'];
 var variant=variants[Math.abs(Math.floor((o.seed||0)*7+score*13))%3];
 var r={family:fam,tier:tier,score:+score.toFixed(4),point:point,pointOk:pointOk,
  opponentFace:face,receiverReaction:receiver,delivererReaction:deliverer,
  damageScale:dmg,sellScale:+sellScale.toFixed(3),sellVariant:variant,
  knockdown:tier==='full'||(tier==='partial'&&clamp01(o.receiverDamage)>0.8),
  trigger:tier!=='whiff',named:f.named};
 if(g.BANNON_REPLAY_LOG&&o.log!==false)g.BANNON_REPLAY_LOG.record(
  {family:r.family,name:o.name||null,zone:o.zone||null,input:o.input||null,
   result:tier,contact:r});
 return r;}
g.BANNON_CONTACT={families:FAMILIES,evaluate:evaluate,resolve:resolve,
 tiers:['full','partial','glancing','whiff']};
if(typeof module!=='undefined')module.exports=g.BANNON_CONTACT;
})(typeof window!=='undefined'?window:globalThis);
