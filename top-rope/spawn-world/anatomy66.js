// anatomy_guard.js (Top Rope rig lane, Dec 18). Drop-in, no imports. Quaternions are [x, y, z, w].
// Keeps every body joint inside the range real 2K26 motion uses (JOINT_LIMITS_2K26.json, measured from all
// 33,236 2K26 clips), stops limbs spinning faster than any 2K26 capture, and reports retarget drift and floating feet.
// Hits, sells, falls and injuries may pass a limit: call with { cause: 'hit' } (or any non-empty string) and the
// joint may go up to forceFactor past the limit; nothing passes it with no cause.
//
// Where it goes (per character, per frame):
//   1. sample the clip -> universal-rig local deltas  {"mixamorig:LeftArm": [x,y,z,w], ...}   (identity = rest pose)
//   2. guard.clampPose(deltas, { cause, dt, prev })    -> clamped deltas + events   (BEFORE retargeting)
//   3. retarget as RIG_ROUND_BRIEF step 4
//   4. guard.retargetDrift(...) per bone -> anything over 8 deg is a retarget bug (windmilling/spinning arms)
//   5. guard.footCheck(...) -> floating or sunk feet while the clip has the foot planted
export const LIMITS = {"mixamorig:Head":{"axis":[-0.13012,-0.0042,-0.99149],"swing":77.1,"twistLo":-36.2,"twistHi":38.3,"speed":1807.9},"mixamorig:LeftArm":{"axis":[0.80341,0.00021,-0.59543],"swing":121.3,"twistLo":-158.6,"twistHi":123.5,"speed":3060.8},"mixamorig:LeftFoot":{"axis":[-1.0,-0.0,-0.00016],"swing":98.9,"twistLo":-64.2,"twistHi":62.3,"speed":2387.3},"mixamorig:LeftForeArm":{"axis":[0.2327,7e-05,-0.97255],"swing":139.0,"twistLo":-11.6,"twistHi":0.9,"speed":2832.2},"mixamorig:LeftHand":{"axis":[0.4906,-0.83962,0.23311],"swing":153.9,"twistLo":-158.0,"twistHi":135.0,"speed":4611.1},"mixamorig:LeftLeg":{"axis":[-1.0,-0.0,2e-05],"swing":156.0,"twistLo":-2.2,"twistHi":2.2,"speed":2516.2},"mixamorig:LeftShoulder":{"axis":[0.89396,0.4312,0.12205],"swing":49.6,"twistLo":-7.7,"twistHi":15.4,"speed":1196.8},"mixamorig:LeftToeBase":{"axis":[-1.0,7e-05,0.0],"swing":79.0,"twistLo":-67.9,"twistHi":58.4,"speed":5408.5},"mixamorig:LeftUpLeg":{"axis":[-1.0,-0.0,0.0],"swing":141.7,"twistLo":-134.2,"twistHi":56.8,"speed":2062.1},"mixamorig:Neck":{"axis":[-0.82932,0.00059,-0.55877],"swing":68.7,"twistLo":-56.1,"twistHi":57.8,"speed":1641.4},"mixamorig:RightArm":{"axis":[0.95226,-0.00021,-0.30528],"swing":122.5,"twistLo":-100.6,"twistHi":164.5,"speed":3647.2},"mixamorig:RightFoot":{"axis":[-1.0,-0.0,-0.0],"swing":94.7,"twistLo":-55.0,"twistHi":64.2,"speed":2276.6},"mixamorig:RightForeArm":{"axis":[0.53323,-7e-05,-0.84597],"swing":139.8,"twistLo":-0.8,"twistHi":11.6,"speed":3066.0},"mixamorig:RightHand":{"axis":[0.49729,0.83953,-0.21883],"swing":150.3,"twistLo":-123.6,"twistHi":135.9,"speed":4399.1},"mixamorig:RightLeg":{"axis":[-1.0,0.0,-4e-05],"swing":158.2,"twistLo":-2.8,"twistHi":2.0,"speed":2713.5},"mixamorig:RightShoulder":{"axis":[0.89395,-0.43123,0.12206],"swing":49.6,"twistLo":-15.2,"twistHi":6.8,"speed":1210.6},"mixamorig:RightToeBase":{"axis":[-1.0,0.0,0.0],"swing":79.5,"twistLo":-62.2,"twistHi":66.7,"speed":5295.8},"mixamorig:RightUpLeg":{"axis":[-1.0,-0.0,-2e-05],"swing":139.7,"twistLo":-62.0,"twistHi":123.3,"speed":2399.4},"mixamorig:Spine":{"axis":[-1.0,-0.0,-0.0],"swing":81.3,"twistLo":-28.2,"twistHi":28.7,"speed":1081.7},"mixamorig:Spine1":{"axis":[-0.96127,-0.0,0.27561],"swing":56.0,"twistLo":-30.2,"twistHi":29.1,"speed":1103.9},"mixamorig:Spine2":{"axis":[-1.0,4e-05,-0.0],"swing":41.5,"twistLo":-24.4,"twistHi":24.6,"speed":836.6}};
export const OPTIONS = { margin: 0, forceFactor: 1.35, driftMaxDeg: 8, floatMaxM: 0.03, sinkMaxM: 0.02 };
// R66: original clamp with four direction tables from JOINT_LIMITS_2K26_SECTORS.json.
const sectors={"mixamorig:LeftForeArm": [[[0.0, -1.0, -0.0001], [-0.9725, 0.0, -0.2327]], [102.0, 90.0, 55.0, 3.0, 3.0, 3.0, 3.0, 3.0, 3.0, 6.0, 21.0, 25.0, 6.0, 3.0, 3.0, 3.0, 3.0, 4.0, 70.0, 81.0, 97.0, 111.0, 140.0, 135.0], 2588], "mixamorig:LeftLeg": [[[-0.0, 0.0, -1.0], [0.0, -1.0, -0.0]], [3.0, 3.0, 3.0, 3.0, 3.0, 5.0, 5.0, 3.0, 3.0, 3.0, 3.0, 3.0, 3.0, 3.0, 3.0, 3.0, 73.0, 157.0, 161.0, 9.0, 3.0, 3.0, 3.0, 3.0], 2225], "mixamorig:RightForeArm": [[[0.0, -1.0, 0.0001], [-0.846, -0.0, -0.5332]], [119.0, 141.0, 113.0, 83.0, 67.0, 66.0, 27.0, 3.0, 3.0, 4.0, 12.0, 167.0, 22.0, 21.0, 13.0, 3.0, 3.0, 3.0, 3.0, 3.0, 21.0, 51.0, 98.0, 113.0], 2650], "mixamorig:RightLeg": [[[0.0, 0.0, -1.0], [0.0, -1.0, -0.0]], [3.0, 3.0, 3.0, 3.0, 3.0, 3.0, 56.0, 4.0, 3.0, 3.0, 3.0, 3.0, 3.0, 3.0, 3.0, 3.0, 3.0, 167.0, 158.0, 139.0, 28.0, 24.0, 22.0, 22.0], 2412]}
for(const L of Object.values(LIMITS)){let n=Math.hypot(...L.axis);L.axis=L.axis.map(x=>x/n)}
export function cap66(name, swing, force=1){
 const L=LIMITS[name], S=sectors[name]; if(!S)return L.swing*force
 const [[a,b],table]=S,proj=v=>(swing[0]*v[0]+swing[1]*v[1]+swing[2]*v[2])*(swing[3]<0?-1:1)
 const sector=Math.floor((Math.atan2(proj(b),proj(a))+Math.PI)*12/Math.PI)%24
 return Math.min(L.swing,table[sector])*force
}
export const speed66=name=>Math.min(LIMITS[name].speed,sectors[name]?.[2]||Infinity)
const D = Math.PI / 180;
const norm = q => { const n = Math.hypot(q[0], q[1], q[2], q[3]) || 1; return [q[0] / n, q[1] / n, q[2] / n, q[3] / n]; };
const mul = (a, b) => [a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1], a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0], a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3], a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]];
const conj = q => [-q[0], -q[1], -q[2], q[3]];
const axisAngle = (a, ang) => { const s = Math.sin(ang / 2); return [a[0]*s, a[1]*s, a[2]*s, Math.cos(ang / 2)]; };
export const angleDeg = (a, b) => 2 * Math.acos(Math.min(1, Math.abs(a[0]*b[0]+a[1]*b[1]+a[2]*b[2]+a[3]*b[3]))) / D;
export function slerp(a, b, t) {
  let d = a[0]*b[0]+a[1]*b[1]+a[2]*b[2]+a[3]*b[3]; if (d < 0) { b = b.map(x => -x); d = -d; }
  if (d > 0.9995) return norm(a.map((x, i) => x + t * (b[i] - x)));
  const th = Math.acos(d), s = Math.sin(th); return a.map((x, i) => (Math.sin((1 - t) * th) * x + Math.sin(t * th) * b[i]) / s);
}
// q = swing * twist, twist about the bone axis
export function swingTwist(q, ax) {
  q = norm(q); if (q[3] < 0) q = q.map(x => -x);
  const p = q[0]*ax[0] + q[1]*ax[1] + q[2]*ax[2];
  // A half turn perpendicular to ax has no determinate roll. Keep the
  // bend direction so sector projection still gets a unit swing.
  let tw = Math.hypot(p,q[3])<1e-10 ? [0,0,0,1] : norm([ax[0]*p, ax[1]*p, ax[2]*p, q[3]]);
  const sw = mul(q, conj(tw));
  let twistDeg = 2 * Math.atan2(tw[0]*ax[0]+tw[1]*ax[1]+tw[2]*ax[2], tw[3]) / D; twistDeg = ((twistDeg + 180) % 360 + 360) % 360 - 180;
  return { swing: sw, twist: tw, swingDeg: 2 * Math.acos(Math.min(1, Math.abs(sw[3]))) / D, twistDeg };
}
export function clampJoint(name, q, opts = {}) {
  const L = LIMITS[name]; if (!L) return { q, events: [] };
  const f = opts.cause ? OPTIONS.forceFactor : 1, m = OPTIONS.margin, ev = [];
  const { swing, swingDeg, twistDeg } = swingTwist(q, L.axis);
  let sw = swing, tw = twistDeg;
  const sMax = Math.min(179.999,cap66(name,swing,f) + m);
  if (swingDeg > sMax+1e-7) { sw = slerp([0, 0, 0, 1], swing[3] < 0 ? swing.map(x => -x) : swing, sMax / swingDeg); ev.push({ joint: name, what: sMax<L.swing*f?'sector':'bend', value: swingDeg, limit: sMax }); }
  const lo = L.twistLo * f - m, hi = L.twistHi * f + m;
  if (tw < lo-1e-7 || tw > hi+1e-7) { const c = Math.min(hi, Math.max(lo, tw)); ev.push({ joint: name, what: 'twist', value: tw, limit: tw > hi ? hi : lo }); tw = c; }
  return { q: norm(mul(sw, axisAngle(L.axis, tw * D))), events: ev };
}
// deltas: { track: [x,y,z,w] }. opts: { cause, dt (s), prev: last frame's output deltas }
export function clampPose(deltas, opts = {}) {
  const out = {}, events = [];
  for (const [name, q] of Object.entries(deltas)) {
    const last=opts.prev?.[name]
    let input=q
    if (last && q.reduce((s,x,i)=>s+x*last[i],0)<0){input=q.map(x=>-x);events.push({joint:name,what:'flip'})}
    let r = clampJoint(name, input, opts); events.push(...r.events);
    const L = LIMITS[name], p = opts.prev && opts.prev[name];
    if (L && p && opts.dt > 0) {
      const maxStep = speed66(name) * (opts.cause ? OPTIONS.forceFactor : 1) * opts.dt, step = angleDeg(p, r.q);
      if (step > maxStep) {
        events.push({ joint: name, what: 'spin', value: step / opts.dt, limit: speed66(name) });
        let q2 = r.q;
        for (let k = 0; k < 6; k++) { const s2 = angleDeg(p, q2); if (s2 <= maxStep) break; q2 = clampJoint(name, slerp(p, q2, maxStep / s2), opts).q; }
        r.q = angleDeg(p, q2) <= maxStep + 1e-6 ? q2 : clampJoint(name,p,opts).q; // still too fast: hold last frame's pose
      }
    }
    out[name] = p && r.q.reduce((s,x,i)=>s+x*p[i],0)<0?r.q.map(x=>-x):r.q;
  }
  return { deltas: out, events };
}
// Retarget check per bone: the model bone must turn exactly as the universal bone does in world space.
// modelWorld, modelBindWorld, univWorld, univBindWorld: world quaternions. Over driftMaxDeg = retarget bug.
export function retargetDrift(modelWorld, modelBindWorld, univWorld, univBindWorld) {
  const d = angleDeg(mul(modelWorld, conj(modelBindWorld)), mul(univWorld, conj(univBindWorld)));
  return { deg: d, bad: d > OPTIONS.driftMaxDeg };
}
// Feet: while the clip has the foot planted, the sole must be on the canvas.
export function footCheck(soleY, floorY, planted) {
  if (!planted) return { bad: false };
  const h = soleY - floorY;
  return { heightM: h, bad: h > OPTIONS.floatMaxM || h < -OPTIONS.sinkMaxM, what: h > 0 ? 'floating' : 'sunk' };
}
