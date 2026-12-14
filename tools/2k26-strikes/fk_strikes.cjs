#!/usr/bin/env node
/*
 * fk_strikes.cjs — classify decoded 2K26 strike clips by what the body DOES (owner law: measure, never trust a name).
 *
 * Plays every clip on a real 2K skeleton read from a 2K GLB (the 2K skeleton is one template across 2K bodies),
 * using EXACTLY the conversion BANNON_ANIMFIX's sample() uses on a live 2K body:
 *   bone matched by fnv1a64(bone name) == track hash; local q = (q1, -q2, -q3, q0); local t = rest + (x, -y, -z) * 0.01
 *   (J_Root keeps only its height: the engine owns travel and facing).
 * Then, in the attacker's own frame-0 body frame (forward = hips->toes, right = from the shoulders), for each end
 * effector (hands, elbows, knees, feet, head) it measures forward reach over time. A strike is the effector whose
 * forward reach rises most and fastest; contact = the frame of peak reach. The path into contact gives the
 * trajectory: STRAIGHT (mostly forward), HOOK (big lateral sweep), OVERHAND (comes down from above the shoulder),
 * UPPERCUT (rises into contact), SPINNING (body yaw turns > 150 deg). A clip whose hips/head go BACKWARD with no
 * forward effector peak is a receiver (VIC).
 *
 * usage: node fk_strikes.cjs <skeleton.glb> <clipsDir> <candidates.json> <out.json>
 */
'use strict';
const fs = require('fs'), path = require('path');
// the vendored r128 UMD build: load through an explicit CommonJS wrapper (the repo's package.json is ESM, so require()
// hands back an empty namespace)
const THREE = (() => { const m = { exports: {} }; new Function('exports', 'module', 'define', fs.readFileSync(path.join(__dirname, '..', '..', 'assets', 'vendor', 'three.min.js'), 'utf8'))(m.exports, m, undefined); return m.exports; })();

const [glbPath, clipsDir, candPath, outPath] = process.argv.slice(2);

function fnv64(s){ let h = 0xcbf29ce484222325n; for (const c of Buffer.from(s)){ h ^= BigInt(c); h = (h * 0x100000001b3n) & 0xffffffffffffffffn; } return h.toString(16).toUpperCase().padStart(16, '0'); }

// ---- skeleton from the GLB JSON chunk (no mesh decode needed) ----
const buf = fs.readFileSync(glbPath); const jl = buf.readUInt32LE(12); const J = JSON.parse(buf.slice(20, 20 + jl).toString());
const nodes = J.nodes; const parentOf = {}; nodes.forEach((n, i) => (n.children || []).forEach(c => { parentOf[c] = i; }));
const rootIdx = nodes.findIndex(n => n.name === 'J_Root');
const bones = {}; const byHash = {};
(function build(i, parentBone){
  const n = nodes[i]; const b = new THREE.Bone(); b.name = n.name || ('n' + i);
  if (n.translation) b.position.fromArray(n.translation); if (n.rotation) b.quaternion.fromArray(n.rotation); if (n.scale) b.scale.fromArray(n.scale);
  b.userData.restP = b.position.clone(); b.userData.restQ = b.quaternion.clone();
  if (parentBone) parentBone.add(b); bones[b.name] = b; byHash[fnv64(b.name)] = b;
  (n.children || []).forEach(c => build(c, b));
})(rootIdx, null);
const ROOT = bones.J_Root; const SCENE = new THREE.Object3D(); SCENE.add(ROOT);
const SKIP = /^(J_Opponent|J_Dock|J_anim_origin|J_Cam)/;

const EFF = { handL: 'J_Wrist_L', handR: 'J_Wrist_R', elbowL: 'J_Elbow_L', elbowR: 'J_Elbow_R', kneeL: 'J_Knee_L', kneeR: 'J_Knee_R',
              footL: 'J_Foot_L', footR: 'J_Foot_R', head: 'J_Head' };
const v = () => new THREE.Vector3();

function resetRest(){ for (const k in bones){ const b = bones[k]; b.position.copy(b.userData.restP); b.quaternion.copy(b.userData.restQ); } }

