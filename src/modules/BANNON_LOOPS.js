/* BANNON_LOOPS — lane BI: modes enforcement + AI logic + RPG/GM/story/backstage/creation/entrances playable loops.
   Builds ON existing BANNON_MODES (140), BANNON_RPG_MODES, BANNON_GM_SEASON, BANNON_UNIVERSE_SIM,
   BANNON_FLOW_2K26, BANNON_TARGETING/CONTACT/REPLAY_LOG. Thresholds BANNON tuning, labelled.
   — Muse Cape (lane BI) */
(function(g){'use strict';
function clamp(v,a,b){return Math.max(a,Math.min(b,v));}
function rng(seed){var s=(seed||12345)>>>0;return function(){s=(s*1664525+1013904223)>>>0;return s/4294967296;};}
function log(kind,data){try{if(g.BANNON_REPLAY_LOG&&g.BANNON_REPLAY_LOG.record)g.BANNON_REPLAY_LOG.record({kind:kind,data:data});}catch(e){}}

/* ---------- 1. MODE RULE ENFORCEMENT ---------- */
var RULES={
 normal:{win:['pin','submission','countout','dq'],dq:true,countout:10,ropeBreak:true,weapons:false,elimination:false},
 hardcore:{win:['pin','submission'],dq:false,countout:0,ropeBreak:false,weapons:true,elimination:false,fallsCountAnywhere:true},
 falls_count_anywhere:{win:['pin','submission'],dq:false,countout:0,ropeBreak:false,weapons:true,fallsCountAnywhere:true},
 ladder:{win:['retrieve'],dq:false,countout:0,ropeBreak:false,weapons:true,objective:'climb_retrieve'},
 table:{win:['table_break'],dq:false,countout:0,weapons:true,objective:'put_through_table'},
 cage:{win:['pin','submission','escape'],dq:false,countout:0,ropeBreak:false,weapons:false,objective:'escape_or_finish'},
 hell_in_a_cell:{win:['pin','submission'],dq:false,countout:0,ropeBreak:false,weapons:true,structure:'cell'},
 royal_rumble:{win:['last_remaining'],dq:false,countout:0,elimination:'over_top_rope_both_feet',entrants:30,intervalSec:90},
 battle_royal:{win:['last_remaining'],dq:false,countout:0,elimination:'over_top_rope_both_feet'},
 elimination_chamber:{win:['last_remaining'],dq:false,countout:0,elimination:'pin_submission',pods:4},
 war_games:{win:['pin','submission'],dq:false,countout:0,team:true,advantageEntry:true},
 first_blood:{win:['bleed'],dq:false,countout:0,weapons:true},
 i_quit:{win:['verbal_submission'],dq:false,countout:0,weapons:true,micCheck:true},
 last_man_standing:{win:['ten_count'],dq:false,countout:0,weapons:true,downCount:10},
 iron_man:{win:['most_falls_time'],dq:true,countout:10,timed:true,falls:true},
 two_out_of_three_falls:{win:['falls_2'],dq:true,countout:10,falls:2},
 submission:{win:['submission'],dq:true,countout:10,ropeBreak:true,onlySubmission:true},
 ultimate_x:{win:['retrieve'],dq:false,countout:0,objective:'cables_retrieve'},
 buried_alive:{win:['bury'],dq:false,countout:0,objective:'casket_bury'},
 inferno:{win:['ignite'],dq:false,countout:0,objective:'set_on_fire',heat:true},
 lumberjack:{win:['pin','submission','countout','dq'],dq:true,countout:10,lumberjacks:true},
 tlc:{win:['retrieve'],dq:false,countout:0,weapons:true,objective:'climb_retrieve'},
 money_in_the_bank:{win:['retrieve'],dq:false,countout:0,weapons:true,objective:'climb_retrieve',briefcase:true},
 extreme_rules:{win:['pin','submission'],dq:false,countout:0,weapons:true,fallsCountAnywhere:true},
 backstage_brawl:{win:['pin','submission','ko'],dq:false,countout:0,weapons:true,fallsCountAnywhere:true,zone:'backstage'},
 parking_lot_brawl:{win:['pin','submission','ko'],dq:false,countout:0,weapons:true,fallsCountAnywhere:true,zone:'parking'},
 king_of_the_hill:{win:['points_time'],dq:false,countout:0,weapons:true,timed:true,zoneControl:true},
 enviro_mental:{win:['pin','submission','ko'],dq:false,countout:0,weapons:true,enviroThrows:true},
 critical:{win:['pin','submission','critical_ko'],dq:true,countout:10,critical:true},
 gruesome:{win:['ko','submission'],dq:false,countout:0,bleedStoppage:true},
 landmine:{win:['pin','submission'],dq:false,countout:0,weapons:true,explosiveRopes:true},
 exploding_barbed_wire:{win:['pin','submission'],dq:false,countout:0,weapons:true,explosiveRopes:true,timer:true},
 casino_battle_royale:{win:['last_remaining'],dq:false,countout:0,elimination:'over_top_rope_both_feet',suits:true},
 score_scramble:{win:['most_points_time'],dq:false,countout:0,timed:true,points:true},
 underground:{win:['ko','submission'],dq:false,countout:0,noPin:true}
};
function normKey(s){return String(s||'normal').toLowerCase().replace(/[^a-z0-9]+/g,'_').replace(/^_|_$/g,'');}
function rulesFor(mode){
 var k=normKey(mode&&mode.name||mode);
 var aliases={hell_in_a_cell:'hell_in_a_cell',hiac:'hell_in_a_cell',mitb:'money_in_the_bank',falls_count_anywhere:'falls_count_anywhere',fca:'falls_count_anywhere','2_out_of_3_falls':'two_out_of_three_falls',royal_rumble_match:'royal_rumble'};
 if(aliases[k])k=aliases[k];
 var base=RULES[k];
 if(!base){ // derive from BANNON_MODES config when present, else normal-with-label
   var cfg=mode&&mode.config||{};
   base={win:cfg.win?[cfg.win]:['pin','submission'],dq:cfg.dq!==false,countout:cfg.countout==null?10:cfg.countout,
     ropeBreak:cfg.ropeBreak!==false,weapons:!!cfg.weapons,elimination:cfg.elimination||false,derived:true};}
 var out={};for(var p in base)out[p]=base[p];out.key=k;out.label=(mode&&mode.name)||k;return out;
}
function newMatch(mode,participants,opts){
 opts=opts||{};var r=rulesFor(mode);
 var st={mode:r.label,rules:r,participants:(participants||[]).map(function(n,i){return{name:n,idx:i,health:100,damage:0,falls:0,points:0,eliminated:false,bleeding:false,down:0,outside:0,heat:0};}),
  clock:0,timeLimit:opts.timeLimit||(r.timed?900:0),finished:false,winner:null,finish:null,events:[],dqWarnings:{}};
 log('match_start',{mode:st.mode});return st;
}
function finish(st,winner,how){st.finished=true;st.winner=winner;st.finish=how;st.events.push({t:st.clock,type:'finish',winner:winner,how:how});log('match_finish',{winner:winner,how:how});return st;}
function alive(st){return st.participants.filter(function(p){return !p.eliminated;});}
function checkLast(st,how){var a=alive(st);if(a.length===1&&st.rules.win.indexOf('last_remaining')>=0)finish(st,a[0].name,how||'last_remaining');}
function enforce(st,ev){ // ev:{type,actor,target,...} returns {allowed,reason,state}
 if(st.finished)return{allowed:false,reason:'match_finished',state:st};
 var r=st.rules,actor=st.participants.filter(function(p){return p.name===ev.actor;})[0],
     target=st.participants.filter(function(p){return p.name===ev.target;})[0];
 function deny(why){st.events.push({t:st.clock,type:'denied',ev:ev.type,reason:why});return{allowed:false,reason:why,state:st};}
 function ok(note){st.events.push({t:st.clock,type:ev.type,actor:ev.actor,target:ev.target,note:note||''});log('mode_event',{mode:st.mode,ev:ev.type});return{allowed:true,state:st};}
 switch(ev.type){
  case 'weapon_use': if(!r.weapons){ if(r.dq){st.dqWarnings[ev.actor]=(st.dqWarnings[ev.actor]||0)+1;
      if(st.dqWarnings[ev.actor]>=1&&target)return finish(st,target.name,'dq'),{allowed:true,reason:'dq_finish',state:st};}
      return deny('weapons_illegal');} return ok('weapon_legal');
  case 'low_blow': case 'eye_poke': case 'foreign_object':
    if(r.dq&&target){finish(st,target.name,'dq');return{allowed:true,reason:'dq_finish',state:st};} return ok('no_dq');
  case 'pin_attempt': if(r.noPin)return deny('pin_not_a_finish_here');
    if(r.win.indexOf('pin')<0&&!r.falls)return deny('pin_not_in_win_conditions');
    if(ev.outsideRing&&!r.fallsCountAnywhere)return deny('pin_outside_ring_illegal');
    if(ev.count>=3){ if(r.falls){actor.falls++; if(actor.falls>=(r.falls===true?99:r.falls))finish(st,actor.name,'falls');}
      else finish(st,actor.name,'pin'); } return ok('pin_'+(ev.count||0));
  case 'submission': if(r.ropeBreak&&ev.ropeBreak)return ok('rope_break');
    if(ev.tap){ if(r.win.indexOf('submission')>=0||r.win.indexOf('verbal_submission')>=0){
      if(r.elimination==='pin_submission'&&target){target.eliminated=true;checkLast(st,'elimination_submission');}
      else finish(st,actor.name,ev.verbal?'i_quit':'submission'); } else return deny('submission_not_finish');}
    return ok('submission_hold');
  case 'countout_tick': if(!r.countout)return deny('no_countout');
    if(target){target.outside=ev.count||target.outside+1;
      if(target.outside>=r.countout)finish(st,actor?actor.name:null,'countout');} return ok('count_'+(target&&target.outside));
  case 'elimination': if(!r.elimination)return deny('no_eliminations');
    if(r.elimination==='over_top_rope_both_feet'&&!(ev.overTopRope&&ev.bothFeet))return deny('not_over_top_both_feet');
    if(target){target.eliminated=true;checkLast(st,'elimination');} return ok('eliminated');
  case 'retrieve': if(r.win.indexOf('retrieve')<0)return deny('no_retrieve_objective');
    finish(st,actor.name,'retrieve');return ok('retrieved');
  case 'table_break': if(r.win.indexOf('table_break')<0)return ok('table_spot_not_finish');
    finish(st,actor.name,'table_break');return ok('table_finish');
  case 'escape': if(r.win.indexOf('escape')<0)return deny('escape_not_finish');
    if(ev.bothFeetFloor){finish(st,actor.name,'cage_escape');return ok('escaped');} return ok('climbing');
  case 'bleed': if(target)target.bleeding=true;
    if(r.win.indexOf('bleed')>=0)finish(st,actor.name,'first_blood');return ok('bleeding');
  case 'down_count': if(target){target.down=ev.count||target.down+1;
      if(r.downCount&&target.down>=r.downCount)finish(st,actor.name,'last_man_standing');} return ok('down_'+(target&&target.down));
  case 'ko': if(r.win.indexOf('ko')>=0||r.win.indexOf('critical_ko')>=0)finish(st,actor.name,ev.critical?'critical_ko':'ko');
    return ok('ko');
  case 'bury': if(r.win.indexOf('bury')<0)return deny('no_bury_finish');finish(st,actor.name,'buried_alive');return ok('buried');
  case 'ignite': if(r.win.indexOf('ignite')<0)return deny('no_inferno_finish');finish(st,actor.name,'inferno');return ok('ignited');
  case 'points': if(actor)actor.points+=ev.amount||1;return ok('points_'+(actor&&actor.points));
  case 'clock': st.clock+=ev.seconds||1;
    if(st.timeLimit&&st.clock>=st.timeLimit){var sorted=st.participants.slice().sort(function(a,b){return (b.falls-a.falls)||(b.points-a.points);});
      finish(st,sorted[0].name,r.falls?'iron_man_time':'time_points');} return ok('clock');
  default: return ok('recorded');
 }
}
function enforceAllModes(){ // every BANNON_MODES entry gets enforceable rules
 var list=(g.BANNON_MODES&&(g.BANNON_MODES.list||g.BANNON_MODES.LIST))||[];
 if(typeof list==='function')list=list();
 var out=list.map(function(m){var r=rulesFor(m);return{name:m.name||m.id,kind:m.kind,label:m.label,win:r.win,dq:r.dq,countout:r.countout,weapons:!!r.weapons,derived:!!r.derived};});
 return{count:out.length,entries:out,builtin:Object.keys(RULES).length};
}

/* ---------- 2. AI LOGIC PROFILES (Fire Pro logic style, BANNON tuning) ---------- */
var ARCHETYPES={
 striker:{strike:.34,grapple:.18,run:.14,dive:.06,submission:.04,taunt:.05,weapon:.04,rest:.05,pin:.10,reversal:.45,aggression:.8,risk:.5,logic:'strike_first'},
 grappler:{strike:.16,grapple:.38,run:.08,dive:.03,submission:.14,taunt:.03,weapon:.03,rest:.05,pin:.10,reversal:.55,aggression:.65,risk:.35,logic:'chain_grapple'},
 high_flyer:{strike:.18,grapple:.12,run:.16,dive:.26,submission:.03,taunt:.08,weapon:.02,rest:.05,pin:.10,reversal:.5,aggression:.75,risk:.85,logic:'aerial'},
 powerhouse:{strike:.24,grapple:.30,run:.10,dive:.01,submission:.05,taunt:.06,weapon:.06,rest:.08,pin:.10,reversal:.35,aggression:.85,risk:.3,logic:'power'},
 technician:{strike:.14,grapple:.26,run:.06,dive:.04,submission:.28,taunt:.02,weapon:.01,rest:.09,pin:.10,reversal:.7,aggression:.55,risk:.3,logic:'limb_work'},
 brawler:{strike:.36,grapple:.14,run:.12,dive:.04,submission:.02,taunt:.06,weapon:.14,rest:.04,pin:.08,reversal:.4,aggression:.95,risk:.6,logic:'brawl'},
 showman:{strike:.18,grapple:.16,run:.12,dive:.12,submission:.04,taunt:.20,weapon:.02,rest:.06,pin:.10,reversal:.5,aggression:.6,risk:.7,logic:'crowd_play'},
 monster:{strike:.26,grapple:.32,run:.08,dive:.0,submission:.06,taunt:.08,weapon:.05,rest:.07,pin:.08,reversal:.3,aggression:.9,risk:.25,logic:'dominate'},
 underdog:{strike:.22,grapple:.18,run:.16,dive:.14,submission:.06,taunt:.04,weapon:.02,rest:.08,pin:.10,reversal:.65,aggression:.7,risk:.75,logic:'comeback'},
 balanced:{strike:.22,grapple:.22,run:.12,dive:.08,submission:.08,taunt:.06,weapon:.04,rest:.08,pin:.10,reversal:.5,aggression:.65,risk:.5,logic:'balanced'}
};
function profileFor(name,arch,over){var p={},a=ARCHETYPES[arch]||ARCHETYPES.balanced;for(var k in a)p[k]=a[k];
 p.name=name;p.archetype=ARCHETYPES[arch]?arch:'balanced';if(over)for(var q in over)p[q]=over[q];return p;}
function aiDecide(profile,ctx,rand){ // ctx:{myHealth,oppHealth,oppDown,oppStunned,zone,weaponAvailable,momentum,lateMatch}
 rand=rand||Math.random;ctx=ctx||{};var w={},k;
 for(k in profile)if(typeof profile[k]==='number')w[k]=profile[k];
 if(ctx.oppDown){w.pin=(w.pin||0)*3;w.dive=(w.dive||0)*2;w.submission=(w.submission||0)*1.8;}
 if(ctx.oppStunned){w.grapple*=1.6;w.strike*=1.3;}
 if(ctx.myHealth<30){w.rest*=2.2;w.dive*=.5;w.taunt*=.3;}
 if(ctx.oppHealth<25){w.pin*=2.5;w.grapple*=1.4;}
 if(!ctx.weaponAvailable)w.weapon=0;
 if(ctx.zone==='corner'){w.dive*=1.8;w.grapple*=1.3;}
 if(ctx.zone==='apron'||ctx.zone==='floor'){w.dive*=1.4;w.weapon*=1.5;}
 if(ctx.lateMatch){w.pin*=1.8;w.taunt*=.4;}
 var acts=['strike','grapple','run','dive','submission','taunt','weapon','rest','pin'],tot=0;
 acts.forEach(function(a){tot+=Math.max(0,w[a]||0);});
 var roll=rand()*tot;
 for(var i=0;i<acts.length;i++){roll-=Math.max(0,w[acts[i]]||0);if(roll<=0)return{action:acts[i],profile:profile.name,archetype:profile.archetype,logic:profile.logic};}
 return{action:'strike',profile:profile.name,archetype:profile.archetype,logic:profile.logic};
}
function aiReversal(profile,ctx,rand){rand=rand||Math.random;ctx=ctx||{};
 var chance=clamp((profile.reversal||.5)*(ctx.myHealth<30?.7:1)*(ctx.lateMatch?1.15:1),.05,.92);
 return{attempt:rand()<chance,chance:+chance.toFixed(3)};}

/* ---------- 3. PLAYABLE LOOPS: RPG / GM / STORY / BACKSTAGE / CREATION / ENTRANCES ---------- */
function newSave(name){return{name:name||'Rookie',week:1,level:1,xp:0,money:500,fans:1000,alignment:0,
 attrs:{upper:10,lower:10,speed:10,toughness:10,charisma:10,technique:10,stamina:10},
 relationships:{},titles:[],record:{w:0,l:0,d:0},brand:'UNLOCKED',storyFlags:{},backstage:{zone:'locker_room',energy:100},
 creation:{wrestler:null,moveset:{},entrance:null,arena:null},gm:{budget:100000,roster:[],ratings:[],cards:[]},log:[]};}
function saveLog(s,msg){s.log.push({week:s.week,msg:msg});log('loop',{msg:msg});return s;}
var RPG={ train:function(s,attr){if(s.money<100)return{ok:false,reason:'need_100'};if(!(attr in s.attrs))return{ok:false,reason:'bad_attr'};
   s.money-=100;s.attrs[attr]=clamp(s.attrs[attr]+1,0,50);s.backstage.energy=clamp(s.backstage.energy-15,0,100);
   saveLog(s,'trained '+attr+' -> '+s.attrs[attr]);return{ok:true,attr:attr,value:s.attrs[attr]};},
 promo:function(s,tone){var gain=Math.round(s.attrs.charisma*(tone==='heel'?1.2:1)*10);s.fans+=gain;
   s.alignment=clamp(s.alignment+(tone==='heel'?-5:5),-100,100);saveLog(s,'promo '+tone+' +'+gain+' fans');return{ok:true,fans:s.fans,alignment:s.alignment};},
 match:function(s,opp,arch,seed){var rand=rng(seed||s.week*977+s.record.w*31+s.record.l*17);
   var mine=(s.attrs.upper+s.attrs.technique+s.attrs.stamina)/3,prof=profileFor(opp,arch);
   var ai=aiDecide(prof,{myHealth:80,oppHealth:80,weaponAvailable:true},rand);
   var winChance=clamp(.5+(mine-15)*.012+(s.level-1)*.01, .08,.92),won=rand()<winChance;
   if(won){s.record.w++;s.xp+=50;s.money+=1000;s.fans+=500;}else{s.record.l++;s.xp+=20;s.money+=300;s.fans+=100;}
   while(s.xp>=s.level*100){s.xp-=s.level*100;s.level++;saveLog(s,'LEVEL UP '+s.level);}
   s.relationships[opp]=(s.relationships[opp]||0)+(won?-5:3);
   saveLog(s,(won?'W':'L')+' vs '+opp+' (ai:'+ai.action+')');
   return{ok:true,won:won,aiAction:ai.action,record:s.record,level:s.level,money:s.money};},
 advanceWeek:function(s){s.week++;s.backstage.energy=100;s.money+=250;saveLog(s,'week '+s.week);return{ok:true,week:s.week};}
};
var GM={ bookCard:function(s,show,matches){if(!matches||!matches.length)return{ok:false,reason:'empty_card'};
   var card={week:s.week,show:show||'Weekly',matches:matches,rating:null};s.gm.cards.push(card);
   saveLog(s,'booked '+card.show+' '+matches.length+' matches');return{ok:true,card:card};},
 simShow:function(s,seed){var card=s.gm.cards[s.gm.cards.length-1];if(!card)return{ok:false,reason:'no_card'};
   var rand=rng(seed||s.week*613);var total=0;
   card.results=card.matches.map(function(m){var q=clamp(2+rand()*3+(m.title?0.5:0)+(m.stipulation?0.3:0),0,5);
     total+=q;return{match:m,quality:+q.toFixed(2),winner:rand()<.5?m.a:m.b};});
   card.rating=+(total/card.matches.length).toFixed(2);s.gm.ratings.push(card.rating);
   var gate=Math.round(card.rating*4000);s.gm.budget+=gate;s.money+=Math.round(gate*.1);
   saveLog(s,'show rating '+card.rating+' gate '+gate);return{ok:true,rating:card.rating,gate:gate,results:card.results};},
 sign:function(s,name,cost){if(s.gm.budget<cost)return{ok:false,reason:'budget'};s.gm.budget-=cost;s.gm.roster.push(name);
   saveLog(s,'signed '+name);return{ok:true,roster:s.gm.roster.slice()};}
};
var STORY={ nodes:{
  debut:{text:'Debut night. Veteran mocks you backstage.',choices:{respect:'earn_respect',attack:'start_feud',promo:'crowd_pop'}},
  earn_respect:{text:'Veteran nods. Tag match offered.',choices:{accept:'tag_run',refuse:'solo_path'}},
  start_feud:{text:'Feud ignited. GM books you next week.',choices:{escalate:'street_fight',cool:'promo_war'}},
  crowd_pop:{text:'Crowd chants your name.',choices:{ride:'title_picture',humble:'earn_respect'}},
  tag_run:{text:'Tag run builds momentum.',choices:{split:'start_feud',champs:'title_picture'}},
  solo_path:{text:'Solo grind, midcard.',choices:{grind:'title_picture',turn:'start_feud'}},
  street_fight:{text:'Street fight stipulation.',choices:{win_big:'title_picture',lose_hard:'solo_path'}},
  promo_war:{text:'Promo war heats up.',choices:{shoot:'street_fight',outtalk:'crowd_pop'}},
  title_picture:{text:'Title picture. Champion awaits.',choices:{challenge:'champion',wait:'solo_path'}},
  champion:{text:'Champion. Defend or fall.',choices:{defend:'champion',rematch:'title_picture'}}},
 play:function(s,node,choice){var n=STORY.nodes[node];if(!n)return{ok:false,reason:'bad_node'};
   var next=n.choices[choice];if(!next)return{ok:false,reason:'bad_choice',choices:Object.keys(n.choices)};
   s.storyFlags[node]=choice;saveLog(s,'story '+node+' -> '+next);
   return{ok:true,from:node,next:next,text:STORY.nodes[next].text,choices:Object.keys(STORY.nodes[next].choices)};}
};
var BACKSTAGE={ zones:{locker_room:['gym','hallway','promo_area'],gym:['locker_room','medical'],hallway:['locker_room','gm_office','parking','arena_entrance'],
   gm_office:['hallway'],promo_area:['locker_room','arena_entrance'],medical:['gym','hallway'],parking:['hallway'],arena_entrance:['promo_area','hallway']},
 move:function(s,to){var from=s.backstage.zone;
   if((BACKSTAGE.zones[from]||[]).indexOf(to)<0)return{ok:false,reason:'not_connected',from:from,to:to,exits:BACKSTAGE.zones[from]};
   s.backstage.zone=to;s.backstage.energy=clamp(s.backstage.energy-2,0,100);saveLog(s,'backstage '+from+' -> '+to);
   return{ok:true,zone:to,exits:BACKSTAGE.zones[to]};},
 interact:function(s,what){var z=s.backstage.zone;
   if(what==='train'&&z==='gym')return RPG.train(s,'upper');
   if(what==='promo'&&z==='promo_area')return RPG.promo(s,'face');
   if(what==='heal'&&z==='medical'){s.backstage.energy=100;saveLog(s,'healed');return{ok:true,energy:100};}
   if(what==='book'&&z==='gm_office')return GM.bookCard(s,'Weekly',[{a:s.name,b:'Rival'}]);
   return{ok:false,reason:'not_here',zone:z,what:what};}
};
var CREATION={ wrestler:function(s,spec){spec=spec||{};s.creation.wrestler={name:spec.name||s.name,archetype:spec.archetype||'balanced',
    height:spec.height||'6ft',weight:spec.weight||'220lb',attire:spec.attire||'default',alignment:spec.alignment||'face'};
   saveLog(s,'created wrestler '+s.creation.wrestler.name);return{ok:true,wrestler:s.creation.wrestler};},
 moveset:function(s,slots){ // slots {position:moveName} validated vs 2K26 positions when available
   var valid=null;try{if(g.BANNON_2K26_POSITIONS&&g.BANNON_2K26_POSITIONS.positions)valid=g.BANNON_2K26_POSITIONS.positions;}catch(e){}
   var bad=[];Object.keys(slots||{}).forEach(function(p){if(valid&&valid.indexOf(p)<0)bad.push(p);});
   if(bad.length)return{ok:false,reason:'bad_positions',bad:bad};
   s.creation.moveset=slots;saveLog(s,'moveset '+Object.keys(slots).length+' slots');return{ok:true,slots:Object.keys(slots).length};},
 finisher:function(s,spec){s.creation.finisher=spec;saveLog(s,'finisher '+(spec&&spec.name));return{ok:true,finisher:spec};}
};
var ENTRANCE={ build:function(s,spec){spec=spec||{};var steps=[
   {t:0,cue:'music',detail:spec.music||'theme'},{t:2,cue:'tron',detail:spec.tron||'nameplate'},
   {t:4,cue:'pyro',detail:spec.pyro||'none'},{t:6,cue:'walk',detail:spec.walk||'confident'},
   {t:14,cue:'ring_entry',detail:spec.entry||'steps'},{t:18,cue:'pose',detail:spec.pose||'taunt'}];
   s.creation.entrance={name:spec.name||s.name,steps:steps};saveLog(s,'entrance built');
   return{ok:true,entrance:s.creation.entrance};},
 play:function(s){if(!s.creation.entrance)return{ok:false,reason:'no_entrance'};
   return{ok:true,cues:s.creation.entrance.steps.map(function(x){return x.t+'s '+x.cue+': '+x.detail;})};}
};
function fullLoopDemo(seed){var s=newSave('Demo');var out=[];
 out.push(CREATION.wrestler(s,{name:'Demo',archetype:'striker'}));
 out.push(CREATION.moveset(s,{grapple_front:'Chokeslam 18 (2K17)',strike_light_front:'Jab'}));
 out.push(ENTRANCE.build(s,{music:'theme',pyro:'corner'}));out.push(ENTRANCE.play(s));
 out.push(BACKSTAGE.move(s,'gym'));out.push(BACKSTAGE.interact(s,'train'));
 out.push(BACKSTAGE.move(s,'locker_room'));out.push(BACKSTAGE.move(s,'promo_area'));out.push(BACKSTAGE.interact(s,'promo'));
 out.push(STORY.play(s,'debut','promo'));
 out.push(RPG.match(s,'Rival','brawler',seed||42));
 out.push(GM.sign(s,'Rival',5000));
 out.push(GM.bookCard(s,'Weekly',[{a:'Demo',b:'Rival',title:true,stipulation:'ladder'}]));
 out.push(GM.simShow(s,seed||42));out.push(RPG.advanceWeek(s));
 var m=newMatch('ladder',['Demo','Rival']);enforce(m,{type:'weapon_use',actor:'Demo',target:'Rival'});
 enforce(m,{type:'retrieve',actor:'Demo',target:'Rival'});
 return{save:s,steps:out,match:{finished:m.finished,winner:m.winner,finish:m.finish}};
}
function overlay(){if(typeof document==='undefined')return;
 if(!/[?&]loops=1/.test(location.search))return;
 var d=document.createElement('div');d.id='bannon-loops';
 d.style.cssText='position:fixed;inset:auto 8px 8px 8px;z-index:99999;background:rgba(8,8,14,.92);color:#fff;font:13px system-ui;padding:12px;border:1px solid #f5c518;border-radius:10px;max-height:46vh;overflow:auto';
 var demo=fullLoopDemo(42),modes=enforceAllModes();
 d.innerHTML='<b>BANNON LOOPS</b> modes enforceable: '+modes.count+' (+'+modes.builtin+' builtin) · AI archetypes: '+Object.keys(ARCHETYPES).length+
  '<br>Demo loop: W/L '+demo.save.record.w+'/'+demo.save.record.l+' · level '+demo.save.level+' · fans '+demo.save.fans+
  ' · show rating '+(demo.save.gm.ratings[0]||'-')+' · ladder finish '+demo.match.finish+' ('+demo.match.winner+')'+
  '<br>'+demo.save.log.map(function(x){return 'W'+x.week+' '+x.msg;}).join('<br>');
 document.body.appendChild(d);}
var api={version:'laneBI-1',RULES:RULES,rulesFor:rulesFor,newMatch:newMatch,enforce:enforce,enforceAllModes:enforceAllModes,
 ARCHETYPES:ARCHETYPES,profileFor:profileFor,aiDecide:aiDecide,aiReversal:aiReversal,
 newSave:newSave,RPG:RPG,GM:GM,STORY:STORY,BACKSTAGE:BACKSTAGE,CREATION:CREATION,ENTRANCE:ENTRANCE,fullLoopDemo:fullLoopDemo};
g.BANNON_LOOPS=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
if(typeof document!=='undefined'){if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',overlay);else overlay();}
})(typeof window!=='undefined'?window:globalThis);
