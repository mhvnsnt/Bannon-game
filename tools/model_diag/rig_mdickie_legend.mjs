// rig_mdickie_legend.mjs — turn the static MDICKIE LEGEND mesh (one node, 80 rigid pieces, T-pose, no bones)
// into a skinned body on the 22-joint template skeleton the *_rigged.glb bodies use (bare Mixamo names,
// RONIN_rigged's joint rotations), so the engine's clips and retarget drive it like RONIN.
// What it does, all read off the file (tools/model_diag piece sheet, 2026-12-14):
//  - keeps one variant per slot: pelvis 0, torso 7, thighs 1+6 / 74+79, shins 2+5 / 75+78, feet 3 / 76,
//    upper arms 23 / 8, forearms 24+37 / 9+22, fists 36 / 21, neck 38, head 39, hair 41. The other 57 pieces
//    are stacked alternates (a second torso, duplicate feet, open-hand palms and fingers, 9 more heads,
//    17 more hair styles, hats, glasses, horns) that were all drawn at once.
//  - lowers the T-pose arms to the template's bind direction (upper arm 7 deg out from straight down,
//    forearm 2 deg), rotating each piece and its normals about the shoulder and elbow.
//  - weights each piece rigidly (1.0) to one joint, like MDickie's own rigid-limb bodies.
// The source file stays untouched; output is mdickie_legend_rigged.glb beside it.
// Usage: node tools/model_diag/rig_mdickie_legend.mjs <in.glb> <out.glb>
import { NodeIO } from '/opt/node22/lib/node_modules/@gltf-transform/cli/node_modules/@gltf-transform/core/dist/index.js';
import { ALL_EXTENSIONS } from '/opt/node22/lib/node_modules/@gltf-transform/cli/node_modules/@gltf-transform/extensions/dist/index.js';
import { MeshoptDecoder } from '/opt/node22/lib/node_modules/@gltf-transform/cli/node_modules/meshoptimizer/index.js';
await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
const [IN, OUT] = process.argv.slice(2);
const doc = await io.read(IN), root = doc.getRoot(), buf = root.listBuffers()[0];
const meshNode = root.listNodes().find(n => n.getMesh()), mesh = meshNode.getMesh();
const prims = mesh.listPrimitives();

// ── quaternion / matrix helpers ──
const qmul = (a, b) => [a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1], a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0], a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3], a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]];
const qinv = q => [-q[0], -q[1], -q[2], q[3]];
const qrot = (q, v) => { const p = qmul(qmul(q, [v[0], v[1], v[2], 0]), qinv(q)); return [p[0], p[1], p[2]]; };
const norm = q => { const l = Math.hypot(...q); return q.map(x => x / l); };

// ── template skeleton: RONIN_rigged's names, parents and local rotations ──
const J = [
  ['Hips', null, [0,0,0,1]], ['Spine', 'Hips', [0,0,0,1]], ['Spine1', 'Spine', [0,0,0,1]], ['Spine2', 'Spine1', [0,0,0,1]],
  ['Neck', 'Spine2', [0,0,0,1]], ['Head', 'Neck', [0,0,0,1]],
  ['LeftShoulder', 'Spine2', [-0.5,-0.5,-0.5,0.5]], ['LeftArm', 'LeftShoulder', [-0.496,-0.496,0.438,0.562]],
  ['LeftForeArm', 'LeftArm', [-0.004,-0.045,0.045,0.998]], ['LeftHand', 'LeftForeArm', [0,-0.017,0.017,1]],
  ['RightShoulder', 'Spine2', [-0.5,0.5,0.5,0.5]], ['RightArm', 'RightShoulder', [-0.496,0.496,-0.438,0.562]],
  ['RightForeArm', 'RightArm', [-0.004,0.045,-0.045,0.998]], ['RightHand', 'RightForeArm', [0,0.017,-0.017,1]],
  ['LeftUpLeg', 'Hips', [-1,-0.004,-0.004,0]], ['LeftLeg', 'LeftUpLeg', [0,0.003,-0.003,1]],
  ['LeftFoot', 'LeftLeg', [-0.433,-0.009,0.003,0.901]], ['LeftToeBase', 'LeftFoot', [-0.272,0,0,0.962]],
  ['RightUpLeg', 'Hips', [-1,0.004,0.004,0]], ['RightLeg', 'RightUpLeg', [0,-0.003,0.003,1]],
  ['RightFoot', 'RightLeg', [-0.433,0.009,-0.003,0.901]], ['RightToeBase', 'RightFoot', [-0.272,0,0,0.962]],
].map(([n, p, q]) => ({ n, p, q: norm(q) }));
const byName = Object.fromEntries(J.map(j => [j.n, j]));