function analyse(doc){
  const OPP = fnv64('J_Opponent'); let opp = null;
  for (const t of doc.bones){ if (String(t.hash).toUpperCase() === OPP && t.t && t.t.length) opp = t.t; }
  const tracks = []; for (const t of doc.bones){ const b = byHash[String(t.hash).toUpperCase()]; if (!b || SKIP.test(b.name)) continue; tracks.push({ b, q: t.q, t: t.t, root: b.name === 'J_Root' }); }
  if (tracks.length < 12) return { err: 'few tracks ' + tracks.length };
  const F = doc.frames, fps = doc.fps || 60, step = Math.max(1, Math.round(fps / 30));
  const series = []; const q = new THREE.Quaternion();
  for (let f = 0; f < F; f += step){
    resetRest();
    for (const T of tracks){ const qq = T.q[Math.min(f, T.q.length - 1)]; if (qq) T.b.quaternion.set(qq[1], -qq[2], -qq[3], qq[0]);
      if (T.t && T.t.length){ const tt = T.t[Math.min(f, T.t.length - 1)]; if (tt){ let x = tt[0] * 0.01, y = -tt[1] * 0.01, z = -tt[2] * 0.01;
        T.b.position.set(T.b.userData.restP.x + x, T.b.userData.restP.y + y, T.b.userData.restP.z + z); } } }
    SCENE.updateMatrixWorld(true);
    const row = { t: f / fps }; for (const k in EFF){ const b = bones[EFF[k]]; if (b) row[k] = b.getWorldPosition(v()); }
    row.hips = bones.J_Hips.getWorldPosition(v()); row.sL = bones.J_Shoulder_L.getWorldPosition(v()); row.sR = bones.J_Shoulder_R.getWorldPosition(v());
    row.toeL = (bones.J_Toe_L || bones.J_Foot_L).getWorldPosition(v()); row.toeR = (bones.J_Toe_R || bones.J_Foot_R).getWorldPosition(v());
    row.legL = bones.J_Leg_L.getWorldPosition(v()); row.legR = bones.J_Leg_R.getWorldPosition(v());
    if (opp){ const o = opp[Math.min(f, opp.length - 1)] || opp[0]; row.opp = new THREE.Vector3(o[0] * 0.01, -o[1] * 0.01, -o[2] * 0.01); }
    series.push(row);
  }
  // body frame from frame 0: up = +Y; forward = hips -> mid-toes on XZ; right = from the shoulders (L->R) on XZ, re-orthogonalised
  const s0 = series[0]; const up = new THREE.Vector3(0, 1, 0);
  const midToe = s0.toeL.clone().add(s0.toeR).multiplyScalar(0.5); let fwd = midToe.sub(s0.hips); fwd.y = 0;
  const hasOpp = !!(s0.opp && Math.hypot(s0.opp.x - s0.hips.x, s0.opp.z - s0.hips.z) > 0.3);
  if (hasOpp){ fwd = s0.opp.clone().sub(s0.hips); fwd.y = 0; }
  let rgt = s0.sR.clone().sub(s0.sL); rgt.y = 0;
  if (fwd.length() < 0.02 && rgt.length() > 0.02){ fwd = new THREE.Vector3().crossVectors(up, rgt.clone().normalize()); }
  fwd.normalize(); rgt = rgt.sub(fwd.clone().multiplyScalar(rgt.dot(fwd))); if (rgt.length() < 1e-3) rgt = new THREE.Vector3().crossVectors(fwd, up); rgt.normalize();
  // shoulder-derived right must agree with forward x up (a body facing fwd has its right shoulder on fwd x up's side)
  const fu = new THREE.Vector3().crossVectors(fwd, up); if (!hasOpp && fu.dot(rgt) < 0){ fwd.negate(); }
  if (hasOpp && fu.dot(rgt) < 0){ rgt.negate(); }
  const local = (p, ref) => { const d = p.clone().sub(ref); return { f: d.dot(fwd), r: d.dot(rgt), y: p.y }; };
  const yaw = (r) => { const d = r.legR.clone().sub(r.legL); d.y = 0; return Math.atan2(d.dot(fwd), d.dot(rgt)); };
  // hips travel (receiver test) and yaw change (spin test)
  const hipF = series.map(r => local(r.hips, s0.hips).f), headF = series.map(r => local(r.head, s0.hips).f);
  const level = (r) => { const d = r.legR.clone().sub(r.legL); return Math.abs(d.y) < 0.6 * Math.hypot(d.x, d.z); };
  let yawTot = 0, py = yaw(s0); for (const r of series){ if (!level(r)) continue; const y = yaw(r); let d = y - py; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; yawTot += d; py = y; }
  let awayFromOpp = 0; if (hasOpp){ const d0 = Math.hypot(s0.opp.x - s0.hips.x, s0.opp.z - s0.hips.z); let dmax = d0; for (const r of series){ if (r.opp) dmax = Math.max(dmax, Math.hypot(r.opp.x - r.hips.x, r.opp.z - r.hips.z)); } awayFromOpp = dmax - d0; }
  const upright = series.filter(r => r.hips.y > 0.75 && r.head && r.head.y > 1.25).length / series.length;
  const headBack = Math.min(...series.map(r => local(r.head, s0.hips).f)) - local(s0.head, s0.hips).f;
  const res = { upright: +upright.toFixed(2), headBack: +headBack.toFixed(3), hasOpp, awayFromOpp: +awayFromOpp.toFixed(3), frames: F, fps, dur: +(F / fps).toFixed(3), tracks: tracks.length, yawDeg: +(yawTot * 180 / Math.PI).toFixed(0),
    hipsMinY: +Math.min(...series.map(r => r.hips.y)).toFixed(3), hipsMaxY: +Math.max(...series.map(r => r.hips.y)).toFixed(3),
    hipsTravelF: +(hipF[hipF.length - 1] - hipF[0]).toFixed(3), headMinF: +Math.min(...headF).toFixed(3) };
  // effector forward reach relative to the CURRENT hips (so a lunge does not count as a strike on every limb)
  let best = null;
  for (const k in EFF){ if (k === 'head' && !series[0][k]) continue;
    const R = series.map(r => local(r[k], r.hips)); const f0 = R[0].f; let peak = -1e9, pi = 0;
    for (let i = 0; i < R.length; i++){ if (R[i].f > peak){ peak = R[i].f; pi = i; } }
    const gain = peak - f0; let vmax = 0; for (let i = 1; i <= pi; i++){ const dv = (R[i].f - R[i - 1].f) * 30; if (dv > vmax) vmax = dv; }
    let close = 1; if (hasOpp && series[pi].opp){ const P = series[pi][k], O = series[pi].opp; const dh = Math.hypot(P.x - O.x, P.z - O.z); close = dh < 0.9 ? 1 : (dh < 1.4 ? 0.5 : 0.15); }
    const score = gain * Math.min(vmax, 8) * close;
    if (!best || score > best.score) best = { k, gain, vmax, pi, score, R };
  }
  const knockedBack = (res.hipsTravelF < -0.3) || (headBack < -0.35) || (hasOpp && awayFromOpp > 0.4);
  if (knockedBack && (!best || !(hasOpp && best.score > 1.2))){ res.role = 'VIC'; res.best = best ? { k: best.k, gain: +best.gain.toFixed(3) } : null; return res; }
  if (!best || best.gain < 0.18 || best.vmax < 1.2){ res.role = (res.hipsTravelF < -0.15 || res.headMinF < -0.25) ? 'VIC' : 'OTHER'; res.best = best ? { k: best.k, gain: +best.gain.toFixed(3), vmax: +best.vmax.toFixed(2) } : null; return res; }
  // path into contact: from the start of the wind-up (lowest forward reach before the peak) to the peak
  const R = best.R; let wi = 0, wf = 1e9; for (let i = 0; i <= best.pi; i++){ if (R[i].f < wf){ wf = R[i].f; wi = i; } }
  let latMin = 1e9, latMax = -1e9, yMax = -1e9, yAtWind = R[wi].y; for (let i = wi; i <= best.pi; i++){ latMin = Math.min(latMin, R[i].r); latMax = Math.max(latMax, R[i].r); yMax = Math.max(yMax, R[i].y); }
  const c = R[best.pi], lat = latMax - latMin, drop = yMax - c.y, rise = c.y - yAtWind, shoulderY = (s0.sL.y + s0.sR.y) / 2;
  let traj = 'STRAIGHT';
  if (Math.abs(res.yawDeg) > 150) traj = 'SPINNING';
  else if (/hand|elbow/.test(best.k) && yMax > shoulderY + 0.12 && drop > 0.15) traj = 'OVERHAND';
  else if (/hand/.test(best.k) && rise > 0.25 && rise > 0.8 * best.gain) traj = 'UPPERCUT';
  else if (lat > 0.35 && lat > 0.6 * best.gain) traj = 'HOOK';
  const side = /L$/.test(best.k) ? 'L' : (/R$/.test(best.k) ? 'R' : '-');
  const limb = best.k.replace(/[LR]$/, '');
  const ct = series[best.pi].t;
  Object.assign(res, { role: 'ATK', limb, side, traj, contactT: +ct.toFixed(3), reach: +c.f.toFixed(3), gain: +best.gain.toFixed(3), vmax: +best.vmax.toFixed(2),
    contactY: +c.y.toFixed(3), lat: +lat.toFixed(3), win: [ +Math.max(0, ct - 0.5).toFixed(3), +Math.min(res.dur, ct + 0.4).toFixed(3) ] });
  return res;
}

