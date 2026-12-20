// BANNON arm/twist/ghost gate detectors — PROTOTYPE (2026-12-18 audit lane A)
// Drop-in design for tools/harness/self_audit_gate.cjs analyze().
// Principles vs the gate that PASSed the handcuff footage:
//  1. Pelvis plane, not chest plane (hunched chest moves the plane forward
//     and hides hands at the butt). Forward from RENDERED modelYaw, not
//     engine facing intent. Fail thresholds TIGHTER than any in-game guard
//     limit (old: guard wrist -0.20, gate -0.25 => gate could never trip).
//  2. Sustained-run detection (>=6f @30fps = 0.2s) instead of % allowances
//     (old: 8% of outside-grapple frames could be limb-behind and PASS).
//  3. Twist/candy from joint world quaternions + helper-twist distribution
//     + optional skin-ring area. Segment length is blind to twist.
//  4. Ghost reactions: react/flinch/stumble/fall entry needs a CAUSE event
//     (opponent strike active+in range+facing, contact, hp drop, env hit)
//     in the prior 0.35s. Attack/loco clip entry needs input/AI event.
//  5. Layer-stack verification (owner 2026-12-18 22:08): layers are fixed
//     and stacked on the 2K26 base, not deleted. Each layer (base clip,
//     ANIMFIX fade, limb-guard IK, grapple solver, physics) emits joint
//     pos/quat before+after; gate checks the FINAL pose and every layer
//     delta, naming the layer that introduced a defect. Base-clean +
//     layer-dirty = FAIL. Missing telemetry = FAIL (fail-closed), never skip.
'use strict';
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const norm=a=>{const l=Math.hypot(...a)||1;return a.map(x=>x/l);};
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const UPRIGHT=/^(idle|walk|run|running|strafe|block|guard|attack|ropelean|ropegrab|stumble|flinch|react)$/;
const REACT=/^(flinch|stumble|falling|down|react|pinnedDown)$/;
// quaternion helpers [x,y,z,w]
const qmul=(a,b)=>[a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]];
const qinv=q=>[-q[0],-q[1],-q[2],q[3]];
// twist of qRel around unit axis: angle of swing-twist decomposition
function twistDeg(qProx,qDist,axisWorld){
  const q=qmul(qinv(qProx),qDist);
  // axis in prox frame approx: use world axis (prototype; implementer: transform)
  const d=q[0]*axisWorld[0]+q[1]*axisWorld[1]+q[2]*axisWorld[2];
  const tw=[axisWorld[0]*d,axisWorld[1]*d,axisWorld[2]*d,q[3]];
  const l=Math.hypot(...tw); if(l<1e-6) return 0;
  let ang=2*Math.acos(Math.min(1,Math.abs(tw[3]/l)))*180/Math.PI;
  return ang>180?360-ang:ang;
}
function angleAt(a,b,c){const v1=norm(sub(a,b)),v2=norm(sub(c,b));
  return Math.acos(Math.max(-1,Math.min(1,dot(v1,v2))))*180/Math.PI;}
function segDist(p1,p2,p3,p4){ // min distance between segments (sampled, prototype)
  let m=1e9;for(let i=0;i<=8;i++)for(let j=0;j<=8;j++){
    const a=p1.map((v,k)=>v+(p2[k]-v)*i/8),b=p3.map((v,k)=>v+(p4[k]-v)*j/8);
    m=Math.min(m,Math.hypot(...sub(a,b)));}return m;}

const CFG={
  sustain:6,               // frames @30fps
  wristBehindPelvis:-0.08, // m behind pelvis plane (old gate: -0.25 vs chest)
  wristBehindPair:-0.04,   // BOTH wrists behind = handcuff, tighter
  elbowBehindPelvis:-0.14,
  crossPastCentre:0.05,    // single wrist past centreline (old: both >0.12)
  forearmTouch:0.07,       // forearm-forearm / forearm-torso proximity w/ cross
  elbowMin:25, elbowMax:170, kneeMax:172,
  twistUpperArm:75, twistForearm:95, twistThigh:70, // deg, sustained
  ringAreaMin:0.55,        // skin cross-section area ratio vs rest (candy)
  spineTwistMax:55, neckTwistMax:70,
  kneeLiftIdle:0.35,       // knee height above rest in idle/stumble, no cause
  ghostWindowS:0.35,
};

function torsoFrame(f){
  const J=f.joints; if(!J||!J.J_Hips||!J.J_Chest) return null;
  // forward from rendered yaw (what the eye sees); fallback engine facing
  const yaw=(f.modelYaw!=null?f.modelYaw:f.facing)||0;
  const fwd=norm([Math.sin(yaw),0,Math.cos(yaw)]);
  const lat=norm(cross(fwd,[0,1,0])); // left-positive
  return {pelvis:J.J_Hips,chest:J.J_Chest,fwd,lat,
    fc:(q,origin)=>dot(sub(q,origin||J.J_Hips),fwd),
    lc:q=>dot(sub(q,J.J_Chest),lat)};
}

