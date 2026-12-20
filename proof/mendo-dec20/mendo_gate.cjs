/* M-Endorphin -> Bannon gate (Dec 20 2026). Run: node proof/mendo-dec20/mendo_gate.cjs
 * Reads only data JSON + our modules. Exit 1 on any FAIL. */
'use strict';const fs=require('fs'),path=require('path'),zlib=require('zlib'),crypto=require('crypto');
const root=path.join(__dirname,'..','..');
const M=n=>require(path.join(root,'src/modules/BANNON_MENDO_'+n+'.js'));
let fails=[];const check=(name,ok,detail)=>{console.log((ok?'PASS':'FAIL'),name,detail||'');if(!ok)fails.push(name);};
for(const n of['REGISTRY','VARIANTS','REVERSALS','TIRED','SURFACES']){
 const t=M(n).selfTest();check(n+' selfTest',t.pass,JSON.stringify(t.checks.filter(c=>!c[1])));}
const reg=JSON.parse(fs.readFileSync(path.join(root,'assets/moves/2k26/source-exact-registry.json')));
const man=JSON.parse(fs.readFileSync(path.join(root,'assets/moves/2k26/mendo-pull-manifest.json')));
const rows=M('REGISTRY').applyCorrections(M('REGISTRY').parseRegistry(reg),man);
check('registry 2479',rows.length===2479,rows.length);
check('paired 1450 / singles 1029',rows.filter(r=>r.paired).length===1450);
check('gate pass 2336',rows.filter(r=>r.gate==='pass').length===2336);
check('a/d corrections applied 495',rows.filter(r=>r.ad_corrected).length===495,
 rows.filter(r=>r.ad_corrected).length);
check('guide pack covers 875 missing',Object.keys(man.guide_pack.hash_to_entry).length===875);
let packEntries=0;
for(const p of man.guide_pack.packs){const buf=fs.readFileSync(path.join(root,p.file));
 const sha=crypto.createHash('sha256').update(buf).digest('hex');
 check('pack sha '+path.basename(p.file),sha===p.sha256);
 const data=JSON.parse(zlib.gunzipSync(buf));packEntries+=Object.keys(data.entries).length;}
check('pack entries total',packEntries===man.counts.guide_pack_entries,packEntries);
const present=new Set(man.present_registry_hashes);
const w=M('REGISTRY').wireable(rows,man,present);
console.log('wireable detail',w);
check('wireable after >=2328 minus facing-quarantine gate-pass',
 w.wireable===2328-w.facing_quarantine,JSON.stringify(w));
/* two-delivery variance: same move/state family, fresh vs wrecked */
const V=M('VARIANTS');
const d1=V.select({stamina:.9,damage:.05,v_horiz:.3,v_down:4.2,asym:.15,surface:'mat'},11);
const d2=V.select({stamina:.08,damage:.9,v_horiz:.3,v_down:5,asym:.85,surface:'mat',prior_big_moves:3},11);
console.log('delivery1',d1.branch,d1.label,'get_up',d1.get_up_s,'yaw',d1.yaw_deg_earned,'slide',d1.slide_m);
console.log('delivery2',d2.branch,d2.label,'get_up',d2.get_up_s,'yaw',d2.yaw_deg_earned,'slide',d2.slide_m);
check('two deliveries land different',d1.branch!==d2.branch);
const rev=M('REVERSALS').attempt({phase:.45,draw:.01,defender_stamina:.9,defender_damage:.05});
check('reversal entry swaps roles',rev.success&&rev.roles.deliverer==='defender');
const tired=M('TIRED').select({stamina:.1,damage:.85,prior_big_moves:3},M('TIRED').SOURCE_TIRED[0]);
check('tired without pin',tired.variant==='TIRED'&&!tired.pin_available);
const S=M('SURFACES');
const y1=S.yawFromImpulse([.3,0,0],[0,0,-400],12),y2=S.yawFromImpulse([-.3,0,0],[0,0,-400],12);
check('earned yaw sign from impact geometry',y1.sign===-y2.sign&&y1.sign!==0);
console.log(fails.length?('GATE FAIL: '+fails.join(', ')):'GATE PASS ALL');
process.exit(fails.length?1:0);
