// Adversarial tests: each detector catches its synthetic defect, clean
// guard stance passes, and the OLD gate PASSes the handcuff pose the new
// gate FAILs (reproducing the Dec 18 proof failure in miniature).
'use strict';
const {analyzeArmGate}=require('./detectors.cjs');
const oldGate=require('./repo_ref/tools_harness_self_audit_gate.cjs');
const qAxis=(ax,deg)=>{const s=Math.sin(deg*Math.PI/360);return [ax[0]*s,ax[1]*s,ax[2]*s,Math.cos(deg*Math.PI/360)];};
function baseFighter(x,name,state='idle'){
  // facing +x: modelYaw=pi/2 => fwd=(1,0,0); lateral z. Guard stance:
  // elbows behind chest plane, wrists FORWARD (must PASS).
  return {name,state,x,z:0,hp:10000,modelYaw:Math.PI/2,facing:Math.PI/2,
    joints:{J_Hips:[x,0.97,0],J_Chest:[x+0.06,1.42,0],J_Neck:[x+0.06,1.55,0],J_Head:[x+0.06,1.70,0],
      J_Shoulder_L:[x+0.04,1.50,0.22],J_Elbow_L:[x-0.10,1.20,0.28],J_Wrist_L:[x+0.28,1.12,0.18],
      J_Shoulder_R:[x+0.04,1.50,-0.22],J_Elbow_R:[x-0.10,1.20,-0.28],J_Wrist_R:[x+0.28,1.12,-0.18],
      J_Leg_L:[x,0.92,0.11],J_Knee_L:[x+0.11,0.50,0.12],J_Foot_L:[x-0.05,0.04,0.13],
      J_Leg_R:[x,0.92,-0.11],J_Knee_R:[x+0.11,0.50,-0.12],J_Foot_R:[x+0.10,0.04,-0.13]},
    jointQuats:{J_Shoulder_L:[0,0,0,1],J_Elbow_L:[0,0,0,1],J_Wrist_L:[0,0,0,1],
      J_Shoulder_R:[0,0,0,1],J_Elbow_R:[0,0,0,1],J_Wrist_R:[0,0,0,1],
      J_Leg_L:[0,0,0,1],J_Knee_L:[0,0,0,1],J_Leg_R:[0,0,0,1],J_Knee_R:[0,0,0,1]}};
}
function rows(mutate,n=90){
  const R=[];for(let i=0;i<n;i++){
    const a=baseFighter(-0.6,'BANNON'),b=baseFighter(0.6,'VIPER');
    b.modelYaw=-Math.PI/2;b.facing=-Math.PI/2;
    // mirror VIPER joints to face -x
    for(const j in b.joints) b.joints[j][0]=1.2-b.joints[j][0];
    R.push({frame:i,gameTimeS:i/30,input:null,f:[a,b]});}
  if(mutate)mutate(R);return R;
}
const cases=[];
const T=(name,R,wantPass,kind)=>cases.push([name,R,wantPass,kind]);

T('clean guard stance passes (elbows back, wrists fwd)',rows(),true);
T('handcuff: both wrists at butt -0.16 vs pelvis, hunched chest +0.22',rows(R=>{
  for(const r of R){const f=r.f[0];f.state='walk';
    f.joints.J_Chest[0]+=0.04; // chest x+0.10 vs pelvis // hunch: chest plane moves fwd, old gate blind
    f.joints.J_Wrist_L=[f.x-0.12,0.92,0.10];f.joints.J_Wrist_R=[f.x-0.12,0.92,-0.10];
    f.joints.J_Elbow_L=[f.x-0.16,1.18,0.30];f.joints.J_Elbow_R=[f.x-0.16,1.18,-0.30];}
}),false,'handcuffPair');
T('single hand behind torso',rows(R=>{for(const r of R)r.f[0].joints.J_Wrist_L=[r.f[0].x-0.20,0.95,0.15];}),false,'handBehindTorso');
T('arm X across waist (forearms touching, wrists crossed)',rows(R=>{
  for(const r of R){const f=r.f[0];
    f.joints.J_Wrist_L=[f.x+0.18,1.04,-0.16];f.joints.J_Wrist_R=[f.x+0.18,1.04,0.16];
    f.joints.J_Elbow_L=[f.x-0.02,1.12,0.26];f.joints.J_Elbow_R=[f.x-0.02,1.12,-0.26];}
}),false,'armCross');
T('hands clasped low centre in idle',rows(R=>{
  for(const r of R){const f=r.f[0];
    f.joints.J_Wrist_L=[f.x+0.15,0.82,0.03];f.joints.J_Wrist_R=[f.x+0.15,0.82,-0.03];}
}),false,'handsClaspedLow');
T('elbow folded shut',rows(R=>{for(const r of R){const f=r.f[0];
  f.joints.J_Wrist_L=[f.x-0.02,1.42,0.27];}}),false,'elbowFold');
