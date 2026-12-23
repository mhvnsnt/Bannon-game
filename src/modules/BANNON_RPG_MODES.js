// BANNON_RPG_MODES.js — career/RPG + booking/GM + universe expansion wired on 2K26 base.
// Sources labelled per system; thresholds BANNON tuning, never claimed extracted. — Muse Cape (lane AX)
(function(g){'use strict';
var ATTRS=['upper','lower','speed','toughness','health','charisma','technique','stamina']; // Def Jam-style + BANNON
function newCareer(name){return{name:name||'Rookie',level:1,xp:0,money:0,fans:100,alignment:0,
 attrs:{upper:10,lower:10,speed:10,toughness:10,health:10,charisma:10,technique:10,stamina:10},
 perks:[],relationships:{},titles:[],injury:0,brand:'Wrestling School',week:1,record:{w:0,l:0,d:0}};}
function gainXP(c,amt,why){c.xp+=amt;var ups=0;while(c.xp>=c.level*100){c.xp-=c.level*100;c.level++;ups++;}
 return{level:c.level,levelUps:ups,why:why||null};}
function train(c,attr,cost){if(ATTRS.indexOf(attr)<0)return{ok:false,reason:'unknown_attr'};
 if(c.money<cost)return{ok:false,reason:'insufficient_money'};c.money-=cost;c.attrs[attr]=Math.min(50,c.attrs[attr]+1);
 return{ok:true,attr:attr,value:c.attrs[attr]};} // 0-50 scale per Def Jam menus
function matchReward(c,r){ // r:{win,rating0to5,titleMatch,ppv}
 var xp=Math.round((r.win?60:25)+(r.rating0to5||3)*10+(r.titleMatch?40:0)+(r.ppv?30:0));
 var pay=Math.round(200+c.fans*0.5+(r.ppv?1000:0));c.money+=pay;c.fans=Math.max(0,c.fans+(r.win?50:-10)+Math.round((r.rating0to5||3)*10));
 if(r.win)c.record.w++;else c.record.l++;var lv=gainXP(c,xp,'match');c.week++;
 return{xp:xp,pay:pay,fans:c.fans,level:lv.level,week:c.week};}
function relationship(c,who,delta,why){c.relationships[who]=(c.relationships[who]||0)+delta;
 return{who:who,value:c.relationships[who],state:c.relationships[who]>=30?'ally':c.relationships[who]<=-30?'enemy':'neutral',why:why||null};}
// Booking/GM (SvR06/07 GM + Wrestling Empire booking/territory, labelled partial/custom)
function newPromotion(name){return{name:name||'BANNON',money:100000,fans:10000,territory:1,roster:[],titles:[],week:1,ratings:[]};}
function bookShow(p,card){ // card:[{a,b,title,stip}]
 var draw=card.reduce(function(s,m){return s+(m.title?3000:1000)+(m.stip?500:0);},0);
 var gate=Math.min(p.territory*5000,draw);var revenue=gate*10;var cost=card.length*2000;
 p.money+=revenue-cost;p.fans+=Math.round(gate/10);p.ratings.push(gate);p.week++;
 return{attendance:gate,revenue:revenue,cost:cost,money:p.money,fans:p.fans,week:p.week};}
function sign(p,w,fee){if(p.money<fee)return{ok:false,reason:'insufficient_money'};
 p.money-=fee;p.roster.push(w);return{ok:true,roster:p.roster.length,money:p.money};}
// Universe calendar (2K26 universe data held assets/modes/wwe2k26-universe-data.json)
function nextWeek(u){u.week=(u.week||1)+1;if(u.week>52){u.week=1;u.year=(u.year||1)+1;}
 u.ppv=(u.week%4===0);return u;}
var SYSTEMS=[
 {id:'career_season',label:'PARTIAL',source:'HCTP/SYM season + 2K26 MyCareer',gap:'choices/title-shot requests/show transfer/faction build'},
 {id:'rpg_attrs_training',label:'CUSTOM',source:'Def Jam FFNY attrs 0-50 + gym',gap:'train/perks/level wired here'},
 {id:'booking_gm',label:'PARTIAL',source:'SvR06/07 GM + Wrestling Empire booking/territory',gap:'book/sign/territory wired here'},
 {id:'universe_calendar',label:'WWE_BASE',source:'2K26 Universe data held',gap:'calendar wired, storylines owed'},
 {id:'relationships',label:'CUSTOM',source:'Wrestling Empire friends/enemies',gap:'ally/enemy wired here'},
 {id:'story_designer',label:'PARTIAL',source:'SvR2010/11 Story Designer',gap:'script scenes/promos owed'},
 {id:'backstage_roam',label:'CUSTOM',source:'SYM backstage + Empire roaming',gap:'boiler-room brawls/miss-match risk owed'},
 {id:'challenge_tower',label:'PARTIAL',source:'HCTP Challenge + 2K14 Defeat Streak',gap:'gauntlet/tower owed'}];
g.BANNON_RPG_MODES={ATTRS:ATTRS,newCareer:newCareer,gainXP:gainXP,train:train,matchReward:matchReward,
 relationship:relationship,newPromotion:newPromotion,bookShow:bookShow,sign:sign,nextWeek:nextWeek,SYSTEMS:SYSTEMS};
if(typeof module!=='undefined')module.exports=g.BANNON_RPG_MODES;
})(typeof window!=='undefined'?window:globalThis);
