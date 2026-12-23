// Lane BI gate — modes enforcement + AI + playable loops. — Muse Cape
const L=require('../../src/modules/BANNON_LOOPS.js');
let pass=0,fail=0;function t(n,c){if(c){pass++;}else{fail++;console.log('FAIL',n);}}
// enforcement
let m=L.newMatch('normal',['A','B']);
t('weapon dq finish',L.enforce(m,{type:'weapon_use',actor:'A',target:'B'}).state.finished&&m.winner==='B');
m=L.newMatch('hardcore',['A','B']);t('hardcore weapon legal',L.enforce(m,{type:'weapon_use',actor:'A',target:'B'}).allowed&&!m.finished);
t('hardcore pin outside ok',L.enforce(m,{type:'pin_attempt',actor:'A',target:'B',count:3,outsideRing:true}).state.finished);
m=L.newMatch('normal',['A','B']);t('pin outside denied',!L.enforce(m,{type:'pin_attempt',actor:'A',target:'B',count:3,outsideRing:true}).allowed);
m=L.newMatch('ladder',['A','B']);t('ladder pin denied',!L.enforce(m,{type:'pin_attempt',actor:'A',target:'B',count:3}).allowed);
t('ladder retrieve',L.enforce(m,{type:'retrieve',actor:'A',target:'B'}).state.finish==='retrieve');
m=L.newMatch('royal_rumble',['A','B','C']);
t('rumble elim needs both feet',!L.enforce(m,{type:'elimination',actor:'A',target:'B',overTopRope:true,bothFeet:false}).allowed);
L.enforce(m,{type:'elimination',actor:'A',target:'B',overTopRope:true,bothFeet:true});
t('rumble last wins',L.enforce(m,{type:'elimination',actor:'A',target:'C',overTopRope:true,bothFeet:true}).state.winner==='A');
m=L.newMatch('submission',['A','B']);t('rope break saves',L.enforce(m,{type:'submission',actor:'A',target:'B',tap:true,ropeBreak:true}).allowed&&!m.finished);
t('tap finishes',L.enforce(m,{type:'submission',actor:'A',target:'B',tap:true}).state.finished);
m=L.newMatch('first_blood',['A','B']);t('first blood',L.enforce(m,{type:'bleed',actor:'A',target:'B'}).state.finish==='first_blood');
m=L.newMatch('iron_man',['A','B'],{timeLimit:60});L.enforce(m,{type:'pin_attempt',actor:'A',target:'B',count:3});
t('iron man fall not finish',!m.finished);t('iron man time',L.enforce(m,{type:'clock',seconds:60}).state.winner==='A');
t('builtin rules >=30',Object.keys(L.RULES).length>=30);
// AI
const archs=Object.keys(L.ARCHETYPES);t('archetypes >=10',archs.length>=10);
let seed=7;const rand=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
let acts={};for(let i=0;i<500;i++){const d=L.aiDecide(L.profileFor('X','high_flyer'),{myHealth:80,oppHealth:80,oppDown:true,weaponAvailable:false},rand);acts[d.action]=(acts[d.action]||0)+1;}
t('ai decides varied',Object.keys(acts).length>=4);t('ai no weapon when unavailable',!acts.weapon);
t('ai pin bias opp down',(acts.pin||0)>40);
t('reversal chance bounded',L.aiReversal(L.profileFor('X','technician'),{},rand).chance<=0.92);
// loops
const demo=L.fullLoopDemo(42);
t('demo steps ok',demo.steps.every(s=>s.ok!==false));
t('demo match finished',demo.match.finished&&demo.match.finish==='retrieve');
t('demo record',demo.save.record.w+demo.save.record.l===1);
t('demo gm rating',demo.save.gm.ratings.length===1);
t('demo entrance cues',demo.save.creation.entrance.steps.length===6);
t('demo backstage zone',demo.save.backstage.zone==='promo_area');
t('demo story flag',demo.save.storyFlags.debut==='promo');
const s=L.newSave('T');t('backstage blocked move',!L.BACKSTAGE.move(s,'parking').ok);
t('creation moveset',L.CREATION.moveset(s,{grapple_front:'X'}).ok);
console.log(`loops gate ${pass}/${pass+fail} PASS acts=${JSON.stringify(acts)}`);
process.exit(fail?1:0);
