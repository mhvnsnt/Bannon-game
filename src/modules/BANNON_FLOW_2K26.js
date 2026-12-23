// BANNON_FLOW_2K26.js — menu/match/selection/universe flow (lane BC)
// Built on found built work: UniverseHub.tsx, K2MainMenu.tsx, wwe2k26-mode-screens.json (12 modes),
// wwe2k26-universe-data.json, BANNON_MENU_2K26 live copy in BANNON_ARENA_2K26.js, BANNON_MODES (140).
(function(g){'use strict';
var SCREENS={
 main:{title:'BANNON',items:['PLAY','UNIVERSE','PROMOTER','LIFE IN LIMBO','CREATIONS','OPTIONS'],next:{PLAY:'matchtype',UNIVERSE:'universe',PROMOTER:'universe', 'LIFE IN LIMBO':'universe',CREATIONS:'selection',OPTIONS:'main'}},
 matchtype:{title:'MATCH TYPE',items:['ONE ON ONE','TWO ON TWO','TRIPLE THREAT','FATAL 4-WAY','ROYAL RUMBLE','STEEL CAGE','HELL IN A CELL','LADDER','TABLE','EXTREME RULES','SUBMISSION','IRON MAN','FIRST BLOOD','ULTIMATE X'],next:{'*':'rules'}},
 rules:{title:'MATCH RULES',items:['WIN: PIN / SUBMISSION','DQ: ON','COUNT-OUT: ON','ROPE BREAK: ON','ENTRANCES: ON','DIFFICULTY: LEGEND'],next:{'*':'selection'}},
 selection:{title:'SELECT SUPERSTAR',items:['PLAYER 1','PLAYER 2','ARENA','CONFIRM'],next:{'*':'match'}},
 match:{title:'MATCH',items:['ENTRANCE','FIGHT','PAUSE','FINISH'],next:{'*':'results'}},
 results:{title:'RESULTS',items:['REMATCH','CHANGE MATCH','MAIN MENU'],next:{REMATCH:'match','CHANGE MATCH':'matchtype','MAIN MENU':'main'}},
 universe:{title:'UNIVERSE',items:['WEEK CARD','TITLES','NEWS','STORY ACTIONS','SIM / PLAY','DRAFT','WATCH SHOW','STANDINGS','RANKINGS','FREE AGENTS'],next:{'WEEK CARD':'matchtype','SIM / PLAY':'match','WATCH SHOW':'match','*':'universe'}}
};
function create(){var s={screen:'main',history:[],config:{matchType:null,rules:{},p1:null,p2:null,arena:null}};
 function go(to){s.history.push(s.screen);s.screen=to;return s.screen;}
 return{state:s,screens:SCREENS,
  select:function(item){var sc=SCREENS[s.screen];if(!sc||sc.items.indexOf(item)<0)return null;
   if(s.screen==='matchtype')s.config.matchType=item;
   var nx=sc.next[item]||sc.next['*']||s.screen;return go(nx);},
  back:function(){if(s.history.length)s.screen=s.history.pop();return s.screen;},
  breadcrumb:function(){return s.history.concat(s.screen).join(' > ');}};}
g.BANNON_FLOW_2K26={SCREENS:SCREENS,create:create,
 MODES:[['Universe','wired'],['Promoter','wired'],['Life in Limbo','wired'],['History','partial'],['Tournament','wired'],['The Training Ground','wired'],['Promo','wired'],['Stables','wired'],['God Within','wired'],['Jukebox','refs-only'],['MyStats','partial']]};
if(typeof module!=='undefined')module.exports=g.BANNON_FLOW_2K26;
})(typeof window!=='undefined'?window:globalThis);
// — Muse Cape (lane BC)
