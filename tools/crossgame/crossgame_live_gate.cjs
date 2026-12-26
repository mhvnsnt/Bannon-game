// Gate: cross-game LIVE integration coverage. Sign: Muse Fringe.
const fs=require('fs');
const reg=JSON.parse(fs.readFileSync(__dirname+'/../../assets/data/crossgame-all-registry.json','utf8'));
globalThis.BANNON_CROSSGAME_ALL={entries:reg.entries.map(e=>[e.source,e.category,e.path])};
const LIVE=require(__dirname+'/../../src/modules/BANNON_CROSSGAME_LIVE.js');
const c=LIVE.counts(); console.log(JSON.stringify(c,null,1));
let fail=0; const ok=(n,v)=>{console.log((v?'PASS':'FAIL')+' '+n); if(!v)fail++;};
ok('total 1188',c.total===1188);
ok('every slot has action',LIVE.slots.every(s=>s.action&&s.tier));
const sounds=LIVE.slots.filter(s=>s.action==='cue');
ok('all 342 audio in cue pools',sounds.length===342 && Object.values(LIVE.pools).flat().length===342);
ok('every cue pool non-empty',Object.values(LIVE.pools).every(p=>p.length>0));
// rotation reaches every sound in each pool
globalThis.Audio=class{play(){return Promise.resolve()}};
for(const [name,pool] of Object.entries(LIVE.pools)){const seen=new Set();for(let i=0;i<pool.length;i++){LIVE.cue(name);}ok('cue rotation covers '+name+' '+pool.length,pool.every(s=>s.used>0));}
const live=c.byTier.play+c.byTier.data;
console.log('live play+data',live,'/',c.total,'codex',c.byTier.codex,'companion',c.byTier.companion,'raw',c.byTier.raw,'tool',c.byTier.tool);
for(const s of LIVE.slots.filter(s=>s.tier==='raw'||s.tier==='tool'))console.log('REMAINDER',s.tier,s.path);
process.exit(fail?1:0);
