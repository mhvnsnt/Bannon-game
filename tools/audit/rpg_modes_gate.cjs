const m=require('../../src/modules/BANNON_RPG_MODES.js');let n=0,p=0;const t=(c)=>{n++;if(c)p++;};
let c=m.newCareer('T');t(c.level===1&&c.attrs.upper===10);c.money=1000;t(m.train(c,'upper',100).value===11);
t(m.train(c,'nope',1).ok===false);let r=m.matchReward(c,{win:true,rating0to5:5,ppv:true});t(r.xp===140&&c.level===2);
t(m.relationship(c,'R',-40).state==='enemy');t(m.relationship(c,'A',40).state==='ally');
let pr=m.newPromotion();t(m.sign(pr,'S',5000).ok);let b=m.bookShow(pr,[{title:true},{}]);t(b.attendance===4000&&pr.week===2);
t(m.nextWeek({week:52,year:1}).year===2);t(m.SYSTEMS.length===8);t(m.ATTRS.length===8);
console.log(`gate ${p}/${n}`);if(p!==n)process.exit(1);
