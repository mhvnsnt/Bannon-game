import {lifts} from './lift123.js'
import {objectives} from "./joins126.js"
import {towers,levels,badge} from './tower122.js'
import {sounds,displays,cue120} from './cues120.js'
import {pack,props} from './bank119.js'
import {rack,catalog,crew,deskSet} from './catalog108.js'
import {rows58} from './physics58.js'
import {cards} from './flight41.js'
import {draw39} from './bracket39.js'
import {songs} from "./sound32.js"
import {season,clearBrand} from './season.js'
import {fitting} from './guest39.js'
import {menuCell,rulesOpen} from './setup.js'
const tiles=[],pages=['PRODUCTION','CAMERA','CREATE ARENA','ENTRANCE','MATCH','SUPERSTAR','UNIVERSE','PARTS KIT','BELT STUDIO','TEMPLATES','MOTION LAB','COMBO','DECISIONS','TOUCH','GOD WITHIN','PRACTICE','RINGSIDE','CREATE RING','CPU SEQUENCE','SPECIALS','WORKSHOP','SHOT CALLER','BRAWL','PROP STUDIO','RIG ROOM','CUP','TAPES','ARCHIVE','HKT','2K26 PROPS','MATCH BANKS','BOOKING','GOD WITHIN'],angles=['DEFAULT','CLOSE','WIDE','HARD CAM','RINGSIDE','CRANE','DIRECTOR',...Array.from({length:11},(_,i)=>'POD '+(i+1))],lights=['SHOW','ENTRANCE','DARK','HOUSE'],tones=['ORIGINAL','RUBY','ICE','GOLD','ONYX']
export function panel(c,f){clearBrand();let n=0;const [l,t,w,h]=canvas.safeArea,W=Math.min(332,w-16),x=l+(w-W)*.5,y=t+58+Math.max(0,(h-394)/2),b=f?.bout
 function button(i,j,count,label,hot=false,unit=1){let v=tiles[n]??(tiles[n]=spawn({style:'',press:{},text:''}));n++;const [X,Y,A,B]=c.panel?[x+j*W/count,y+i*Math.min(42,(h-58)/8),W/count-3,Math.min(42,(h-58)/8)*unit-3]:menuCell(1);v.text=label;v.style=`position:absolute;left:${X}px;top:${Y}px;width:${A}px;height:${B}px;text-align:center;overflow-wrap:anywhere;overflow:hidden;background:${hot?'#efbb60':'#0a1424f7'};border-left:4px solid ${hot?'#fff2cf':'#358caa'};font:900 italic 12px Arial;color:${hot?'#081324':'#eff8ff'};display:flex;align-items:center;justify-content:center;&:active{background:#358caa}`;return v.press.pressed}
 if(c.gallery&&pointer.down)c.gallery=false
 if(!b||b.ready||b.winner||c.clean||c.editing)c.panel=0
 if(c.options&&!rulesOpen()&&!c.casting&&!c.editing&&!b?.ready&&!c.clean&&!c.panel){if(button(5,0,2,'PRODUCTION',true)){c.options=false;c.panel=1}}
 else if(c.panel){const p=c.panel-1,k=c.venue*10
 if(p!==5&&button(0,0,2,p===2?lights[c.sets[k]]+' LIGHTS':pages[p],true)&&p){if(p===2)c.sets[k]=(c.sets[k]+1)%4;else c.panel=1}
 if(button(0,1,2,p?'‹ BACK':'PLAY   ›'))c.panel=p?1:0
 function spin(i,label,arr,key,a=c){const v=a[key]||0;if(button(i,0,4,'‹'))a[key]=(v+arr.length-1)%arr.length;const prev=button(i,1,4,label);if(button(i,1,2,arr[v],true)||prev)a[key]=(v+1)%arr.length}
 if(!p&&button(7,0,2,'GOD WITHIN',true))c.panel=15
 if(p===14){let j=c.arc,r=stories[j],i=c.chapters[j];if(button(1,0,1,r[0]+'   /   '+i+' OF '+r[1].length,true))c.arc=(j+1)%5;button(2,0,1,(r[1][i]||'COMPLETE').slice(0,42));button(3,0,1,(r[1][i]||'').slice(42));button(4,0,1,(objectives[j]?.[i]||'TRIAL')+' / HEAT '+c.fire33);if(j===0&&i===0){if(button(5,0,1,'ISLAND BOUT   ›',true)){c.chapters[j]++;c.isle=true;c.panel=0;c.scored=false}}
 else if(j===0&&i===1){for(let z=0;z<3;z++)if(button(5,z,3,['MAIME','FINXSSE','ONYX'][z],!(c.talk46&(1<<z)))){c.talk46|=1<<z;c.voice46=z+1}
 if(c.talk46){button(3,0,1,['','maime: trust your feet','finxsse: make the first move','onyx: meet me on the boards'][c.voice46]||'');if(c.talk46===7&&button(4,0,1,'CONTINUE',true))c.chapters[j]++}}
 else if(j===0&&i===3||j===1&&i===2){for(let z=0;z<2;z++)if(button(5,z,2,z?'ENDURANCE':'POWER',true)){c.path46[j]=z+1;c.chapters[j]++}}
 else if(button(5,0,1,'ISLAND BOUT   ›  '+c.wins46[j]+' WINS',true)){c.isle=true;c.panel=0;c.scored=false}if(button(6,0,1,'RETURN TO RING')){c.isle=false;c.panel=0}}
 if(!p){for(let i=1;i<=5;i++)if(button(i,0,1,pages[i]+'    ›'))c.panel=i+1;if(button(6,0,2,'UNIVERSE',true))c.panel=7;if(button(6,1,2,'ROSTER / RULES')){c.panel=0;c.options=true}}
 if(p===1){spin(1,'VIEW',angles,'lens');spin(2,'ZOOM',['1×','1.15×','1.3×','0.85×'],'zoom');spin(3,'LIGHT',lights,k,c.sets);spin(4,'TRACK',['NORMAL','SLOW','FAST'],'pan');if(button(5,0,1,'RESET'))c.lens=c.zoom=c.pan=0}
 if(p===2){if(button(7,0,1,"PARTS KIT  /  SAVES",true))c.panel=8;if(button(1,0,2,'TEMPLATES   ›'))c.panel=10;if(button(1,1,2,['TOP ROPE','CLUB','YARD','ARCHIVE'][c.venue]))c.venue=(c.venue+1)%4;/*spin(1,'SITE',['TOP ROPE','CLUB','YARD','ARCHIVE'],'venue');*/if(button(2,0,2,c.more?'‹ RINGSIDE':'STAGE   ›',true))c.more=!c.more;for(let i=0;i<4;i++){let j=i+(c.more?5:1);spin(i+3,['','MAT','ROPE','PAD','APRON','RAIL','FLOOR','STAGE','TRON'][j],tones,k+j,c.sets)}if(button(2,1,2,c.sets[k+9]?'EMPTY':'CROWD'))c.sets[k+9]=1-c.sets[k+9]}
 if(p===3){spin(7,'CROWD',['ORIGINAL','MEDIUM','LOUD','QUIET'],'bed');spin(1,'MUSIC',['HOUSE','DRUMS','METAL',...songs.map(a=>a[0])],'theme');spin(2,'LIGHT',lights,'intro');spin(3,'WALK',['STRUT','STALK','PROWL'],'walkIn');spin(4,'ENTRY',['STEP','ROLL','DUCK'],'entryIn');spin(5,'POSE',['FLEX','POINT','CALL OUT'],'poseIn');if(button(6,0,1,'RUN ENTRANCE',true)){c.panel=0;c.parade=6}}
 if(p===4){spin(1,'CPU',['NORMAL','EASY','HARD','LEGEND'],'level');spin(2,'HITS',['100%','75%','125%','150%'],'damage');spin(3,'STRIDE',['100%','85%','115%'],'pace');if(button(4,0,1,'MATCH TYPE   /   RULES')){c.panel=0;c.options=true}}
 if(p===9){for(let i=0;i<4;i++)if(button(i+1,0,1,['TOP ROPE','UNDERGROUND','SCRAPYARD','ARCHIVE'][i],i===c.venue)){c.venue=i;c.kit=[0,0,0];for(let j=0;j<10;j++)c.sets[i*10+j]=0;c.panel=3}}
 if(!p&&button(7,1,2,'MOTION LAB'))c.panel=11
 if(p===10){if(button(7,0,1,c.capture?'MOCAP ON':'MOCAP OFF'))c.capture=!c.capture;spin(1,'STATE',['IDLE','WALK','RUN','APRON','CRAWL','RISE','SELL','TAUNT','LIGHT','HEAVY','ENTRY','POSE'],'stateSlot');const i=c.stateSlot,v=c.street[i];button(2,0,1,v?'unknown':'SIM DEFAULT',true);for(let j=0;j<4;j++)if(button(3,j,4,['−10','−1','+1','+10'][j]))c.street[i]=(v+374+[-10,-1,1,10][j])%374;if(button(4,1,2,'MISHIMA DOJO')){c.panel=0;c.dojo100=3}if(button(4,0,2,'RESET STATE'))c.street[i]=0;if(button(5,0,2,'COMBO DESIGN'))c.panel=12;if(button(5,1,2,c.dojoBout?'DOJO MATCH ON':'DOJO MATCH OFF',c.dojoBout)){c.dojoBout=!c.dojoBout;if(c.dojoBout){c.venue=0;c.kit[0]=0}};if(button(6,1,2,c.king100?'KING ON':'KING OFF',c.king100))c.king100=!c.king100;if(button(6,0,2,'ENTRANCE'))c.panel=4}
 if(p===11){for(let j=0;j<4;j++)spin(1+j,'HIT '+(j+1),['STICK','UP','DOWN','LEFT','RIGHT'],j,c.comboDir);if(button(5,0,1,'MOVESET   /   SLOTS')){c.jumpTo=2;c.panel=0}}
 if(p===4&&button(6,1,2,'MATCH BANKS',true))c.panel=31
 if(p===30){spin(1,'CPU',['HOUSE',...pack.cpu.map(r=>r.name)],'logic119');spin(2,'MIX',['HOUSE','Wrestling Empire','Toribash'],'sound119');spin(3,'DISPLAY',[...props,...displays],'props119');spin(4,'SHOW',pack.shows,'show119');if(button(5,0,1,'Wrestling Empire / '+pack.we.name,c.series119===1)){c.series119=c.series119?0:1;c.series36=!!c.series119;if(c.series119){c.sound119=1;c.props119=9;c.isle=false;c.climb122=false;c.raid36=false;c.format35=0;c.panel=0}}
 if(button(6,0,1,'GOD WITHIN / ISLAND',true)){c.panel=33}
 if(button(7,1,2,'BOOKING  ›'))c.panel=32;if(button(7,0,2,'BOOK SHOW',true)){c.series119=2;c.series36=false;c.panel=0}}
 if(p===32){const i=c.tower122,r=towers[i],v=c.wins122[i];spin(1,'TOWER',towers.map(t=>t.name),'tower122');button(2,0,1,r.order+'   /   '+v+' OF '+r.nodes);button(3,0,1,(v>=r.nodes?badge+'    ':'')+c.xp120+' XP / MOM '+c.mom120+' / COST '+c.life120);spin(4,'CPU',levels,'level122');if(button(5,0,1,v>=r.nodes?'REPLAY TOWER':'FIGHT   /   '+(v+1),true)){if(v>=r.nodes)c.wins122[i]=0;c.climb122=c.isle=true;c.raid36=c.series36=false;c.series119=c.format35=c.panel=0}
 if(button(6,0,2,'STORY')){c.climb122=c.series36=false;c.series119=0;c.panel=15}if(button(6,1,2,'EXIT ISLAND')){c.climb122=c.isle=false;c.panel=31}button(7,0,1,'Wrestling Empire   /   '+c.seriesWins122+' SERIES WON')}
 if(p===31){const plans=[0,30,14,13,15,32];spin(1,'RULE',plans.map(i=>pack.modes[i]),'plan120');if(button(2,0,1,'APPLY RULE',true)){c.config=120+[0,2,4,5,6,1][c.plan120];c.series119=0;c.series36=false;c.climb122=c.isle=false;c.vote++}
 spin(3,'SOUND',sounds.map(x=>x[0]),'cue120');if(button(4,0,2,'−10'))c.cue120=(c.cue120+sounds.length-10)%sounds.length;if(button(4,1,2,'+10'))c.cue120=(c.cue120+10)%sounds.length
 spin(5,'PLAY ON',['BELL','WIN','ENTRANCE','FINISHER'],'trigger120');if(button(6,0,2,'LISTEN',true))cue120(c.cue120);if(button(6,1,2,'‹ BANKS'))c.panel=31
 if(button(7,0,1,'4   /   '+lifts[c.lift123][0],true))c.lift123=(c.lift123+1)%lifts.length}
 if(p===4&&button(6,0,2,'TOUCH'))c.panel=14
 if(p===4&&button(7,0,1,'RINGSIDE   /   PRE-BELL'))c.panel=17
 if(p===16){spin(1,'OPEN',['NORMAL','HOT START','EXHAUSTED'],'bell34');spin(2,'STASH',['HOUSE','TACKS','CART','TITLE','TUBES','TABLE STACK','FIRE TABLE','PYRAMID','SCAFFOLD'],'kit34');if(button(3,0,1,'CREATE RING   /   SIDES'))c.panel=18;if(button(4,0,1,'CPU SEQUENCE'))c.panel=19;spin(5,'FINISH',['STANDARD','I QUIT','INFERNO','DUMPSTER'],'format35');if(button(6,0,2,'PLAY',true))c.panel=0;if(button(6,1,2,'2K26 PROPS'))c.panel=30}
 if(p===13){spin(1,'TOUCH',['HOLD RUN','HOLD EVADE / BLOCK','GRAB → ZONE / WHIP','MOD + FINISH / SIGNATURE','MOD + EVADE / PAYBACK','MOD + TAUNT / STRIP PAD','MOD + ZONE / APRON','MOD + STRIKE / SPRING'],0,help)}
 if(p===12&&button(4,0,1,'PRACTICE ESCAPES',true)){test=0;msg='';c.panel=16}
 if(p===15){let u=time.now%1;button(1,0,1,'KICK OUT    /    LAST THIRD');button(2,0,1,'─'.repeat(Math.floor(u*22))+'◆'+'─'.repeat(22-Math.floor(u*22)),u>.65);if(button(3,0,1,'EVADE',true))msg=u>.65?'ESCAPED':'EARLY';test=Math.max(0,test-.002);if(button(4,0,1,'MASH   /   '+Math.round(test*100)+'%')){test+=.142;if(test>=1){test=0;msg='SUBMISSION BROKEN'}}button(5,0,1,msg);if(button(6,0,1,'‹ BACK'))c.panel=13}
 if(p===4&&button(5,0,1,'PIN + SUBMISSION'))c.panel=13
 if(p===12){if(button(1,0,1,c.helper?'TIMING BAR ON':'TIMING BAR OFF',true))c.helper=!c.helper;button(2,0,1,'PIN   /   EVADE IN GOLD');button(3,0,1,'SUBMISSION   /   TAP TO EMPTY');if(button(5,0,1,'‹ RULES'))c.panel=5}
 if(p===17){for(let i=0;i<4;i++){let key=['north','south','west','east'][i];if(button(i+1,0,2,key.toUpperCase()+'   /   '+['STANDARD','OPEN','TUBES','BROKEN','BARBED','FLAME','BLAST'][b[key]])){c.config=i+2;c.vote++}if(button(i+1,1,2,['ARENA','RUBY','ICE','GOLD','ONYX'][c.palette35[i]],true))c.palette35[i]=(c.palette35[i]+1)%5}spin(5,'PRESET',['CUSTOM','FURNACE','GAUNTLET','NO WALLS'],'preset35');if(button(6,0,1,'APPLY PRESET',true)&&c.preset35){c.config=11;c.vote++}if(button(7,0,1,'RINGSIDE'))c.panel=17}
 if(p===16&&button(7,0,1,'SPECIALS   /   RING + SERIES'))c.panel=20
 if(p===19&&button(5,0,1,'WORKSHOP  /  HIGH SPOTS',true))c.panel=21
 if(p===28){const a=rows58[c.path58-1],kg=a?.[3].reduce((t,m)=>t+m,0)||0
 button(1,0,1,a?a[0]:'—');button(2,0,1,a?a[2].split('/').pop():'—');button(3,0,1,a?(a[3].length?kg.toFixed(2)+' kg':'unknown')+' / '+a[3].length:'—')
 for(let j=0;j<4;j++)if(button(4,j,4,['−10','‹','›','+10'][j]))c.path58=(c.path58+152+[-10,-1,1,10][j])%152
 if(button(5,0,1,'RESET'))c.path58=0
 spin(6,'BASE',['NONE','CHAIR','LADDER','TABLE'],'base37');if(button(7,0,1,'PROP STUDIO',true))c.panel=24}
 if(p===20){spin(1,'BASE',['NONE','CHAIR','LADDER','TABLE'],'base37');spin(2,'FINISH',['HOUSE','GOLD','CRIMSON','ICE'],'custom37');spin(3,'HEIGHT',['NORMAL','20 FT','BALCONY'],'high37');spin(4,'FLIGHT',cards,'card41');if(button(5,0,1,'SHOT CALLER   ›',true))c.panel=22;if(button(6,0,1,'PLAY'))c.panel=0}
 if(p===20&&button(7,0,1,'CARRIES  /  DOORS'))c.panel=23
 if(p===22&&button(7,0,1,'PROP STUDIO'))c.panel=24
 if(p===23){spin(7,'TRAP',c.hex36?['NONE','E','SE','SW','W','NW','NE']:['NONE','NW','NE','SW','SE'],'trap39');spin(1,'PROFILE',['STOCK','BROAD','NARROW'],0,c.tune38);spin(2,'SCALE',['100%','80%','120%'],1,c.tune38);if(button(3,0,2,'WEIGHT '+['NORMAL','FEATHER','HEAVY'][c.tune38[2]]))c.tune38[2]=(c.tune38[2]+1)%3;if(button(3,1,2,'HKT '+(c.path58||'—'),true))c.panel=29;spin(4,'DAMAGE',['NORMAL','HALF','DOUBLE'],3,c.tune38);spin(5,'SOUND',['HOUSE','THUD','CRASH'],4,c.tune38);if(button(6,0,1,'WORKSHOP',true))c.panel=21}
 if(p===22){spin(1,'LIFT',['AUTO','POWERBOMB','FIREMAN'],'carry38');spin(2,'BREAK',['NONE','PANE','TABLE'],'land38');if(button(3,0,1,'NORTH DOOR  /  '+(c.doors38?'ON':'OFF'),true))c.doors38=!c.doors38;if(button(6,0,1,'PLAY',true))c.panel=0}
 if(p===21){for(let i=0;i<3;i++)spin(i+1,'0'+(i+1),['OFF','DIVE','CLIMB','TABLE BREAK'],i,c.calls37);spin(4,'TAPE',['NONE','HIGH FLYER','BREAK POINT','THE ASCENT'],'tape37');button(5,0,1,['SELECT A TAPE','LAND A DIVE','BREAK A TABLE','REACH A PERCH'][c.tape37]+(c.trophies37&(1<<c.tape37)?'   ✓':''));if(button(6,0,1,'PLAY',true))c.panel=0}
 if(p===19){for(let i=0;i<3;i++){const k=['hex36','series36','raid36'][i];if(button(i+1,0,1,['SIX SIDES','THREE STAGES','RUN-IN'][i]+'     /     '+(c[k]?'ON':'OFF'),c[k]))c[k]=!c[k]}if(button(6,0,1,'PLAY',true))c.panel=0}
 if(p===18){for(let i=0;i<3;i++)spin(i+1,'STEP 0'+(i+1),['AUTO','LIGHT','HEAVY','GRAB','STRIKE +','TAUNT'],i,c.cpu35);if(button(5,0,1,'RINGSIDE'))c.panel=17}
 if(p===6)season(c,b,button)
 if(p===7){spin(1,'BOWL',['HOUSE','HALL','STADIUM','FLOOR 62'],0,c.kit);spin(2,'RING',['HOUSE','CLOTH','LED'],1,c.kit);spin(3,'RAIL',['HOUSE','PADDED'],2,c.kit);spin(4,'FILE',['01','02','03','04','05','06'],'site');let x=c.site*14;if(button(5,0,2,'SAVE',true)){c.sites[x]=c.venue+1;for(let i=0;i<13;i++)c.sites[x+i+1]=i<10?c.sets[k+i]:c.kit[i-10]}if(button(5,1,2,c.sites[x]?'LOAD':'EMPTY')&&c.sites[x])restore(c,x);if(button(6,0,2,'ORIGINAL')){for(let i=0;i<10;i++)c.sets[k+i]=0;c.kit=[0,0,0]}if(button(6,1,2,'‹ COLORS'))c.panel=3}
 if(p===8){for(let i=0;i<3;i++){let a=[['BLACK','RED','IVORY','VIOLET'],['GOLD','SILVER','COPPER'],['CLASSIC','ROUND','HEX']][i],m=[1,4,12][i],v=Math.floor(c.plate/m)%a.length;if(button(i+1,0,1,['STRAP','METAL','SHAPE'][i]+'     /     '+a[v]))c.plate+=m*(v===a.length-1?-v:1)}if(button(4,0,1,'ORIGINAL'))c.plate=0;if(button(5,0,1,"SAVE TO SHOW",true)){for(const t of having("promotion"))if(t.player===me){const a=t.promotion.league;if(a[192])a[a[192]+4]=c.plate}c.panel=7};if(button(6,0,1,'HIDE MENU   /   TAP TO RETURN'))c.gallery=true}
 if(p===25||p===26||p===27)draw39(c,button,spin)
 if(p===21&&button(7,0,1,'CUP  /  TAPES'))c.panel=26
 if(p===29){for(const [i,key,set] of [[1,'rack108',rack],[3,'team108',crew],[5,'desk108',deskSet]]){const id=set[c[key]];if(button(i,0,1,id<0?'WEAPON / HOUSE':catalog[id][0],true))c[key]=(c[key]+1)%set.length;for(let j=0;j<2;j++)if(button(i+1,j,2,j?'NEXT ›':'‹ PREV'))c[key]=(c[key]+set.length+(j?1:-1))%set.length}if(button(7,0,2,c.title108?'TITLE ON':'TITLE OFF'))c.title108=!c.title108;if(button(7,1,2,'PLAY',true))c.panel=0}
 if(p===24)fitting(c,button)
 if(p===5){if(button(7,0,1,"RIG ROOM  /  IMPORT",true))c.panel=25;if(button(1,0,1,'SIM   /   SHAPE')){c.jumpTo=9;c.panel=0}for(let i=0;i<5;i++)if(button(i+2,0,1,['ATTIRE','MOVESET','BODY','FACE + GEAR','LOGO LAYERS'][i])){c.jumpTo=[1,2,3,4,7][i];c.panel=0}if(button(0,0,2,'ENTRANCE'))c.panel=4}
 }
 if(c.panel===9){if(!stand)stand=spawn({exhibit:true,champ:true,plate:c.plate,at:[1,0,4.2,0],size:[.16,.16,.16],passable:true});stand.plate=c.plate;if(c.gallery)n=0}else{c.gallery=false;if(stand){destroy(stand);stand=null}}
 for(;n<tiles.length;n++)tiles[n].style='display:none'
}

