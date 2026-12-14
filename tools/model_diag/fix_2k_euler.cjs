#!/usr/bin/env node
/* fix_2k_euler.cjs — REPAIR A 2K SKELETON THAT WAS CONVERTED WITH THE WRONG EULER ORDER.
 *
 *   node tools/model_diag/fix_2k_euler.cjs <in.glb> [out.glb]      repair (default: in place)
 *   node tools/model_diag/fix_2k_euler.cjs --check <glb...>          classify only, write nothing
 *   node tools/model_diag/fix_2k_euler.cjs --sweep <dir>             classify every .glb under dir
 *
 * THE DEFECT (PR #264, docs/2k-skinning/DIAGNOSIS.md): tools/mcd2glb read every bone's rest Euler
 * angles as XYZ (R = Rx*Ry*Rz) when 2K stores them ZYX (R = Rz*Ry*Rx). Every 2K skeleton it wrote is
 * folded through the hips: on Cody Rhodes' 2K26 attire the head joint sat at 0.40 m, BELOW the hips
 * at 1.09 m, and the feet at 2.07 m, ABOVE the head, while the mesh stood upright from 0 to 1.98 m.
 * The inverse bind matrices were built from the same wrong matrices, so J x IBM = identity and the
 * BIND POSE RENDERS PERFECTLY. The defect only exists in motion: rotate a knee and the mesh swings
 * around a pivot at chest height. That is why every gate that looked at a bind render passed it.
 *
 * THE REPAIR NEEDS NO SOURCE FILE. A wrong local rotation q_old = Rx(a)Ry(b)Rz(c) still carries the
 * three angles; decompose it as an 'XYZ' Euler and rebuild it as 'ZYX'. The decomposition is not
 * unique — (a,b,c) and (a+pi, pi-b, c+pi) give the same q_old — but both give the SAME Rz(c)Ry(b)Rx(a),
 * because Rz(pi)Ry(pi-b)Rx(pi) = Ry(b) = Rx(pi)Ry(pi-b)Rz(pi). MEASURED, not argued: applied to the
 * pre-fix Cody GLB it reproduces the fixed converter's output on 175 of 175 joints with a worst
 * difference of 0.000 degrees.
 * Then the inverse bind matrices are rebuilt as inverse(world) from the repaired joints, so the bind
 * pose still renders byte-for-byte the same body (J x IBM = identity again), and the mesh, UVs,
 * normals and skin weights are not touched at all.
 *
 * IT ONLY REPAIRS WHAT IT HAS MEASURED BROKEN. A file is repaired only when (1) its skeleton is
 * currently inverted — head joint below the hips joint, feet above them — AND (2) the repaired
 * skeleton stands upright inside the file's own mesh. A correct file (PR #264's re-conversions, any
 * non-2K rig) is left alone, and a repair that does not stand up is refused, not written. This is a
 * one-way repair of a known converter defect, never a heuristic "fix" applied to whatever it finds.
 */
'use strict';
const fs = require('fs');
const path = require('path');

// ── minimal GLB I/O (plain GLBs; meshopt/draco-compressed files are reported, not touched) ────
function readGlb(file){
  const buf = fs.readFileSync(file);
  if (buf.readUInt32LE(0) !== 0x46546c67) throw new Error('not a GLB');
  let off = 12, json = null, bin = null;
  while (off < buf.length){
    const len = buf.readUInt32LE(off), type = buf.readUInt32LE(off + 4);
    const chunk = buf.subarray(off + 8, off + 8 + len);
    if (type === 0x4e4f534a) json = JSON.parse(chunk.toString('utf8'));
    else if (type === 0x004e4942) bin = Buffer.from(chunk);
    off += 8 + len;
  }
  return { json, bin };
}
function writeGlb(file, json, bin){
  let js = Buffer.from(JSON.stringify(json), 'utf8');
  const jpad = (4 - (js.length % 4)) % 4; js = Buffer.concat([js, Buffer.alloc(jpad, 0x20)]);
  const parts = [js];
  let total = 12 + 8 + js.length;
  let bpad = 0;
  if (bin){ bpad = (4 - (bin.length % 4)) % 4; total += 8 + bin.length + bpad; }
  const head = Buffer.alloc(12); head.writeUInt32LE(0x46546c67, 0); head.writeUInt32LE(2, 4); head.writeUInt32LE(total, 8);
  const jh = Buffer.alloc(8); jh.writeUInt32LE(js.length, 0); jh.writeUInt32LE(0x4e4f534a, 4);
  const out = [head, jh, js];
  if (bin){ const bh = Buffer.alloc(8); bh.writeUInt32LE(bin.length + bpad, 0); bh.writeUInt32LE(0x004e4942, 4); out.push(bh, bin, Buffer.alloc(bpad, 0)); }
  fs.writeFileSync(file, Buffer.concat(out));
}

