/* BANNON_CONTACT lane AD+AG: all moves/positions/zones contact.
   Subfamilies front/back/corner/light/heavy/running strikes, dives, springboards
   with contact points/reactions/triggers hit/partial/glancing/whiff.
   Denominators = held animit registry named variants (lane AA/M); thresholds
   BANNON tuning labelled (no 2K26 threshold table held), structure evidence-based.
   — Muse Cape (lanes AD/AG) */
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
 headbutt_dive:{points:["head", "chest", "shoulder"],full:0.74,partial:0.4,glancing:0.14,faceUp:'headbutt_face',faceDown:'headbutt_back',named:17},
 grapple_front:{points:["neck", "shoulder", "arm", "waist"],full:0.66,partial:0.32,glancing:0.1,faceUp:'grapple_lock_front',faceDown:'grapple_back_drag',named:3306},
 grapple_back_hold:{points:["waist", "arm", "neck", "back"],full:0.66,partial:0.32,glancing:0.1,faceUp:'grapple_lock_back',faceDown:'grapple_back_crush',named:154},
 grapple_corner:{points:["neck", "chest", "arm", "waist"],full:0.68,partial:0.34,glancing:0.12,faceUp:'corner_grapple_slump',faceDown:'corner_grapple_back',named:652},
 grapple_apron:{points:["neck", "arm", "waist", "chest"],full:0.7,partial:0.36,glancing:0.14,faceUp:'apron_grapple_teeter',faceDown:'apron_grapple_back',named:121},
 grapple_floor:{points:["neck", "arm", "waist", "head"],full:0.68,partial:0.34,glancing:0.12,faceUp:'floor_grapple_drag',faceDown:'floor_grapple_back',named:32},
 grapple_rope:{points:["neck", "arm", "chest", "waist"],full:0.68,partial:0.34,glancing:0.12,faceUp:'rope_grapple_lean',faceDown:'rope_grapple_back',named:186},
 chain_grapple:{points:["arm", "wrist", "shoulder", "neck"],full:0.6,partial:0.26,glancing:0.04,faceUp:'chain_lock_counter',faceDown:'chain_back_control',named:647},
 chain_reversal:{points:["arm", "shoulder", "neck", "waist"],full:0.62,partial:0.28,glancing:0.06,faceUp:'chain_escape_spin',faceDown:'chain_reversal_back',named:530},
 submission_standing:{points:["neck", "arm", "leg", "back"],full:0.68,partial:0.34,glancing:0.12,faceUp:'submission_wrench_stand',faceDown:'submission_back_wrench',named:273},
 submission_ground:{points:["leg", "arm", "neck", "back"],full:0.68,partial:0.34,glancing:0.12,faceUp:'submission_tap_struggle',faceDown:'submission_prone_wrench',named:273},
 submission_rope_break:{points:["leg", "arm", "neck"],full:0.6,partial:0.26,glancing:0.04,faceUp:'rope_break_release',faceDown:'rope_break_back_release',named:273},
 carry:{points:["waist", "hips", "shoulder", "neck"],full:0.66,partial:0.32,glancing:0.1,faceUp:'carry_lift_struggle',faceDown:'carry_back_struggle',named:85},
 carry_slam:{points:["back", "hips", "neck", "head"],full:0.74,partial:0.4,glancing:0.18,faceUp:'carry_slam_impact',faceDown:'carry_slam_back_impact',named:85},
 carry_throw_ropes:{points:["waist", "hips", "arm"],full:0.72,partial:0.38,glancing:0.16,faceUp:'throw_over_ropes_flight',faceDown:'throw_ropes_back_flight',named:85},
 drag:{points:["arm", "leg", "neck", "waist"],full:0.58,partial:0.24,glancing:0.02,faceUp:'drag_pull_stumble',faceDown:'drag_prone_pull',named:85},
 downed_strike:{points:["head", "chest", "abdomen", "leg", "arm"],full:0.66,partial:0.32,glancing:0.1,faceUp:'downed_strike_curl',faceDown:'downed_strike_back_arch',named:654},
 downed_grapple:{points:["leg", "arm", "neck", "waist"],full:0.64,partial:0.3,glancing:0.08,faceUp:'downed_grapple_turn',faceDown:'downed_grapple_back_turn',named:654},
 ground_pound:{points:["head", "chest", "abdomen"],full:0.7,partial:0.36,glancing:0.14,faceUp:'ground_pound_cover',faceDown:'ground_pound_back_cover',named:654},
 corner_downed:{points:["head", "chest", "abdomen", "leg"],full:0.68,partial:0.34,glancing:0.12,faceUp:'corner_downed_stomp_curl',faceDown:'corner_downed_back',named:652},
 apron_strike:{points:["head", "chest", "neck", "arm"],full:0.68,partial:0.34,glancing:0.12,faceUp:'apron_strike_teeter',faceDown:'apron_strike_back_teeter',named:121},
 floor_strike:{points:["head", "chest", "abdomen", "arm"],full:0.66,partial:0.32,glancing:0.1,faceUp:'floor_strike_stagger',faceDown:'floor_strike_back',named:32},
 weapon_strike:{points:["head", "chest", "abdomen", "arm", "leg", "back"],full:0.72,partial:0.38,glancing:0.16,faceUp:'weapon_strike_crumple',faceDown:'weapon_strike_back_crumple',named:212},
 weapon_throw:{points:["head", "chest", "abdomen", "arm"],full:0.7,partial:0.36,glancing:0.14,faceUp:'weapon_throw_stagger',faceDown:'weapon_throw_back',named:212},
 weapon_setup:{points:["arm", "waist", "neck", "leg"],full:0.62,partial:0.28,glancing:0.06,faceUp:'weapon_setup_position',faceDown:'weapon_setup_back',named:212},
 weapon_break_contact:{points:["head", "back", "chest", "abdomen"],full:0.76,partial:0.42,glancing:0.2,faceUp:'weapon_break_impact',faceDown:'weapon_break_back_impact',named:212},
 tag:{points:["hand", "arm", "shoulder"],full:0.58,partial:0.3,glancing:0.1,faceUp:'tag_touch_reach',faceDown:'tag_back_reach',named:83},
 double_team:{points:["neck", "arm", "waist", "chest", "leg"],full:0.7,partial:0.36,glancing:0.14,faceUp:'double_team_lift',faceDown:'double_team_back_lift',named:83},
 whip:{points:["arm", "wrist", "shoulder"],full:0.6,partial:0.26,glancing:0.04,faceUp:'whip_rebound_run',faceDown:'whip_back_rebound',named:66},
 whip_corner:{points:["back", "shoulder", "chest"],full:0.7,partial:0.36,glancing:0.14,faceUp:'whip_corner_impact',faceDown:'whip_corner_back_impact',named:66},
 rope_lean:{points:["neck", "chest", "arm", "back"],full:0.62,partial:0.28,glancing:0.06,faceUp:'rope_lean_choke',faceDown:'rope_lean_back_choke',named:20},
 turnbuckle:{points:["head", "chest", "abdomen", "arm"],full:0.7,partial:0.36,glancing:0.14,faceUp:'turnbuckle_mount_sell',faceDown:'turnbuckle_back_sell',named:11},
 middle_rope:{points:["head", "chest", "abdomen", "neck"],full:0.7,partial:0.36,glancing:0.14,faceUp:'middle_rope_hang_sell',faceDown:'middle_rope_back_sell',named:98},
 top_rope_standing:{points:["head", "chest", "abdomen", "arm"],full:0.72,partial:0.38,glancing:0.16,faceUp:'top_rope_stand_sell',faceDown:'top_rope_back_sell',named:59},
 barricade:{points:["back", "chest", "abdomen", "head"],full:0.74,partial:0.4,glancing:0.18,faceUp:'barricade_impact_fold',faceDown:'barricade_back_impact',named:32},
 announce_table:{points:["back", "hips", "neck", "head"],full:0.78,partial:0.44,glancing:0.22,faceUp:'table_break_impact',faceDown:'table_break_back_impact',named:32},
 pin:{points:["shoulder", "chest", "leg", "arm"],full:0.58,partial:0.24,glancing:0.02,faceUp:'pin_shoulder_press',faceDown:'pin_back_press',named:83},
 reversal_counter:{points:["arm", "neck", "waist", "leg"],full:0.64,partial:0.3,glancing:0.08,faceUp:'reversal_counter_spin',faceDown:'reversal_counter_back',named:530},
 taunt_contact:{points:["chest", "shoulder", "head"],full:0.58,partial:0.3,glancing:0.1,faceUp:'taunt_interrupt_stagger',faceDown:'taunt_back_interrupt',named:1125},
 referee_contact:{points:["chest", "arm", "shoulder"],full:0.58,partial:0.3,glancing:0.1,faceUp:'referee_bump_fall',faceDown:'referee_back_bump',named:1}
};
function clamp01(x){return Math.max(0,Math.min(1,+x||0));}
/* resolve owner input/position to contact subfamily */
function resolve(o){o=o||{};if(o.family&&FAMILIES[o.family])return o.family;
 var p=o.position||o.zone||'',i=o.input||'';
 if(i==='grab'&&p==='corner')return 'grapple_corner';
 if(i==='grab'&&p==='apron')return 'grapple_apron';
 if(p==='corner')return 'strike_corner';
 if(p==='apron'||p==='springboard')return i==='heavy'?'springboard_dive':'springboard_strike';
 if(p==='top_rope'||p==='middle_rope'||p==='dive')return o.name&&/moonsault/i.test(o.name)?'dive_moonsault':o.name&&/headbutt/i.test(o.name)?'dive_headbutt':o.name&&/450/.test(o.name)?'dive_450':o.name&&/swanton/i.test(o.name)?'dive_swanton':'dive_splash';
 if(p==='running')return i==='heavy'?'clothesline':'strike_running';
 var n=(o.name||'').toLowerCase();
 if(/submission|tap|armbar|figure|sharpshooter|ankle|chokehold|sleeper/.test(n))return p==='downed'||p==='ground'?'submission_ground':'submission_standing';
 if(/weapon|chair|sledge|kendo|ladder|table/.test(n)&&i==='throw')return 'weapon_throw';
 if(p==='weapon'||i==='weapon')return 'weapon_strike';
 if(p==='carry')return i==='heavy'?'carry_slam':'carry';
 if(p==='drag')return 'drag';
 if(p==='downed'||p==='ground')return i==='grab'?'downed_grapple':i==='heavy'?'ground_pound':'downed_strike';
 if(p==='tag')return 'tag';
 if(p==='double_team')return 'double_team';
 if(p==='chain')return i==='dodge_rev'||i==='reversal'?'chain_reversal':'chain_grapple';
 if(p==='whip')return 'whip';
 if(p==='barricade')return 'barricade';
 if(p==='table')return 'announce_table';
 if(p==='pin')return 'pin';
 if(i==='grab'&&p==='corner')return 'grapple_corner';
 if(i==='grab'&&p==='apron')return 'grapple_apron';
 if(i==='grab'&&p==='floor')return 'grapple_floor';
 if(i==='grab'&&(p==='back'||p==='grapple_back'))return 'grapple_back_hold';
 if(i==='grab')return 'grapple_front';
 if(p==='floor')return 'floor_strike';
 if(p==='apron')return 'apron_strike';
 if(p==='turnbuckle')return 'turnbuckle';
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
