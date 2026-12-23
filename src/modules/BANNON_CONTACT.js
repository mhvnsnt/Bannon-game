/* BANNON_CONTACT lane AC: full/partial/glancing contact dynamics.
   Model labelled: thresholds are BANNON tuning (no 2K26 threshold table held);
   structure follows 2K26 evidence: combat-physics/ragdoll reactions vary by
   how/where contact lands, prop/uneven-surface reactions, heavier bumps.
   — Muse Cape */
(function(g){'use strict';
var FAMILIES={
 dive:{points:['head','chest','abdomen','hips','legs'],full:0.72,partial:0.38,glancing:0.12,faceUp:'splash_press',faceDown:'back_crush'},
 springboard:{points:['head','chest','shoulder','abdomen'],full:0.70,partial:0.36,glancing:0.12,faceUp:'springboard_press',faceDown:'springboard_back'},
 running:{points:['head','chest','shoulder','arm'],full:0.68,partial:0.34,glancing:0.10,faceUp:'running_press',faceDown:'running_back'},
 clothesline:{points:['neck','chest','shoulder','head'],full:0.75,partial:0.40,glancing:0.14,faceUp:'lariat_flip',faceDown:'lariat_back'},
 strike:{points:['head','chest','abdomen','arm','leg'],full:0.65,partial:0.32,glancing:0.10,faceUp:'strike_sell',faceDown:'strike_back'},
 headbutt_dive:{points:['head','chest','shoulder'],full:0.74,partial:0.40,glancing:0.14,faceUp:'headbutt_face',faceDown:'headbutt_back'}
};
function clamp01(x){return Math.max(0,Math.min(1,+x||0));}
/* score: overlap(0..1 area/depth) * alignment(cos) * speedFactor, point match bonus.
   Trigger thresholds per family: >=full full anim+reaction; >=partial partial
   (receiver reacts, deliverer deflects/rolls through); >=glancing glancing
   (stagger/clutch, no knockdown unless stamina low); below = whiff. */
function evaluate(o){o=o||{};var f=FAMILIES[o.family]||FAMILIES.strike;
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
 /* after-reaction variation: stamina/damage state scales sell length/intensity,
    prop/uneven landing adds reaction (2K26 evidence), deterministic seed pick */
 var sellScale=(0.6+0.4*clamp01(o.receiverDamage==null?0.5:o.receiverDamage))*(o.propLanding?1.35:1);
 var variants=['sell_a','sell_b','sell_c'];
 var variant=variants[Math.abs(Math.floor((o.seed||0)*7+score*13))%3];
 var r={family:o.family||'strike',tier:tier,score:+score.toFixed(4),point:point,
  opponentFace:face,receiverReaction:receiver,delivererReaction:deliverer,
  damageScale:dmg,sellScale:+sellScale.toFixed(3),sellVariant:variant,
  knockdown:tier==='full'||(tier==='partial'&&clamp01(o.receiverDamage)>0.8),
  trigger:tier!=='whiff'};
 if(g.BANNON_REPLAY_LOG&&o.log!==false)g.BANNON_REPLAY_LOG.record(
  {family:r.family,name:o.name||null,zone:o.zone||null,input:o.input||null,
   result:tier,contact:r});
 return r;}
g.BANNON_CONTACT={families:FAMILIES,evaluate:evaluate,
 tiers:['full','partial','glancing','whiff']};
if(typeof module!=='undefined')module.exports=g.BANNON_CONTACT;
})(typeof window!=='undefined'?window:globalThis);