// ── math (column-major 4x4, quaternions [x,y,z,w]) ─────────────────────────────────────────────
function qToM(q, t, s){
  const [x,y,z,w] = q; const xx=x*x, yy=y*y, zz=z*z, xy=x*y, xz=x*z, yz=y*z, wx=w*x, wy=w*y, wz=w*z;
  s = s || [1,1,1]; t = t || [0,0,0];
  return [(1-2*(yy+zz))*s[0], (2*(xy+wz))*s[0], (2*(xz-wy))*s[0], 0,
          (2*(xy-wz))*s[1], (1-2*(xx+zz))*s[1], (2*(yz+wx))*s[1], 0,
          (2*(xz+wy))*s[2], (2*(yz-wx))*s[2], (1-2*(xx+yy))*s[2], 0,
          t[0], t[1], t[2], 1];
}
function mul(a, b){ const o = new Array(16).fill(0);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++){ let v = 0; for (let k = 0; k < 4; k++) v += a[k*4+r]*b[c*4+k]; o[c*4+r] = v; } return o; }
function inv(m){ // general 4x4 inverse
  const a = m, o = new Array(16);
  const b00=a[0]*a[5]-a[1]*a[4], b01=a[0]*a[6]-a[2]*a[4], b02=a[0]*a[7]-a[3]*a[4], b03=a[1]*a[6]-a[2]*a[5];
  const b04=a[1]*a[7]-a[3]*a[5], b05=a[2]*a[7]-a[3]*a[6], b06=a[8]*a[13]-a[9]*a[12], b07=a[8]*a[14]-a[10]*a[12];
  const b08=a[8]*a[15]-a[11]*a[12], b09=a[9]*a[14]-a[10]*a[13], b10=a[9]*a[15]-a[11]*a[13], b11=a[10]*a[15]-a[11]*a[14];
  const det = b00*b11-b01*b10+b02*b09+b03*b08-b04*b07+b05*b06; if (!det) return null; const d = 1/det;
  o[0]=(a[5]*b11-a[6]*b10+a[7]*b09)*d; o[1]=(a[2]*b10-a[1]*b11-a[3]*b09)*d; o[2]=(a[13]*b05-a[14]*b04+a[15]*b03)*d; o[3]=(a[10]*b04-a[9]*b05-a[11]*b03)*d;
  o[4]=(a[6]*b08-a[4]*b11-a[7]*b07)*d; o[5]=(a[0]*b11-a[2]*b08+a[3]*b07)*d; o[6]=(a[14]*b02-a[12]*b05-a[15]*b01)*d; o[7]=(a[8]*b05-a[10]*b02+a[11]*b01)*d;
  o[8]=(a[4]*b10-a[5]*b08+a[7]*b06)*d; o[9]=(a[1]*b08-a[0]*b10-a[3]*b06)*d; o[10]=(a[12]*b04-a[13]*b02+a[15]*b00)*d; o[11]=(a[9]*b02-a[8]*b04-a[11]*b00)*d;
  o[12]=(a[5]*b07-a[4]*b09-a[6]*b06)*d; o[13]=(a[0]*b09-a[1]*b07+a[2]*b06)*d; o[14]=(a[13]*b01-a[12]*b03-a[14]*b00)*d; o[15]=(a[8]*b03-a[9]*b01+a[10]*b00)*d;
  return o;
}
function nodeM(n){ return n.matrix ? n.matrix.slice() : qToM(n.rotation || [0,0,0,1], n.translation, n.scale); }
// Euler decomposition, matching three.js Euler.setFromRotationMatrix for order 'XYZ'
function eulerXYZ(q){
  const m = qToM(q); const m11=m[0], m12=m[4], m13=m[8], m22=m[5], m23=m[9], m32=m[6], m33=m[10];
  const y = Math.asin(Math.max(-1, Math.min(1, m13)));
  let x, z;
  if (Math.abs(m13) < 0.9999999){ x = Math.atan2(-m23, m33); z = Math.atan2(-m12, m11); }
  else { x = Math.atan2(m32, m22); z = 0; }
  return [x, y, z];
}
// quaternion from Euler (a about X, b about Y, c about Z) composed as R = Rz(c) Ry(b) Rx(a) — three.js order 'ZYX'
function quatZYX(a, b, c){
  const c1=Math.cos(a/2), c2=Math.cos(b/2), c3=Math.cos(c/2), s1=Math.sin(a/2), s2=Math.sin(b/2), s3=Math.sin(c/2);
  return [s1*c2*c3 - c1*s2*s3, c1*s2*c3 + s1*c2*s3, c1*c2*s3 - s1*s2*c3, c1*c2*c3 + s1*s2*s3];
}