T('candy twist upper arm 120deg (segment lengths unchanged)',rows(R=>{
  for(const r of R){const f=r.f[0];
    const axis=[-0.18,-0.30,0.06];const l=Math.hypot(...axis);
    f.jointQuats.J_Elbow_L=qAxis(axis.map(v=>v/l),120);}
}),false,'twistUpperArmL');
T('candy volume ring area 0.4',rows(R=>{for(const r of R)r.f[0].ringAreas={forearmL:0.4};}),false,'candyVolume:forearmL');
T('twist helper out of distribution',rows(R=>{for(const r of R)r.f[0].twistHelpers={H_Bicep_L_tw:1.6};}),false,'twistHelper:H_Bicep_L_tw');
T('spine twist 70deg upright',rows(R=>{for(const r of R){const f=r.f[0];
  f.joints.J_Shoulder_L=[f.x+0.25,1.50,0.08];f.joints.J_Shoulder_R=[f.x-0.17,1.50,-0.08];}}),false,'spineTwist');
T('leg random lift in idle, no cause',rows(R=>{for(const r of R){const f=r.f[0];
  f.joints.J_Knee_L=[f.x+0.30,0.95,0.12];f.joints.J_Foot_L=[f.x+0.05,0.55,0.13];}}),false,'legRandomLift');
T('ghost reaction: stumble with opponent idle 3m away',rows(R=>{
  for(let i=0;i<R.length;i++){R[i].f[1].x=3.0;for(const j in R[i].f[1].joints)R[i].f[1].joints[j][0]+=2.4;
    if(i>=45)R[i].f[0].state='stumble';}
}),false,'ghost-reaction');
T('caused reaction passes: opponent attack in range',rows(R=>{
  R[40].input='j';for(let i=0;i<R.length;i++){if(i>=40&&i<50)R[i].f[1].state='attack';
    if(i>=45)R[i].f[0].state='stumble';}
}),true);
T('uncaused attack entry',rows(R=>{for(let i=45;i<R.length;i++)R[i].f[0].state='attack';}),false,'uncaused-attack');
T('layer introduces behind (base clean, limb-guard dirty)',rows(R=>{
  for(const r of R){const f=r.f[0];
    f.layers=[{name:'limbGuardIK',before:{J_Wrist_L:[f.x+0.28,1.12,0.18]},
      after:{J_Wrist_L:[f.x-0.16,0.92,0.10]}}];}
}),false,'layer-introduced-behind');
T('missing wrist telemetry fail-closed',rows(R=>{for(const r of R)delete r.f[0].joints.J_Wrist_L;}),false,'telemetry-missing-joints');
T('brief 3f behind during swing passes (sustain gate)',rows(R=>{
  for(let i=40;i<43;i++){R[i].f[0].joints.J_Wrist_L=[R[i].f[0].x-0.16,0.95,0.15];
    R[i].f[0].joints.J_Wrist_R=[R[i].f[0].x-0.16,0.95,-0.15];}
}),true);

let bad=0;
for(const [name,R,wantPass,kind] of cases){
  const res=analyzeArmGate(R);
  const ok=res.pass===wantPass&&(!kind||res.fails.some(e=>e.kind===kind));
  console.log(`${ok?'OK  ':'BAD '} ${name}: pass=${res.pass}`+
    (res.fails.length?' fails='+[...new Set(res.fails.map(e=>e.kind))].join(','):''));
  if(!ok)bad++;
}
// Old gate on the handcuff case: must PASS (that's the bug being proven)
const handcuff=cases[1][1];
const oldRes=oldGate.analyze(handcuff);
console.log(`OLD GATE on handcuff synthetic: pass=${oldRes.pass} `+
  `limbBehind=${oldRes.stats.fighters[0].limbBehind} armBehind=${oldRes.stats.fighters[0].armBehind} `+
  `(expected PASS = defect reproduced)`);
if(!oldRes.pass)bad++;
console.log(bad?`TESTS FAIL (${bad})`:'ALL TESTS PASS');
process.exit(bad?1:0);
