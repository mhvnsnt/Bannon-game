const F=require('../../src/modules/BANNON_FLOW_2K26.js');let n=0,p=0;const t=(c,m)=>{n++;if(c)p++;else console.log('FAIL',m)};
let f=F.create();t(f.select('PLAY')==='matchtype','play');t(f.select('ONE ON ONE')==='rules','type');t(f.state.config.matchType==='ONE ON ONE','cfg');t(f.select('WIN: PIN / SUBMISSION')==='selection','rules');t(f.select('CONFIRM')==='match','sel');t(f.select('FINISH')==='results','match');t(f.select('MAIN MENU')==='main','results');
let u=F.create();t(u.select('UNIVERSE')==='universe','uni');t(u.select('WEEK CARD')==='matchtype','week');t(u.back()==='universe','back');t(F.MODES.length===11,'modes');t(Object.keys(F.SCREENS).length===7,'screens');
console.log(`gate ${p}/${n}`);process.exit(p===n?0:1);