// ── the measurement ───────────────────────────────────────────────────────────────────────────
function worldOf(G){
  const parent = new Array(G.nodes.length).fill(-1);
  G.nodes.forEach((n, i) => (n.children || []).forEach(c => parent[c] = i));
  const W = new Array(G.nodes.length);
  const get = i => W[i] || (W[i] = parent[i] < 0 ? nodeM(G.nodes[i]) : mul(get(parent[i]), nodeM(G.nodes[i])));
  G.nodes.forEach((_, i) => get(i));
  return W;
}
const Y = m => m[13];
function stance(G, W){
  const by = {}; G.nodes.forEach((n, i) => { if (n.name) by[n.name] = i; });
  const need = ['J_Hips', 'J_Head', 'J_Foot_L', 'J_Foot_R'];
  if (!need.every(k => by[k] !== undefined)) return null;
  const head = Y(W[by.J_Head]), hips = Y(W[by.J_Hips]), foot = Math.max(Y(W[by.J_Foot_L]), Y(W[by.J_Foot_R]));
  return { head: +head.toFixed(3), hips: +hips.toFixed(3), foot: +foot.toFixed(3),
           upright: head > hips && hips > foot, inverted: head < hips && foot > hips };
}
function meshY(G){
  let lo = Infinity, hi = -Infinity;
  (G.meshes || []).forEach(m => m.primitives.forEach(p => { const a = G.accessors[p.attributes.POSITION]; if (a && a.min){ lo = Math.min(lo, a.min[1]); hi = Math.max(hi, a.max[1]); } }));
  return [lo, hi];
}

function classify(file){
  let g; try { g = readGlb(file); } catch (e) { return { file, verdict: 'UNREADABLE', why: e.message }; }
  const G = g.json;
  if ((G.extensionsUsed || []).some(e => /meshopt|draco/i.test(e))) return { file, verdict: 'COMPRESSED', why: 'meshopt/draco — decompress first' };
  if (!G.skins || !G.skins.length) return { file, verdict: 'NO_SKIN' };
  const W = worldOf(G);
  const st = stance(G, W);
  if (!st) return { file, verdict: 'NOT_2K', why: 'no J_Hips/J_Head/J_Foot joints' };
  if (st.upright) return { file, verdict: 'UPRIGHT', stance: st };
  if (!st.inverted) return { file, verdict: 'ODD', stance: st, why: 'neither upright nor the known inversion' };
  return { file, verdict: 'INVERTED', stance: st, g };
}

