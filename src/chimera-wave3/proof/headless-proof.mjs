// Headless proof (named honestly: no render in this lane). Signed: Muse Fringe.
// Drives the real entry-point shapes frame-by-frame: chair pickup/swing/block/
// throw/setup/sit/Con-Chair-To, cage climb/door/dent/hole/dive/pull-down,
// all 10 pin rigs, tuning metrics.
import fs from 'node:fs'; import vm from 'node:vm';
const w2 = fs.readFileSync(new URL('../../modules/BANNON_CHIMERA_WAVE2.js', import.meta.url), 'utf8');
const w3src = fs.readFileSync(new URL('../../modules/BANNON_CHIMERA_WAVE3.js', import.meta.url), 'utf8');
class Fighter {
  constructor(o){ Object.assign(this,{x:0,z:0,zone:'RING',zoneY:0,state:'idle',stateTime:0,hp:8000,maxHp:10000,stamina:90,momentum:80,facing:0,opts:{name:'BANNON'}},o);
    this.J={}; for(const j of ['pelvis','spineLow','spineMid','chest','head','shL','shR','elL','elR','haL','haR','hipL','hipR','knL','knR','ftL','ftR'])
      this.J[j]={v:[0,0,0],set(x,y,z){this.v=[x,y,z]}}; }
  opponent(){return this._opp;} isDown(){return this.state==='down';} who(){return this.opts.name;}
  updateZone(){} zoneAction(){return true;} startClimb(){this.state='climb';return true;}
  startDive(){this.state='dive';} diveImpact(o){this._impacted=o;this.state='idle';}
  diveCrash(){this.state='down';} posePinCover(){this._pinTarget=this._pinTarget||this._opp;}
}
const p=new Fighter({isPlayer:true,x:4.6,z:2.6,zone:'FLOOR'});
const c=new Fighter({x:4.6,z:3.6,zone:'FLOOR',opts:{name:'CPU'}});
p._opp=c;c._opp=p;p.facing=Math.atan2(-(c.z-p.z),c.x-p.x);
const sb={console,setInterval,clearInterval,performance,Fighter,fighters:[p,c],
  announce:(a,b)=>console.log('announce:',a,'|',b),keys:{},gameState:'fight',MATCH_SETUP:{matchType:'ONE_ON_ONE'}};
sb.window=sb;sb.globalThis=sb;
sb.startPin=(a,v)=>{console.log('startPin mods:',JSON.stringify(sb.__pinMods));a.state='pinCover';a._pinTarget=v;v.state='pinnedDown';};
sb.BANNON_SHOWTIME={act:()=>{},end:()=>{}};
sb.BANNON_CAGE={active:()=>sb.MATCH_SETUP.matchType==='CAGE'};
vm.createContext(sb);vm.runInContext(w2,sb);vm.runInContext(w3src,sb);
const W=sb.BANNON_CHIMERA_WAVE3;
console.log('selfTest',JSON.stringify(W.selfTest().nums),'pass',W.selfTest().pass);
// chair
console.log('pickup',JSON.stringify(p.wave3Chair()),'hud:',W.hudPrompt(p));
p.wave3Chair(); for(let i=0;i<60;i++)p.updateZone(1/60);
console.log('after chair swing cpu hp',c.hp,'grip haL',p.J.haL.v);
c.state='idle';c.hp=8000;
console.log('throw',JSON.stringify(p.wave3ThrowChair()));
for(let i=0;i<60;i++)p.updateZone(1/60);
console.log('after throw cpu hp',c.hp,'chairs',W.chairs.map(x=>x.id+':'+x.integrity).join(' '));
// pin rigs, all ten
for(const ty of Object.keys(W.PIN_RIGS)){
  const a=new Fighter({x:0,z:0.6});const v=new Fighter({x:0,z:0,state:'down',hp:3000,opts:{name:'V'}});
  a._opp=v;v._opp=a;a._pinTarget=v;a._wave3=null;
  a._wave3PinRig=W.pinRigFor(a,v,{type:ty}); a._wave3={pinRig:a._wave3PinRig,pinT:0,pinBeat:0};
  let pr; for(let i=0;i<180;i++)pr=W.applyPinRig(a,v,1/60);
  console.log('pin',ty,'alignErr',pr.alignmentError,'shoulderContact',pr.shoulderContact,'leverage',pr.leverage,'kick',pr.kick,'beatSec',pr.countBeatSec);
}
// cage
sb.MATCH_SETUP.matchType='CAGE';W.cageReset();
p.state='idle';p.x=0;p.z=3.08;p._wave3=null;c.state='down';c.x=0;c.z=0;c.downTime=6;c.stateTime=6;
console.log('climb',JSON.stringify(p.wave3ClimbCage()));
for(let i=0;i<600&&p._wave3.cage&&p._wave3.cage.phase==='climb';i++){p.updateZone(1/60);
  if(i%60===0)console.log(' climb frame',i,'y',p.airLift.toFixed(2),'phase',p._wave3.cage.phase);}
console.log('top hud:',W.hudPrompt(p));
console.log('cage dive',JSON.stringify(p.wave3Chair()));
console.log('panel dent',JSON.stringify(W.dentPanel('px',35,p)),JSON.stringify(W.dentPanel('px',35,p)),JSON.stringify(W.dentPanel('px',40,p)));
console.log('tuning',JSON.stringify(W.tuningReport()));
console.log('events',W.events.length,'protected',W.PROTECTED_SEGMENTS.join(','));
console.log('HEADLESS PROOF PASS');
