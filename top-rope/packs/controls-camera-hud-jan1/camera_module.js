/* Top Rope camera module — Lane 3 Jan 1 2027, Muse Fringe.
   Pure math, no renderer dependency. Savi wires eye/look/fov into the engine.
   Sources, labeled per parameter:
   [measured] held 2K26 arena mesh values via crossgame-packs/breakbones-dec26/
     02-arena-camera/camera_system.js (mat/rope/post/barricade dimensions).
   [bannon] held Bannon-game updateCamera values via same file (FOV 50, punch 9,
     heights, separation distance, smoothing rates).
   [guide] WWE 2K26 third-person camera: Right Stick free camera in gameplay +
     entrances; RS actions then need RT+RS (SmackDown Hotel 2K26 controls guide).
   [tuned] director choice, no held source — PARTIAL, tune against owner eye.
   Cage law: all cage walls stay; only the fence nearest the broadcast camera
   eases/fades, camera may move inside. Never remove the cage for visibility. */
'use strict';
const ARENA = { // [measured]
  matTopY: 1.0668, matHalf: 2.9797, ropeLine: 2.516,
  ropeHeights: [1.52, 1.92, 2.32], postCenter: 2.9425, apronOuter: 3.1,
  barricadeHalfX: 6.213, barricadeZ: [-8.559, 8.800], titantronZ: [-34.05, -31.90],
};
const CAM = {
  baseFovDeg: 50, punchFovDeg: 9,               // [bannon]
  hardHeightAboveMat: 4.5, hardLowHeightAboveMat: 3.8, // [bannon]
  lookAboveMat: 1.05, lookLowAboveMat: 0.7,      // [bannon]
  sepDistBase: 5.5, sepDistK: 0.55, sepDistMin: 6.0, sepDistMax: 10.5, // [bannon]
  hardZBase: 6.5, hardZK: 0.48,                  // [bannon]
  lerpPos: 2.5, lerpLook: 3.5, lerpPosAction: 3.0, lerpLookAction: 4.0, // [bannon]
  margin: 1.12, minShotSec: 1.6, closeUpFovDeg: 38, ropeClearance: 0.35, // [tuned]
  thirdPersonDist: 4.2, thirdPersonHeight: 1.9,  // [tuned] no held 2K26 values
  cageFadeDist: 1.2,                             // [tuned]
};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const lerp=(a,b,t)=>a+(b-a)*t;
const lerpV=(a,b,t)=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t),lerp(a[2],b[2],t)];

/* Bounding sphere of all fighters (2-8). fighter={pos:[x,z]|[x,y,z],height,down} */
function frameBounds(fighters){
  if(!fighters||!fighters.length)
    return {center:[0,ARENA.matTopY+CAM.lookAboveMat,0],radius:1.5};
  const pts=[];
  for(const f of fighters){
    const p=f.pos.length===2?[f.pos[0],ARENA.matTopY,f.pos[1]]:f.pos;
    const h=f.down?0.45:(f.height||1.8), r=f.radius||0.35;
    pts.push([p[0]-r,p[1],p[2]-r],[p[0]+r,p[1]+h,p[2]+r],
             [p[0]-r,p[1]+h,p[2]+r],[p[0]+r,p[1],p[2]-r]);
    if(f.down)pts.push([p[0]+0.9,p[1]+0.2,p[2]],[p[0]-0.9,p[1]+0.2,p[2]]);
  }
  const mn=[0,1,2].map(i=>Math.min(...pts.map(p=>p[i])));
  const mx=[0,1,2].map(i=>Math.max(...pts.map(p=>p[i])));
  const center=mn.map((v,i)=>(v+mx[i])/2);
  return {center,radius:Math.max(0.6,Math.hypot(mx[0]-mn[0],mx[1]-mn[1],mx[2]-mn[2])/2),min:mn,max:mx};
}
function fitDistance(radius,fovDeg,aspect,margin){
  const v=(fovDeg*Math.PI/180)/2, h=Math.atan(Math.tan(v)*aspect);
  return (radius*(margin||CAM.margin))/Math.sin(Math.min(v,h));
}
/* Broadcast hard cam: +Z side looking -Z (titantron behind ring) [measured conv.]
   state: {fighters, aspect, punch(0..1), lowAction, dt, prev:{eye,look}} */