const cands = JSON.parse(fs.readFileSync(candPath, 'utf8'));
const out = []; let n = 0;
for (const c of cands){
  for (const h of c.hashes){
    const p = path.join(clipsDir, h + '.json'); if (!fs.existsSync(p)) continue;
    let doc; try { doc = JSON.parse(fs.readFileSync(p, 'utf8')); } catch (e){ continue; }
    let r; try { r = analyse(doc); } catch (e){ r = { err: String(e.message).slice(0, 80) }; }
    out.push(Object.assign({ hash: h, move: c.name, cat: c.cat, motion_id: c.motion_id, wrestlers: c.wrestlers }, r)); n++;
    if (n % 100 === 0) process.stderr.write(n + ' ');
  }
}
fs.writeFileSync(outPath, JSON.stringify(out));
const roles = {}; out.forEach(r => { roles[r.role || 'err'] = (roles[r.role || 'err'] || 0) + 1; });
const keys = {}; out.filter(r => r.role === 'ATK').forEach(r => { const k = r.limb + (r.side !== '-' ? '_' + r.side : '') + '|' + r.traj; keys[k] = (keys[k] || 0) + 1; });
console.log('\nclips', out.length, 'roles', JSON.stringify(roles));
console.log(Object.entries(keys).sort((a, b) => b[1] - a[1]).map(([k, n]) => k + ' ' + n).join('\n'));
