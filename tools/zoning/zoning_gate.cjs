// Zoning gate — node tools/zoning/zoning_gate.cjs (from repo root)
// — Muse Cape (lane D zoning)
const Z = require('../../src/modules/BANNON_ZONING.js');
const refs = require('../../assets/data/zoning_anim_refs.json');
let fails = [], checks = 0;
const chk = (n, c) => { checks++; if (!c) fails.push(n); };
// zoneAt probes
chk('ring', Z.zoneAt({x:0,y:1.0,z:0}) === 'ring');
chk('apron', Z.zoneAt({x:3.3,y:1.0,z:0}) === 'apron');
chk('floor', Z.zoneAt({x:5,y:0,z:0}) === 'floor');
chk('corner', Z.zoneAt({x:2.8,y:1.0,z:2.8}) === 'corner');
chk('turnbuckle', Z.zoneAt({x:2.9,y:1.6,z:2.9}) === 'turnbuckle');
chk('middle_rope', Z.zoneAt({x:2.9,y:1.9,z:2.9}) === 'middle_rope');
chk('top_rope', Z.zoneAt({x:2.9,y:2.3,z:2.9}) === 'top_rope');
// required paths (owner list)
for (const [a,b] of [['ring','apron'],['apron','floor'],['ring','top_rope'],['floor','ring'],['floor','top_rope'],['top_rope','floor'],['ring','floor']]) {
  const p = Z.path(a,b); chk(`path ${a}->${b}`, !!p);
  if (p) for (let i=0;i<p.length-1;i++) chk(`edge ${p[i]}->${p[i+1]}`, Z.canTransition(p[i],p[i+1]));
}
chk('no teleport floor->top_rope direct', !Z.canTransition('floor','top_rope'));
// every anim-ref edge has >=1 file-known/verified clip ref
let refEdges = 0;
for (const e of Z.EDGES) if (e[3]) { refEdges++; chk(`animref ${e[3]}`, (refs.edges[e[3]]||[]).length > 0); }
// rope spring: impulse bows then settles <0.02m in 2s, ends pinned
const rope = new Z.Rope('north'); rope.impulse(0.5, 2.0);
let peak = 0; for (let i=0;i<240;i++){ rope.step(1/120); peak = Math.max(peak, rope.maxDeflection()); }
chk('rope bows 0.05..0.6m', peak > 0.05 && peak < 0.6);
chk('rope settles', rope.maxDeflection() < 0.02);
chk('rope ends pinned', rope.nodes[0].d === 0 && rope.nodes[16].d === 0);
// springboard ballistic: apron->ring landing, running inside stays ring/airborne
for (const [kind,from] of [['apron',{x:3.3,y:1.0,z:0}],['running',{x:2.0,y:1.0,z:0}],['corner',{x:2.8,y:1.4,z:2.8}]]) {
  const v = Z.springboardVelocity(kind, {x:-1,z:0});
  const s = {x:from.x,y:from.y,z:from.z,vx:v.vx,vy:v.vy,vz:v.vz};
  let apex = s.y; for (let i=0;i<600 && !s.landed;i++){ Z.ballisticStep(s,1/120); apex=Math.max(apex,s.y); }
  chk(`springboard ${kind} apex`, apex > from.y + 0.4);
  chk(`springboard ${kind} lands`, !!s.landed);
  console.log(kind, 'apex', apex.toFixed(2), 'landed', s.landed, 'x', s.x.toFixed(2));
}
// weapon ballistic: chair thrown from ring lands floor, bounces once max restitution
const w = {x:0,y:2.0,z:0,vx:6,vy:3,vz:0,restitution:0.25};
for (let i=0;i<1200 && !w.landed;i++) Z.ballisticStep(w,1/120);
chk('weapon lands floor', w.landed === 'floor');
console.log(JSON.stringify({checks, refEdges, peakRope: +peak.toFixed(3), fails, pass: !fails.length}));
process.exit(fails.length ? 1 : 0);