function hardCam(state){
  const b=frameBounds(state.fighters);
  const sep=b.radius*2;
  const dist=clamp(CAM.sepDistBase+sep*CAM.sepDistK,CAM.sepDistMin,CAM.sepDistMax);
  const fit=fitDistance(b.radius,CAM.baseFovDeg,state.aspect||16/9);
  const d=Math.max(dist,Math.min(fit,CAM.sepDistMax+4));
  const eye=[b.center[0]*0.55,
    ARENA.matTopY+(state.lowAction?CAM.hardLowHeightAboveMat:CAM.hardHeightAboveMat),
    CAM.hardZBase+d*CAM.hardZK];
  const look=[b.center[0],ARENA.matTopY+(state.lowAction?CAM.lookLowAboveMat:CAM.lookAboveMat),b.center[2]];
  const fov=CAM.baseFovDeg-(state.punch||0)*CAM.punchFovDeg;
  return smooth(state,eye,look,fov,'hard');
}
/* Ringside cut cam: nearest of 4 sides, outside ropes by clearance, low angle.
   Director holds a cut >= minShotSec unless action zone changes [tuned]. */
function ringsideCam(state){
  const b=frameBounds(state.fighters), c=b.center;
  const sides=[[0,1],[0,-1],[1,0],[-1,0]];
  let best=sides[0],bd=1e9;
  for(const s of sides){const d=Math.abs(c[0]*s[0]+c[2]*s[1]);if(d<bd){bd=d;best=s;}}
  const out=ARENA.apronOuter+1.6+CAM.ropeClearance;
  const eye=[best[0]*out+c[0]*(best[0]?0:0.6),ARENA.matTopY+1.7,best[1]*out+c[2]*(best[1]?0:0.6)];
  return smooth(state,eye,[c[0],ARENA.matTopY+1.0,c[2]],CAM.baseFovDeg,'ringside');
}
/* Third-person free camera [guide]: RS orbits; while ON, pin/lift/reposition
   require RT+RS flick (see rsActionNeedsModifier). */
function thirdPersonCam(state){
  const f=state.fighters[state.focus||0]||{pos:[0,0]};
  const p=f.pos.length===2?[f.pos[0],ARENA.matTopY,f.pos[1]]:f.pos;
  const yaw=state.yaw||0, pitch=clamp(state.pitch||0.32,-0.2,1.1);
  const d=CAM.thirdPersonDist;
  const eye=[p[0]-Math.sin(yaw)*Math.cos(pitch)*d,
             p[1]+CAM.thirdPersonHeight+Math.sin(pitch)*d*0.6,
             p[2]+Math.cos(yaw)*Math.cos(pitch)*d];
  return {eye,look:[p[0],p[1]+1.35,p[2]],fov:CAM.baseFovDeg,shot:'third_person',
          rsModifierRequired:true};
}
function rsActionNeedsModifier(thirdPersonOn){ return !!thirdPersonOn; } // [guide] RT+RS
/* Cage: fade ONLY nearest fence panel set; walls all stay standing. */
function cageFade(eye,cageHalf){
  const h=cageHalf||3.4, panels={north:0,south:0,east:0,west:0};
  const d={south:Math.abs(eye[2]-h),north:Math.abs(eye[2]+h),
           east:Math.abs(eye[0]-h),west:Math.abs(eye[0]+h)};
  const nearest=Object.keys(d).sort((a,b)=>d[a]-d[b])[0];
  if(d[nearest]<CAM.cageFadeDist+2.5) panels[nearest]=0.72; // ease, never remove
  return {panels,nearest,removed:[]};
}
/* Spectate/director: pick shot by zone; exact 2K26 spectate button table is
   image-only in held guide = UNKNOWN, shot logic here is [tuned]. */
function directorShot(state){
  if(state.thirdPersonOn) return thirdPersonCam(state);
  if(state.zone==='floor'||state.zone==='apron'||state.zone==='entrance')
    return ringsideCam(state);
  return hardCam(state);
}
function smooth(state,eye,look,fov,shot){
  if(state.prev&&state.dt){
    const kp=1-Math.exp(-(state.action?CAM.lerpPosAction:CAM.lerpPos)*state.dt);
    const kl=1-Math.exp(-(state.action?CAM.lerpLookAction:CAM.lerpLook)*state.dt);
    eye=lerpV(state.prev.eye,eye,kp); look=lerpV(state.prev.look,look,kl);
  }
  return {eye,look,fov,shot};
}
const api={ARENA,CAM,frameBounds,fitDistance,hardCam,ringsideCam,thirdPersonCam,
  rsActionNeedsModifier,cageFade,directorShot};
if(typeof module!=='undefined'&&module.exports)module.exports=api;
if(typeof window!=='undefined')window.TOP_ROPE_CAMERA=api;
