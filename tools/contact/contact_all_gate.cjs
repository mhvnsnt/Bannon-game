const C=require('../../src/modules/BANNON_CONTACT.js');let pass=0,fail=[];
const t=(n,c)=>c?pass++:fail.push(n);
const fams=Object.keys(C.families);t('families>=69',fams.length>=69);
for(const f of fams){const F=C.families[f];
 t(f+' points',F.points.length>=2&&F.named>0);
 t(f+' thresh',F.full>F.partial&&F.partial>F.glancing&&F.glancing>0);
 t(f+' full',C.evaluate({family:f,overlap:1,alignment:1,speed:1,point:F.points[0],log:false}).tier==='full');
 t(f+' whiff',C.evaluate({family:f,overlap:0,log:false}).tier==='whiff');
 t(f+' partial/glancing',[0.9,0.6,0.45,0.3,0.2].some(o=>['partial','glancing'].includes(C.evaluate({family:f,overlap:o,alignment:1,speed:1,point:F.points[0],log:false}).tier)));
 t(f+' faceDown differs',C.evaluate({family:f,overlap:1,opponentFace:'down',log:false}).receiverReaction!==C.evaluate({family:f,overlap:1,opponentFace:'up',log:false}).receiverReaction);
}
const R=[[{input:'grab'},'grapple_front'],[{input:'grab',position:'corner'},'grapple_corner'],
[{input:'grab',position:'apron'},'grapple_apron'],[{input:'grab',position:'floor'},'grapple_floor'],
[{name:'Sharpshooter'},'submission_standing'],[{name:'Armbar',position:'downed'},'submission_ground'],
[{position:'carry'},'carry'],[{position:'carry',input:'heavy'},'carry_slam'],[{position:'drag'},'drag'],
[{position:'downed'},'downed_strike'],[{position:'downed',input:'grab'},'downed_grapple'],
[{position:'weapon'},'weapon_strike'],[{name:'Chair',input:'throw'},'weapon_throw'],
[{position:'tag'},'tag'],[{position:'double_team'},'double_team'],[{position:'chain'},'chain_grapple'],
[{position:'chain',input:'reversal'},'chain_reversal'],[{position:'whip'},'whip'],
[{position:'barricade'},'barricade'],[{position:'table'},'announce_table'],[{position:'pin'},'pin'],
[{position:'floor'},'floor_strike'],[{position:'corner'},'strike_corner'],[{input:'light'},'strike_light_front']];
for(const [o,want] of R)t('resolve '+JSON.stringify(o),C.resolve(o)===want);
console.log('contact-all gate',pass+'/'+(pass+fail.length),fail.length?'FAIL '+fail.join(','):'PASS');
process.exit(fail.length?1:0);