function repair(file, out){
  const c = classify(file);
  if (c.verdict !== 'INVERTED'){ delete c.g; return c; }
  const { json: G, bin } = c.g;
  const joints = new Set(); G.skins.forEach(s => s.joints.forEach(j => joints.add(j)));
  // 1. rebuild every joint's local rotation XYZ -> ZYX (only joints; non-joint nodes keep theirs)
  let changed = 0;
  for (const j of joints){
    const n = G.nodes[j]; if (n.matrix) return Object.assign(c, { verdict: 'REFUSED', why: 'joint ' + n.name + ' uses a matrix, not TRS', g: undefined });
    const q = n.rotation || [0,0,0,1];
    const [a, b, cz] = eulerXYZ(q);
    const qn = quatZYX(a, b, cz);
    const d = Math.abs(qn[0]*q[0] + qn[1]*q[1] + qn[2]*q[2] + qn[3]*q[3]);
    if (d < 0.9999999) changed++;
    n.rotation = qn.map(v => +v.toFixed(9));
  }
  const W = worldOf(G);
  const st = stance(G, W);
  const [mlo, mhi] = meshY(G);
  const inside = st && st.head <= mhi + 0.05 && st.foot >= mlo - 0.05;
  if (!st || !st.upright || !inside){
    return { file, verdict: 'REFUSED', why: 'repaired skeleton does not stand up inside the mesh', before: c.stance, after: st, mesh: [mlo, mhi] };
  }
  // 2. rebuild inverse bind matrices = inverse(world) so the bind pose is unchanged
  let maxDev = 0;
  for (const s of G.skins){
    if (s.inverseBindMatrices === undefined) continue;
    const a = G.accessors[s.inverseBindMatrices], bv = G.bufferViews[a.bufferView];
    if (a.componentType !== 5126 || a.type !== 'MAT4' || (bv.byteStride && bv.byteStride !== 64))
      return { file, verdict: 'REFUSED', why: 'IBM accessor is not tightly packed float32 MAT4' };
    const base = (bv.byteOffset || 0) + (a.byteOffset || 0);
    s.joints.forEach((j, k) => {
      const m = inv(W[j]);
      for (let q = 0; q < 16; q++) bin.writeFloatLE(m[q], base + k*64 + q*4);
      const M = mul(W[j], m); for (let q = 0; q < 16; q++) maxDev = Math.max(maxDev, Math.abs(M[q] - (q % 5 === 0 ? 1 : 0)));
    });
  }
  if (maxDev > 1e-3) return { file, verdict: 'REFUSED', why: 'J x IBM is not identity after the rebuild (' + maxDev + ')' };
  G.asset = G.asset || {}; G.asset.extras = Object.assign({}, G.asset.extras, { bannon_2k_euler_fix: 'XYZ->ZYX joint rest rotations repaired by tools/model_diag/fix_2k_euler.cjs; IBMs rebuilt as inverse(world)' });
  writeGlb(out || file, G, bin);
  // 3. re-read what was written and measure again — never trust the write
  const v = classify(out || file);
  return { file, verdict: v.verdict === 'UPRIGHT' ? 'REPAIRED' : 'WRITE_FAILED', before: c.stance, after: v.stance, jointsChanged: changed, jxibmMaxDev: +maxDev.toExponential(2) };
}

function walk(dir, out){ for (const e of fs.readdirSync(dir, { withFileTypes: true })){
  const p = path.join(dir, e.name); if (e.isDirectory()) walk(p, out); else if (e.name.toLowerCase().endsWith('.glb')) out.push(p); } return out; }

const args = process.argv.slice(2);
if (!args.length){ console.error('usage: fix_2k_euler.cjs <in.glb> [out.glb] | --check <glb...> | --sweep <dir> [--apply]'); process.exit(2); }
if (args[0] === '--check' || args[0] === '--sweep'){
  const files = args[0] === '--sweep' ? walk(args[1], []) : args.slice(1);
  const apply = args.includes('--apply');
  const tally = {};
  for (const f of files){
    const r = apply ? repair(f) : classify(f); delete r.g;
    tally[r.verdict] = (tally[r.verdict] || 0) + 1;
    console.log(r.verdict.padEnd(12), path.relative(process.cwd(), f), r.stance ? JSON.stringify(r.stance) : '', r.before ? 'before ' + JSON.stringify(r.before) + ' after ' + JSON.stringify(r.after) : '', r.why || '');
  }
  console.log('\nTALLY', JSON.stringify(tally));
  process.exit(0);
}
const r = repair(args[0], args[1]); delete r.g;
console.log(JSON.stringify(r));
process.exit(/REPAIRED|UPRIGHT|NOT_2K|NO_SKIN/.test(r.verdict) ? 0 : 1);
