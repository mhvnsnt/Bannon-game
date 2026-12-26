// Gate tests. Signed: Muse Fringe. Run: node --test test/
import test from "node:test";
import assert from "node:assert/strict";
import { WrestlingSystem, createFighter, PROTECTED_SEGMENTS, CARRY_POSITIONS } from "../src/wrestling-systems.mjs";

const mk = (ax=0,bx=0.9) => new WrestlingSystem(
  createFighter({id:"bannon",x:ax,z:0,facing:{x:1,z:0}}),
  createFighter({id:"opponent",x:bx,z:0,facing:{x:-1,z:0}}));
const run=(s,sec,inputs={})=>{for(let t=0;t<sec;t+=1/60)s.tick(1/60,inputs);};

test("protected good segments are frozen and never mutated",()=>{
  assert.ok(Object.isFrozen(PROTECTED_SEGMENTS));
  assert.deepEqual([...PROTECTED_SEGMENTS],["iron-knuckle-punch","chokeslam","collar-and-elbow-good-segment"]);
});
test("clinch requires range+facing, clinch strike hits harder, break works",()=>{
  const far=mk(0,5); assert.equal(far.enterClinch("bannon").ok,false);
  const s=mk(); assert.equal(s.enterClinch("bannon").ok,true);
  assert.equal(s.get("opponent").state,"clinch");
  assert.equal(s.attemptStrike("bannon","jab").kind,"clinch-jab");
  run(s,1); assert.ok(s.get("opponent").health<100); assert.equal(s.get("bannon").state,"idle");
  const s2=mk(); s2.enterClinch("bannon"); assert.equal(s2.breakClinch("bannon").ok,true);
  assert.equal(s2.get("opponent").state,"idle");
});
test("strike whiff/block/heavy knockdown",()=>{
  const s=mk(0,5); s.attemptStrike("bannon"); run(s,1);
  assert.equal(s.get("opponent").health,100);
  assert.ok(s.drainEvents().some(e=>e.type==="strike:whiff"));
  const b=mk(); b.setBlocking("opponent",true); b.attemptStrike("bannon"); run(b,1);
  assert.equal(b.get("opponent").health,100);
  const h=mk(); h.attemptStrike("bannon","heavy"); run(h,1.2);
  assert.ok(["knockdown","getup","idle"].includes(h.get("opponent").state));
  assert.ok(h.drainEvents().some(e=>e.type==="knockdown"));
});
test("collar-and-elbow grapple: struggle advantage gates carry transition",()=>{
  const s=mk(); assert.equal(s.attemptGrapple("bannon").phase,"collar-elbow");
  assert.equal(s.grappleTransition("bannon","carry").ok,false); // not won yet
  run(s,1.6,{bannon:{effort:1},opponent:{effort:0}});
  assert.ok(s.grapple.advantage>=0.85, `advantage ${s.grapple?.advantage}`);
  assert.equal(s.grappleTransition("bannon","carry","shoulder").ok,true);
  assert.equal(s.get("bannon").state,"carry"); assert.equal(s.get("opponent").state,"carried");
});
test("grapple timeout breaks to idle",()=>{
  const s=mk(); s.attemptGrapple("bannon"); run(s,6.2,{bannon:{effort:.5},opponent:{effort:.5}});
  assert.equal(s.grapple,null); assert.equal(s.get("bannon").state,"idle");
});
test("carry walk-holding: facing==velocity, carried follows, stamina drains",()=>{
  const s=mk(); s.enterClinch("bannon"); s.startCarry("bannon","front");
  const st0=s.get("bannon").stamina;
  run(s,1,{bannon:{move:{x:0,z:1}}});
  const f=s.get("bannon"),o=s.get("opponent");
  assert.ok(f.position.z>0.3); assert.deepEqual(o.position,f.position);
  assert.ok(Math.abs(f.facing.z-1)<1e-9 && f.velocity.z>0); // facing == velocity dir
  assert.ok(f.stamina<st0);
});
test("carry interrupt: drop and shove; invalid branch rejected per position",()=>{
  const s=mk(); s.enterClinch("bannon"); s.startCarry("bannon","back");
  assert.equal(s.interruptCarry("bannon","shove").ok,false); // back has no shove branch
  assert.equal(s.interruptCarry("bannon","drop").ok,true);
  assert.equal(s.get("opponent").state,"idle");
  const s2=mk(); s2.enterClinch("bannon"); s2.startCarry("bannon","shoulder");
  assert.equal(s2.interruptCarry("bannon","shove").ok,true);
  assert.equal(s2.get("opponent").state,"knockdown");
});
test("carried struggle builds escape; escape staggers carrier",()=>{
  const s=mk(); s.enterClinch("bannon"); s.startCarry("bannon","back");
  assert.equal(s.interruptCarry("opponent","escape").ok,false);
  run(s,2.6,{opponent:{struggle:true}});
  assert.equal(s.get("opponent").escapeMeter,1);
  assert.equal(s.interruptCarry("opponent","escape").ok,true);
  assert.equal(s.get("bannon").state,"stunned"); assert.equal(s.get("opponent").state,"idle");
});
test("signature/finisher branches gated by momentum+position, consume meter, knock down",()=>{
  const s=mk(); s.enterClinch("bannon"); s.startCarry("bannon","front");
  assert.equal(s.carryBranch("bannon","finisher").ok,false); // front: no finisher branch
  assert.equal(s.carryBranch("bannon","signature").ok,false); // momentum short
  s.get("bannon").momentum=60;
  assert.equal(s.carryBranch("bannon","signature").ok,true);
  assert.equal(s.get("bannon").momentum,10);
  assert.equal(s.get("opponent").state,"knockdown");
  const s2=mk(); s2.enterClinch("bannon"); s2.startCarry("bannon","shoulder");
  s2.get("bannon").momentum=100;
  assert.equal(s2.carryBranch("bannon","finisher").ok,true);
  assert.ok(s2.get("opponent").health<=72);
});
test("knockdown->kneeling->getup->idle; quick getup costs stamina, denied exhausted",()=>{
  const s=mk(); s.knockdown("opponent","test");
  run(s,1.6); assert.equal(s.get("opponent").phase,"kneeling");
  run(s,1.2); assert.equal(s.get("opponent").state,"idle");
  const q=mk(); q.knockdown("opponent"); const st=q.get("opponent").stamina;
  assert.equal(q.quickGetup("opponent").ok,true); assert.ok(q.get("opponent").stamina<st);
  run(q,1.2); assert.equal(q.get("opponent").state,"idle");
  const e=mk(); e.get("opponent").stamina=5; e.knockdown("opponent");
  assert.equal(e.quickGetup("opponent").ok,false);
});
test("stun threshold, stamina regen idle, exhausted lift denied",()=>{
  const s=mk(); s.get("opponent").stunMeter=55;
  s.attemptStrike("bannon","heavy"); run(s,0.6);
  assert.ok(s.drainEvents().some(e=>e.type==="stun"||e.type==="knockdown"));
  const r=mk(); r.get("bannon").stamina=50; run(r,2); assert.ok(r.get("bannon").stamina>55);
  const x=mk(); x.enterClinch("bannon"); x.get("bannon").stamina=5;
  assert.equal(x.startCarry("bannon").ok,false);
});
test("all carry positions defined with branches; invalid dt rejected",()=>{
  assert.deepEqual(Object.keys(CARRY_POSITIONS).sort(),["back","cradle","front","shoulder"]);
  assert.throws(()=>mk().tick(0),RangeError); assert.throws(()=>mk().tick(1),RangeError);
});
