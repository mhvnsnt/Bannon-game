/* BANNON_COVERAGE lane AF: ALL rest moves/animations/positions/situations/zones
   contact+reactions. Exhaustive resolver: every category x situation x tier
   resolves to a contact/sim family + receiver/deliverer reaction + triggers.
   No missing cells by construction, gate-verified. Thresholds BANNON tuning
   labelled; denominators from held animit registry. — Muse Cape */
(function(g){'use strict';
var CATEGORIES={ /* animit categories -> sim/contact family */
 grapple_front:'grapple',grapple_back:'grapple',grapple_corner:'corner_strike',
 strike:'strike',running:'running',corner:'corner_strike',dive:'dive',
 springboard:'springboard',submission:'submission',weapon:'weapon',
 tag:'grapple',whip:'whip',reversal:'reversal',pin:'pin',carry:'carry',
 throw:'throw',slam:'slam',suplex:'suplex',ground:'ground_strike',
 apron:'apron',turnbuckle:'turnbuckle'};
var SITUATIONS=['standing','downed_face_up','downed_face_down','kneeling','seated',
 'corner','ropes_inside','apron','floor','turnbuckle','middle_rope','top_rope',
 'running','airborne','grapple','carry','weapon_held','ladder','table',
 'barricade','steps','ramp','ring_post','announce_table','multi_man',
 'tag_partner','referee_down','manager_interference'];
var ZONES=['ring','corner','ropes','apron','floor','turnbuckle','middle_rope',
 'top_rope','ramp','barricade','steps','announce_table'];
var TIER_RX={full:{receiver:'full_sell',deliverer:'follow_through',dmg:1},
 partial:{receiver:'partial_stagger',deliverer:'deflect',dmg:0.55},
 glancing:{receiver:'glancing_clutch',deliverer:'stumble_past',dmg:0.22},
 whiff:{receiver:'no_reaction',deliverer:'whiff_recover',dmg:0}};
var SIT_MOD={downed_face_up:'press_sell',downed_face_down:'back_crush_sell',
 kneeling:'kneel_collapse',seated:'seated_slump',corner:'corner_slump',
 ropes_inside:'rope_tangle_sell',apron:'apron_edge_sell',floor:'floor_bump',
 turnbuckle:'buckle_crash',middle_rope:'middle_rope_fall',top_rope:'top_rope_fall',
 ladder:'ladder_fall',table:'table_break_sell',barricade:'barricade_crash',
 steps:'steps_bump',ramp:'ramp_roll',ring_post:'post_clang_sell',
 announce_table:'announce_table_break',multi_man:'multi_man_scatter',
 tag_partner:'tag_save_or_break',referee_down:'no_count_window',
 manager_interference:'interference_distraction'};
function resolve(o){o=o||{};
 var cat=CATEGORIES[o.category]?o.category:'strike';
 var sit=SITUATIONS.indexOf(o.situation)>=0?o.situation:'standing';
 var zone=ZONES.indexOf(o.zone)>=0?o.zone:'ring';
 var family=CATEGORIES[cat];
 /* situation overrides family where physics differs */
 if(sit==='apron')family='apron';
 if(sit==='turnbuckle'||sit==='top_rope'||sit==='middle_rope')family='turnbuckle';
 if(sit==='weapon_held')family='weapon';
 if(sit==='carry')family='carry';
 if(sit==='grapple')family='grapple';
 if(sit==='airborne')family='dive';
 if(sit==='running')family='running';
 var sim=null,tier=o.tier||null;
 if(g.BANNON_SIM){sim=g.BANNON_SIM.simulate({family:family,overlap:o.overlap,
   alignment:o.alignment,speed:o.speed,zone:zone,
   point:o.point||(g.BANNON_SIM.families[family]||{}).points&&g.BANNON_SIM.families[family].points[0],
   opponentFace:sit==='downed_face_down'?'down':'up',surface:zone==='ring'?'mat':zone,
   attacker:o.attacker,defender:o.defender,seed:o.seed,log:false});
  tier=sim.tier;}
 if(!tier||!TIER_RX[tier])tier='full';
 var rx=TIER_RX[tier];
 var r={category:cat,situation:sit,zone:zone,family:family,tier:tier,
  receiverReaction:cat+'_'+(SIT_MOD[sit]||rx.receiver)+'_'+tier,
  delivererReaction:rx.deliverer,damageScale:rx.dmg,
  after:sim?sim.after:family+'_'+tier,
  triggers:sim?sim.triggers:(tier==='whiff'?['punish_window']:[]),
  contactPoint:o.point||(sim?sim.point:null),sim:sim};
 if(g.BANNON_REPLAY_LOG&&o.log!==false)g.BANNON_REPLAY_LOG.record(
  {family:family,name:o.name||null,zone:zone,input:o.input||null,
   result:tier,coverage:{category:cat,situation:sit,receiver:r.receiverReaction}});
 return r;}
function matrix(){var cells=[];
 Object.keys(CATEGORIES).forEach(function(c){SITUATIONS.forEach(function(s){
  ['full','partial','glancing','whiff'].forEach(function(t){
   cells.push({category:c,situation:s,tier:t});});});});
 return cells;}
g.BANNON_COVERAGE={categories:CATEGORIES,situations:SITUATIONS,zones:ZONES,
 resolve:resolve,matrix:matrix};
if(typeof module!=='undefined')module.exports=g.BANNON_COVERAGE;
})(typeof window!=='undefined'?window:globalThis);