// ── joint world positions, measured on this mesh (model units, +Y up, faces +Z, left = +X) ──
const SH = [50, 512], EL_D = 105, WR_D = 107;               // shoulder pivot; upper-arm and forearm lengths
const A1 = 7 * Math.PI / 180, A2 = 2 * Math.PI / 180;        // template bind: upper arm 7 deg out, forearm 2 deg
const elb = s => [s * (SH[0] + EL_D * Math.sin(A1)), SH[1] - EL_D * Math.cos(A1), 0];
const wri = s => { const e = elb(s); return [e[0] + s * WR_D * Math.sin(A2), e[1] - WR_D * Math.cos(A2), 0]; };
const W = {
  Hips: [0,335,0], Spine: [0,372,0], Spine1: [0,420,0], Spine2: [0,470,0], Neck: [0,535,0], Head: [0,570,0],
  LeftShoulder: [10,512,0], LeftArm: [SH[0],SH[1],0], LeftForeArm: elb(1), LeftHand: wri(1),
  RightShoulder: [-10,512,0], RightArm: [-SH[0],SH[1],0], RightForeArm: elb(-1), RightHand: wri(-1),
  LeftUpLeg: [35,335,0], LeftLeg: [35,190,0], LeftFoot: [35,50,0], LeftToeBase: [35,15,45],
  RightUpLeg: [-35,335,0], RightLeg: [-35,190,0], RightFoot: [-35,50,0], RightToeBase: [-35,15,45],
};
// world rotations from the template's locals, then local translations = inv(parent world rot) * (child - parent)
for (const j of J) j.wq = j.p ? qmul(byName[j.p].wq, j.q) : j.q;
const nodes = {};
for (const j of J) {
  const n = doc.createNode(j.n).setRotation(j.q);
  if (j.p) { const d = W[j.n].map((v, i) => v - W[j.p][i]); n.setTranslation(qrot(qinv(byName[j.p].wq), d)); byName[j.p].node.addChild(n); }
  else n.setTranslation(W[j.n]);
  j.node = n; nodes[j.n] = n;
}

// ── piece -> joint, and which pieces get the arm lowering ──
const PIECE = {
  0:'Hips', 7:'Spine1', 1:'LeftUpLeg', 6:'LeftUpLeg', 2:'LeftLeg', 5:'LeftLeg', 3:'LeftFoot',
  74:'RightUpLeg', 79:'RightUpLeg', 75:'RightLeg', 78:'RightLeg', 76:'RightFoot',
  23:'LeftArm', 24:'LeftForeArm', 37:'LeftForeArm', 36:'LeftHand',
  8:'RightArm', 9:'RightForeArm', 22:'RightForeArm', 21:'RightHand',
  38:'Neck', 39:'Head', 41:'Head',
};
const ARM = { 23:[1,0], 24:[1,1], 37:[1,1], 36:[1,1], 8:[-1,0], 9:[-1,1], 22:[-1,1], 21:[-1,1] };   // side, is-forearm
// lower one arm point: T-pose (along +-X at y 512) -> hanging. Upper-arm pieces rotate about the shoulder by
// (90 - 7) deg; forearm pieces also about the shoulder, then about the new elbow by the 7 -> 2 deg difference.
function rotZ(p, c, a) { const x = p[0] - c[0], y = p[1] - c[1]; return [c[0] + x * Math.cos(a) - y * Math.sin(a), c[1] + x * Math.sin(a) + y * Math.cos(a), p[2]]; }
function lower(p, side, fore, isNormal) {
  const a1 = -side * (Math.PI / 2 - A1), a2 = side * (A1 - A2);
  const c1 = isNormal ? [0, 0] : [side * SH[0], SH[1]]; let q = rotZ(p, c1, a1);
  if (fore) { const c2 = isNormal ? [0, 0] : elb(side); q = rotZ(q, c2, a2); }
  return q;
}

const jointList = J.map(j => j.node), jIndex = Object.fromEntries(J.map((j, i) => [j.n, i]));
let kept = 0, dropped = 0;
prims.forEach((p, i) => {
  if (!(i in PIECE)) { mesh.removePrimitive(p); p.dispose(); dropped++; return; }
  const pos = p.getAttribute('POSITION'), nor = p.getAttribute('NORMAL'), n = pos.getCount();
  if (i in ARM) { const [side, fore] = ARM[i], v = [];
    for (let k = 0; k < n; k++) { pos.getElement(k, v); pos.setElement(k, lower(v, side, fore, false));
      if (nor) { nor.getElement(k, v); nor.setElement(k, lower(v, side, fore, true)); } } }
  const jt = new Uint16Array(n * 4), wt = new Float32Array(n * 4), ji = jIndex[PIECE[i]];
  for (let k = 0; k < n; k++) { jt[k * 4] = ji; wt[k * 4] = 1; }
  p.setAttribute('JOINTS_0', doc.createAccessor().setType('VEC4').setArray(jt).setBuffer(buf));
  p.setAttribute('WEIGHTS_0', doc.createAccessor().setType('VEC4').setArray(wt).setBuffer(buf));
  kept++;
});
// pieces that only the dropped primitives used (unused accessors / materials) are pruned below

// inverse bind matrices: joint world = T(W) * R(wq); inverse = R(wq)^-1 * T(-W)
const ibm = new Float32Array(J.length * 16);
J.forEach((j, i) => {
  const q = qinv(j.wq), t = qrot(q, W[j.n].map(v => -v)), [x, y, z, w] = q;
  const m = [1-2*(y*y+z*z), 2*(x*y+z*w), 2*(x*z-y*w), 0, 2*(x*y-z*w), 1-2*(x*x+z*z), 2*(y*z+x*w), 0, 2*(x*z+y*w), 2*(y*z-x*w), 1-2*(x*x+y*y), 0, t[0], t[1], t[2], 1];
  ibm.set(m, i * 16);
});
const skin = doc.createSkin('LegendSkin').setSkeleton(nodes.Hips).setInverseBindMatrices(doc.createAccessor().setType('MAT4').setArray(ibm).setBuffer(buf));
jointList.forEach(n => skin.addJoint(n));
const arm = doc.createNode('Armature').addChild(nodes.Hips);
meshNode.setSkin(skin).setName('MDICKIE_LEGEND');
const scene = root.listScenes()[0]; scene.addChild(arm);
// drop what nothing references any more
for (const a of root.listAccessors()) if (a.listParents().length <= 1) a.dispose();
for (const m of root.listMaterials()) if (m.listParents().length <= 1) m.dispose();
await io.write(OUT, doc);
console.log('kept', kept, 'pieces, dropped', dropped, 'alternates; joints', J.length, '->', OUT);