// Per-frame defect flags for one fighter. cause = f.cause (contact/grapple
// authored-contact tag for THIS frame, not blanket state exemption).
function frameFlags(f){
  const out={}; const J=f.joints||{}; const T=torsoFrame(f);
  if(!T||!J.J_Wrist_L||!J.J_Wrist_R){out.telemetryMissing=true;return out;}
  const upright=UPRIGHT.test(f.state||'');
  const wl=T.fc(J.J_Wrist_L), wr=T.fc(J.J_Wrist_R);
  const el=J.J_Elbow_L?T.fc(J.J_Elbow_L):0, er=J.J_Elbow_R?T.fc(J.J_Elbow_R):0;
  out.wristBehind={L:+wl.toFixed(3),R:+wr.toFixed(3)};
  if(upright&&!f.cause){
    if(wl<CFG.wristBehindPelvis||wr<CFG.wristBehindPelvis) out.handBehindTorso=true;
    if(wl<CFG.wristBehindPair&&wr<CFG.wristBehindPair) out.handcuffPair=true;
    if(el<CFG.elbowBehindPelvis||er<CFG.elbowBehindPelvis) out.elbowBehindTorso=true;
    // single-arm cross + forearm contact (X at waist/chest, clasp)
    const ll=T.lc(J.J_Wrist_L), lr=T.lc(J.J_Wrist_R);
    const crossed=(ll<-CFG.crossPastCentre||lr>CFG.crossPastCentre);
    if(crossed&&J.J_Elbow_L&&J.J_Elbow_R&&
       segDist(J.J_Elbow_L,J.J_Wrist_L,J.J_Elbow_R,J.J_Wrist_R)<CFG.forearmTouch)
      out.armCross=true;
    if(Math.abs(ll)<0.08&&Math.abs(lr)<0.08&&J.J_Wrist_L[1]<T.pelvis[1]-0.05&&
       J.J_Wrist_R[1]<T.pelvis[1]-0.05&&(f.state==='idle'||f.state==='walk'))
      out.handsClaspedLow=true;
    // joint limits / folds
    if(J.J_Shoulder_L&&J.J_Elbow_L){
      const aL=angleAt(J.J_Shoulder_L,J.J_Elbow_L,J.J_Wrist_L);
      const aR=angleAt(J.J_Shoulder_R,J.J_Elbow_R,J.J_Wrist_R);
      if(aL<CFG.elbowMin||aR<CFG.elbowMin||aL>CFG.elbowMax||aR>CFG.elbowMax) out.elbowFold=true;
    }
    if(J.J_Leg_L&&J.J_Knee_L&&J.J_Foot_L){
      const kL=angleAt(J.J_Leg_L,J.J_Knee_L,J.J_Foot_L),kR=angleAt(J.J_Leg_R,J.J_Knee_R,J.J_Foot_R);
      if(kL>CFG.kneeMax||kR>CFG.kneeMax) out.kneeHyperext=true;
      if((f.state==='idle'||f.state==='stumble')&&
         (J.J_Knee_L[1]>CFG.kneeLiftIdle+0.5||J.J_Knee_R[1]>CFG.kneeLiftIdle+0.5)&&!f.cause)
        out.legRandomLift=true;
    }
    // spine/neck twist: chest vs pelvis lateral axes
    if(J.J_Shoulder_L&&J.J_Shoulder_R&&J.J_Leg_L&&J.J_Leg_R){
      const sh=norm(sub(J.J_Shoulder_L,J.J_Shoulder_R)), hp=norm(sub(J.J_Leg_L,J.J_Leg_R));
      const tw=Math.acos(Math.max(-1,Math.min(1,dot([sh[0],0,sh[2]],[hp[0],0,hp[2]]))))*180/Math.PI;
      if(tw>CFG.spineTwistMax) out.spineTwist=+tw.toFixed(0);
    }
  }
  // twist / candy-wrapper (any state; authored grapple still may not candy)
  const Q=f.jointQuats||{};
  const twistCheck=(prox,dist,a,b,lim,key)=>{
    if(Q[prox]&&Q[dist]&&J[a]&&J[b]){
      const axis=norm(sub(J[b],J[a]));
      const t=twistDeg(Q[prox],Q[dist],axis);
      if(t>lim) out[key]=+t.toFixed(0);
    }};
  twistCheck('J_Shoulder_L','J_Elbow_L','J_Shoulder_L','J_Elbow_L',CFG.twistUpperArm,'twistUpperArmL');
  twistCheck('J_Shoulder_R','J_Elbow_R','J_Shoulder_R','J_Elbow_R',CFG.twistUpperArm,'twistUpperArmR');
  twistCheck('J_Elbow_L','J_Wrist_L','J_Elbow_L','J_Wrist_L',CFG.twistForearm,'twistForearmL');
  twistCheck('J_Elbow_R','J_Wrist_R','J_Elbow_R','J_Wrist_R',CFG.twistForearm,'twistForearmR');
  twistCheck('J_Leg_L','J_Knee_L','J_Leg_L','J_Knee_L',CFG.twistThigh,'twistThighL');
  twistCheck('J_Leg_R','J_Knee_R','J_Leg_R','J_Knee_R',CFG.twistThigh,'twistThighR');
  // helper-twist distribution + skin ring area (when sampled)
  if(f.twistHelpers) for(const [k,v] of Object.entries(f.twistHelpers))
    if(v<-0.1||v>1.1) out['twistHelper:'+k]=v;
  if(f.ringAreas) for(const [k,v] of Object.entries(f.ringAreas))
    if(v<CFG.ringAreaMin) out['candyVolume:'+k]=v;
  return out;
}

