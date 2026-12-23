// Lane T gate: every position x owner-input reachable, owner set exact,
// denominators present, zoning 15/15 dedicated-held. -- Muse Cape
const fs=require('fs'),path=require('path');
const root=path.join(__dirname,'..','..');
global.window=undefined;
const api=require(path.join(root,'src/modules/BANNON_INPUT_2K26.js'));
const m=JSON.parse(fs.readFileSync(path.join(root,'assets/data/input_2k26_matrix.json'),'utf8'));
let pass=0,fail=[];
const ok=(c,n)=>c?pass++:fail.push(n);
const labels=m.controls.buttons.map(b=>b.symbol+b.label).join(' ');
ok(labels==='◇DODGE/REV □LIGHT ATK ✕HEAVY ATK ★FINISHER △STRIKE+ ○GRAB','owner buttons exact: '+labels);
ok(m.controls.move_stick.label==='MOVE'&&m.controls.apex_lift_stick.label==='APEX LIFT','joysticks');
ok(m.controls.pills.map(p=>p.label).join('/')==='RB/RUN/MOD','pills');
let cells=0;
for(const p of api.positions)for(const i of api.INPUTS){
  const r=api.dispatch(p,i);cells++;
  ok(!!r&&!!r.action&&!!r.category_2k26,`${p}/${i} reachable`);
  const c=m.positions[p][i];
  ok(c&&'held'in c&&'named'in c&&!!c.source,`${p}/${i} denominator`);
}
ok(cells===156,'156 cells got '+cells);
ok(Object.keys(m.zoning_edges).length===15,'zoning 15');
ok(Object.values(m.zoning_edges).every(e=>e.kind==='dedicated-held'),'zoning dedicated-held 15/15');
ok(api.resolve('apron','run').action.includes('springboard'),'apron springboard');
ok(api.resolve('running','zone').action==='springboard_running','running springboard');
ok(api.resolve('ropes_inside','zone').action.includes('rope_grab_springboard'),'rope-grab springboard');
ok(api.resolve('ring_corner','run').action.includes('springboard'),'corner springboard');
ok(api.state.count===156,'dispatch exercised 156');
console.log(JSON.stringify({pass,fail,cells,positions:api.positions.length,inputs:api.INPUTS.length},null,1));
process.exit(fail.length?1:0);