let stand
export function restore(c,x){c.venue=c.sites[x]-1;for(let i=0;i<10;i++)c.sets[c.venue*10+i]=c.sites[x+1+i];for(let i=0;i<3;i++)c.kit[i]=c.sites[x+11+i]}

const help=[0]
let test=0,msg=""

const stories=[["Marquis", ["Reach the arena", "Talk to three people in the world", "Win your first match", "Choose what Marquis becomes", "Follow Onyx down \u2014 survive the drop to the ring", "Break the board \u2014 defeat Onyx, the Denial Grappler"]], ["Perk Spangled", ["Train technique until it is undeniable", "Defend the gate \u2014 win three trial bouts", "Choose the trial's path", "Pass the final trial \u2014 defeat the challenger", "The Olympian's trial is complete"]], ["Stone Core", ["Win the match you were scripted to lose", "Survive the office's pushback \u2014 win two stacked bouts", "Earn the one who walks beside you \u2014 defeat your rival, then stand with them", "Break the system"]], ["O. Godd Damme", ["Show up in three places you were never booked", "Win the catch-him bout \u2014 pin the man who never stays still", "Fight three unscheduled side bouts", "Be the Whole Show"]], ["Wildebeest", ["Charge through three opponents", "Hold the wall \u2014 win two bouts as the wall", "Last the full survival bout \u2014 do not fall", "Face the mirror \u2014 Marquis, Life Path 3", "Unleash Beast Mode and end it"]]]