function analyzeArmGate(rows){
  const fails=[]; if(!Array.isArray(rows)||rows.length<10)
    return {pass:false,fails:[{kind:'telemetry',detail:'<10 frames'}]};
  const nF=Math.max(...rows.map(r=>(r.f||[]).length));
  for(let fi=0;fi<nF;fi++){
    const who=rows.find(r=>r.f[fi])?.f[fi]?.name||('F'+fi);
    const runs={}; // flag -> {start,len}
    let missing=0;
    rows.forEach((r,i)=>{
      const f=r.f[fi]; if(!f) return;
      const fl=frameFlags(f);
      if(fl.telemetryMissing) missing++;
      for(const k of Object.keys(fl)){
        if(k==='wristBehind'||k==='telemetryMissing') continue;
        runs[k]=runs[k]||{start:i,len:0,reported:false};
        if(runs[k].len===0) runs[k].start=i;
        runs[k].len++;
        if(runs[k].len===CFG.sustain&&!runs[k].reported){
          runs[k].reported=true;
          fails.push({kind:k,who,frame:runs[k].start,
            detail:`sustained >=${CFG.sustain}f from frame ${runs[k].start} state=${f.state} wristBehind=${JSON.stringify(fl.wristBehind)}`});
        }
      }
      for(const k of Object.keys(runs)) if(!(k in fl)) runs[k].len=0;
    });
    if(missing>rows.length*0.01)
      fails.push({kind:'telemetry-missing-joints',who,frame:-1,
        detail:`${missing}/${rows.length}f missing wrist/hips/chest — gate blind, fail-closed`});
    // ghost reactions + uncaused actions (cause ledger)
    for(let i=1;i<rows.length;i++){
      const f=rows[i].f[fi],p=rows[i-1].f[fi]; if(!f||!p) continue;
      const opp=rows[i].f[1-fi];
      if(REACT.test(f.state)&&!REACT.test(p.state)){
        const t0=rows[i].gameTimeS??i/30;
        const caused=rows.some((r,j)=>{
          const rt=r.gameTimeS??j/30; if(rt<t0-CFG.ghostWindowS||rt>t0) return false;
          const o=r.f[1-fi],me=r.f[fi];
          if(me&&me.cause) return true;                       // contact/env event tag
          if(me&&p.hp!=null&&me.hp!=null&&me.hp<p.hp) return true; // hp drop
          if(o&&/^(attack|grab|deliver)$/.test(o.state||'')){
            const d=Math.hypot((o.x||0)-(f.x||0),(o.z||0)-(f.z||0));
            if(d<1.6) return true;                            // strike active + in range
          }
          return false;});
        if(!caused) fails.push({kind:'ghost-reaction',who,frame:i,
          detail:`${p.state}->${f.state} no opponent strike/contact/hp cause in prior ${CFG.ghostWindowS}s oppState=${opp&&opp.state} dist=${opp?Math.hypot(opp.x-f.x,opp.z-f.z).toFixed(2):'?'}`});
      }
      if(f.state==='attack'&&p.state!=='attack'&&!rows[i].input&&!f.aiDecision)
        fails.push({kind:'uncaused-attack',who,frame:i,detail:'attack entry with no input/AI-decision event'});
    }
    // layer-stack: final pose already checked above; each layer delta that
    // moves a wrist behind the pelvis plane (or twists > limit) names itself.
    rows.forEach((r,i)=>{
      const f=r.f[fi]; if(!f||!f.layers) return;
      const T=torsoFrame(f); if(!T) return;
      for(const L of f.layers){
        for(const w of ['J_Wrist_L','J_Wrist_R']){
          if(L.before&&L.after&&L.before[w]&&L.after[w]){
            const b=T.fc(L.before[w]),a=T.fc(L.after[w]);
            if(b>=CFG.wristBehindPelvis&&a<CFG.wristBehindPelvis)
              fails.push({kind:'layer-introduced-behind',who,frame:i,
                detail:`layer ${L.name} moved ${w} ${b.toFixed(2)}->${a.toFixed(2)} behind pelvis`});
          }
        }
      }
    });
  }
  return {pass:fails.length===0,fails};
}
module.exports={analyzeArmGate,frameFlags,CFG,twistDeg};
