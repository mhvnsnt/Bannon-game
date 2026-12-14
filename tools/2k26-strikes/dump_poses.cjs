// Dump world joint positions of chosen clips at 6 times across the strike window (same FK + conversion as fk_strikes.cjs).
'use strict'; const fs = require('fs'), path = require('path');
const THREE = (() => { const m = { exports: {} }; new Function('exports', 'module', 'define', fs.readFileSync(path.join(__dirname, '..', '..', 'assets', 'vendor', 'three.min.js'), 'utf8'))(m.exports, m, undefined); return m.exports; })();
const [glbPath, clipsDir, pickPath, outPath] = process.argv.slice(2);
function fnv64(s){ let h = 0xcbf29ce484222325n; for (const c of Buffer.from(s)){ h ^= BigInt(c); h = (h * 0x100000001b3n) & 0xffffffffffffffffn; } return h.toString(16).toUpperCase().padStart(16, '0'); }
const buf = fs.readFileSync(glbPath); const jl = buf.readUInt32LE(12); const J = JSON.parse(buf.slice(20, 20 + jl).toString()); const nodes = J.nodes;
const bones = {}, byHash = {}; (function build(i, p){ const n = nodes[i]; const b = new THREE.Bone(); b.name = n.name; if (n.translation) b.position.fromArray(n.translation); if (n.rotation) b.quaternion.fromArray(n.rotation);
  b.userData.rp = b.position.clone(); b.userData.rq = b.quaternion.clone(); if (p) p.add(b); bones[b.name] = b; byHash[fnv64(b.name)] = b; (n.children || []).forEach(c => build(c, b)); })(nodes.findIndex(n => n.name === 'J_Root'), null);
const S = new THREE.Object3D(); S.add(bones.J_Root);
const SEG = [['J_Hips','J_Spine1'],['J_Spine1','J_Chest'],['J_Chest','J_Neck'],['J_Neck','J_Head'],['J_Chest','J_Shoulder_L'],['J_Shoulder_L','J_Elbow_L'],['J_Elbow_L','J_Wrist_L'],['J_Chest','J_Shoulder_R'],['J_Shoulder_R','J_Elbow_R'],['J_Elbow_R','J_Wrist_R'],['J_Hips','J_Leg_L'],['J_Leg_L','J_Knee_L'],['J_Knee_L','J_Foot_L'],['J_Foot_L','J_Toe_L'],['J_Hips','J_Leg_R'],['J_Leg_R','J_Knee_R'],['J_Knee_R','J_Foot_R'],['J_Foot_R','J_Toe_R']];
const picks = JSON.parse(fs.readFileSync(pickPath, 'utf8')); const out = [];
for (const p of picks){ const doc = JSON.parse(fs.readFileSync(path.join(clipsDir, p.hash + '.json'), 'utf8')); const tr = doc.bones.map(t => ({ b: byHash[String(t.hash).toUpperCase()], t })).filter(x => x.b && !/^(J_Opponent|J_Dock|J_anim_origin|J_Cam)/.test(x.b.name));
  const fps = doc.fps || 60; const times = [0, 0.2, 0.4, 0.6, 0.8, 1].map(u => p.win[0] + u * (p.win[1] - p.win[0])); const frames = [];
  for (const tm of times){ const f = Math.min(doc.frames - 1, Math.round(tm * fps)); for (const k in bones){ bones[k].position.copy(bones[k].userData.rp); bones[k].quaternion.copy(bones[k].userData.rq); }
    for (const x of tr){ const q = x.t.q[Math.min(f, x.t.q.length - 1)]; if (q) x.b.quaternion.set(q[1], -q[2], -q[3], q[0]); if (x.t.t && x.t.t.length){ const t = x.t.t[Math.min(f, x.t.t.length - 1)]; if (t) x.b.position.set(x.b.userData.rp.x + t[0] * 0.01, x.b.userData.rp.y - t[1] * 0.01, x.b.userData.rp.z - t[2] * 0.01); } }
    S.updateMatrixWorld(true); const P = {}; for (const [a, b] of SEG){ for (const n of [a, b]) if (!P[n] && bones[n]) P[n] = bones[n].getWorldPosition(new THREE.Vector3()).toArray().map(v => +v.toFixed(3)); }
    frames.push({ t: +tm.toFixed(2), P }); }
  out.push(Object.assign({}, p, { frames, seg: SEG })); }
fs.writeFileSync(outPath, JSON.stringify(out)); console.log('dumped', out.length);
