'use strict';
/**
 * BANNON CAS part-swap — verified inventory.
 *
 * Everything in this file was read from the GLB files in hand
 * (~/workspace/bannon-list3-work/glb/) on 2026-11-22 by parsing each
 * file's JSON chunk: mesh names, skin joint counts, hair-joint counts,
 * animation/image counts. Nothing here is asserted from memory or from
 * a 2K wiki. Where a value was not measured, it is null, not guessed.
 *
 * Verified models (4):
 *   finn_balor_2019 — finn_balor_2019.glb, 3,551,084 B, 17 meshes,
 *     177 joints, 0 hair joints, 71,927 tris, 0 animations, 0 images.
 *   big_cass — big_cass.glb, 4,040,840 B, 14 meshes, 175 joints,
 *     0 hair joints, 90,344 tris, 0 animations, 0 images.
 *   elias — elias.glb, 3,706,116 B, 19 meshes, 310 joints,
 *     134 hair joints (J_Hair, J_Hair_b, Hair_b00* …), tris unmeasured.
 *   enzo_amore — enzo_amore.glb, 3,580,532 B, 20 meshes, 462 joints,
 *     287 hair joints (J_Hair, J_Hair_b, Hair_b00* …), tris unmeasured.
 * All four share the same core skeleton (J_ + H_ joints) and carry only
 * JOINTS_0 / WEIGHTS_0 (max 4 influences per vertex).
 *
 * Meshes that do NOT exist on any of the four (so parts in these
 * categories can never be satisfied from inventory in hand):
 *   tattoos            — no M_Tattoo mesh on any model.
 *   masks              — no M_Mask mesh on any model.
 *   face paint         — no M_FacePaint mesh on any model.
 *   eyebrows           — no separable M_Eyebrow mesh on any model.
 * BEARD — CORRECTED 2026-11-22 (reconciled): beard geometry IS present
 * on all 4 models. There is no mesh NAMED M_Beard / M_FacialHair — the
 * beard lives in (a) M_Combinations, a front-face chin-to-brow overlay
 * mesh (beard-zone verts Finn 460, Cass 334, Elias 1,360, Enzo 1,145;
 * 100% rigid to J_Head, no beard joint), textured with hair-strand
 * alpha cards on Enzo (combinations_color.dds) and flat on the other
 * three, and (b) beard stubble PAINTED into head_color.dds on M_Head
 * (all 4 fighters, eye-checked). See BEARD_CARRIER below. The old
 * "no beard mesh" conclusion was wrong: it searched names only. What
 * is still missing: per-stage head_color variants (each fighter has
 * only their own default painted beard) and the region mapping from
 * 2K26 CAS facial-hair labels to zones inside M_Combinations.
 * Elias M_transB_eyeshadow is eyeshadow, NOT face paint, and is
 * registered as such (category "face", subKind "eyeshadow").
 * Elias M_H_Other is registered with purpose unverified; it is not
 * claimed to be any named item.
 */

const HAIR_JOINTS = require('./hair-joints.json');
// Full hair-joint name lists, generated from the GLB files (see
// src/hair-joints.json). Elias: 134, Enzo: 287. Finn / Big Cass: 0.
const MODELS = {
  finn_balor_2019: {
    id: 'finn_balor_2019',
    displayName: 'Finn Bálor 2019',
    file: 'bannon-list3-work/glb/finn_balor_2019.glb',
    bytes: 3551084,
    meshes: ['M_EYE', 'M_Teeth', 'M_MouthBag', 'M_Tongue', 'M_TransB_eyelash',
      'M_Body', 'M_Head', 'M_R_Wrist', 'M_Shoes', 'M_R_Elbowpad',
      'M_Underwear', 'M_R_Kneepad', 'M_L_Kneepad', 'M_Jacket',
      'M_Combinations', 'M_Hair', 'M_L_Wrist'],
    joints: 177,
    hairJoints: 0,
    hairJointNames: [],
    tris: 71927,
    animations: 0,
    images: 0,
  },
  big_cass: {
    id: 'big_cass',
    displayName: 'Big Cass',
    file: 'bannon-list3-work/glb/big_cass.glb',
    bytes: 4040840,
    meshes: ['M_EYE', 'M_Teeth', 'M_Tongue', 'M_MouthBag', 'M_TransB_eyelash',
      'M_Head', 'M_Body', 'M_Bottoms', 'M_Combinations', 'M_Hair',
      'M_L_a_acce', 'M_R_wrist', 'M_Shoes', 'M_U_acce'],
    joints: 175,
    hairJoints: 0,
    hairJointNames: [],
    tris: 90344,
    animations: 0,
    images: 0,
  },
  elias: {
    id: 'elias',
    displayName: 'Elias',
    file: 'bannon-list3-work/glb/elias.glb',
    bytes: 3706116,
    meshes: ['M_EYE', 'M_Head_Caruncle', 'M_Body', 'M_Tongue', 'M_Teeth',
      'M_Head', 'M_MouthBag', 'M_transB_eyeshadow', 'M_transB_eyelash',
      'M_H_Other', 'M_U_Acce', 'M_U_Acce2', 'M_Tops', 'M_L_Wrist',
      'M_R_Wrist', 'M_Bottoms', 'M_Shoes', 'M_Combinations', 'M_Hair'],
    joints: 310,
    hairJoints: 134,
    hairJointNames: HAIR_JOINTS.elias,
    tris: null, // not measured; not guessed
    animations: 0,
    images: 0,
  },
  enzo_amore: {
    id: 'enzo_amore',
    displayName: 'Enzo Amore',
    file: 'bannon-list3-work/glb/enzo_amore.glb',
    bytes: 3580532,
    meshes: ['M_Head', 'M_Body', 'M_EYE', 'M_Head_Caruncle', 'M_transB_eyelash',
      'M_Teeth', 'M_Tongue', 'M_MouthBag', 'M_Pierce', 'M_Combinations',
      'M_L_Wrist', 'M_R_Wrist', 'M_L_A_Acce', 'M_R_A_Acce', 'M_Bottoms',
      'M_Socks', 'M_Shoes', 'M_Hair', 'M_Outfit', 'M_U_Acce'],
    joints: 462,
    hairJoints: 287,
    hairJointNames: HAIR_JOINTS.enzo_amore,
    tris: null, // not measured; not guessed
    animations: 0,
    images: 0,
  },
};

/**
 * Part kinds:
 *   mesh        — a separable GLB mesh; swappable onto any target that
 *                 has the same mesh slot (same mesh name in its file).
 *   rigged-mesh — a mesh driven by extra joints; swappable only onto a
 *                 target that has those joints.
 *   material    — a CAS parameter (colour/tint) applied to an existing
 *                 mesh, not a geometry swap. Needs the target mesh to
 *                 exist, but no source geometry.
 *
 * subSlot: within one category, parts in different subSlots coexist
 * (jacket + bottoms + shoes); parts in the same subSlot occupy the
 * same layer and conflict unless replaced explicitly.
 */
function meshPart(id, category, sourceModel, mesh, subSlot, extra) {
  return Object.assign({ id, category, sourceModel, mesh, kind: 'mesh', subSlot }, extra || {});
}

const PARTS = [
  // ---- Finn Bálor 2019 (source: finn_balor_2019.glb) ----
  meshPart('finn-hair', 'hairstyles', 'finn_balor_2019', 'M_Hair', 'scalp'),
  meshPart('finn-eyes', 'eyes', 'finn_balor_2019', 'M_EYE', 'eyes'),
  meshPart('finn-eyelashes', 'eyelashes', 'finn_balor_2019', 'M_TransB_eyelash', 'eyelashes'),
  meshPart('finn-teeth', 'teeth', 'finn_balor_2019', 'M_Teeth', 'teeth'),
  meshPart('finn-head', 'face', 'finn_balor_2019', 'M_Head', 'head'),
  meshPart('finn-body', 'body', 'finn_balor_2019', 'M_Body', 'body'),
  meshPart('finn-jacket', 'clothing', 'finn_balor_2019', 'M_Jacket', 'outerwear'),
  meshPart('finn-underwear', 'clothing', 'finn_balor_2019', 'M_Underwear', 'underwear'),
  meshPart('finn-shoes', 'clothing', 'finn_balor_2019', 'M_Shoes', 'footwear'),
  meshPart('finn-combinations', 'clothing', 'finn_balor_2019', 'M_Combinations', 'full'),
  meshPart('finn-elbowpad-r', 'accessories', 'finn_balor_2019', 'M_R_Elbowpad', 'elbow-r'),
  meshPart('finn-wrist-l', 'accessories', 'finn_balor_2019', 'M_L_Wrist', 'wrist-l'),
  meshPart('finn-wrist-r', 'accessories', 'finn_balor_2019', 'M_R_Wrist', 'wrist-r'),
  // ---- Big Cass ----
  meshPart('cass-hair', 'hairstyles', 'big_cass', 'M_Hair', 'scalp'),
  meshPart('cass-eyes', 'eyes', 'big_cass', 'M_EYE', 'eyes'),
  meshPart('cass-eyelashes', 'eyelashes', 'big_cass', 'M_TransB_eyelash', 'eyelashes'),
  meshPart('cass-teeth', 'teeth', 'big_cass', 'M_Teeth', 'teeth'),
  meshPart('cass-head', 'face', 'big_cass', 'M_Head', 'head'),
  meshPart('cass-body', 'body', 'big_cass', 'M_Body', 'body'),
  meshPart('cass-bottoms', 'clothing', 'big_cass', 'M_Bottoms', 'bottoms'),
  meshPart('cass-shoes', 'clothing', 'big_cass', 'M_Shoes', 'footwear'),
  meshPart('cass-combinations', 'clothing', 'big_cass', 'M_Combinations', 'full'),
  meshPart('cass-acc-arm-l', 'accessories', 'big_cass', 'M_L_a_acce', 'arm-l'),
  meshPart('cass-acc-upper', 'accessories', 'big_cass', 'M_U_acce', 'upper'),
  // ---- Elias ----
  meshPart('elias-hair', 'hairstyles', 'elias', 'M_Hair', 'scalp',
    { kind: 'rigged-mesh', requiresHairRigOf: 'elias',
      note: 'RECONCILED 2026-11-22: elias-hair IS the rigged mesh — its skin weights drive the 134-joint Elias hair rig (Hair_b00–Hair_b18). There is no separate unrigged Elias M_Hair. Fits only Elias; cross-model refuses MISSING_JOINTS. Finn/Cass hair (J_Head-only) is the only hair that transplants.' }),
  // Rigged hair: the same M_Hair mesh driven by the 134-joint hair rig.
  // Kept as a second id for the same part (alias of elias-hair above):
  // same mesh, same rig requirement, same refusals.
  { id: 'elias-hair-rigged', category: 'hairstyles', sourceModel: 'elias',
    mesh: 'M_Hair', kind: 'rigged-mesh', subSlot: 'scalp',
    requiresHairRigOf: 'elias',
    note: 'Requires the full Elias hair rig (134 hair joints, Hair_b00–Hair_b18).' },
  meshPart('elias-eyes', 'eyes', 'elias', 'M_EYE', 'eyes'),
  meshPart('elias-eyelashes', 'eyelashes', 'elias', 'M_transB_eyelash', 'eyelashes'),
  meshPart('elias-eyeshadow', 'face', 'elias', 'M_transB_eyeshadow', 'eyeshadow',
    { subKind: 'eyeshadow', note: 'Eyeshadow. NOT face paint.' }),
  meshPart('elias-teeth', 'teeth', 'elias', 'M_Teeth', 'teeth'),
  meshPart('elias-head', 'face', 'elias', 'M_Head', 'head'),
  meshPart('elias-body', 'body', 'elias', 'M_Body', 'body'),
  meshPart('elias-tops', 'clothing', 'elias', 'M_Tops', 'tops'),
  meshPart('elias-bottoms', 'clothing', 'elias', 'M_Bottoms', 'bottoms'),
  meshPart('elias-shoes', 'clothing', 'elias', 'M_Shoes', 'footwear'),
  meshPart('elias-combinations', 'clothing', 'elias', 'M_Combinations', 'full'),
  meshPart('elias-acc-upper', 'accessories', 'elias', 'M_U_Acce', 'upper'),
  meshPart('elias-acc-upper2', 'accessories', 'elias', 'M_U_Acce2', 'upper2'),
  meshPart('elias-wrist-l', 'accessories', 'elias', 'M_L_Wrist', 'wrist-l'),
  meshPart('elias-wrist-r', 'accessories', 'elias', 'M_R_Wrist', 'wrist-r'),
  meshPart('elias-head-other', 'accessories', 'elias', 'M_H_Other', 'head-other',
    { note: 'M_H_Other — purpose unverified from the file; not claimed as a named item.' }),
  // ---- Enzo Amore ----
  meshPart('enzo-hair', 'hairstyles', 'enzo_amore', 'M_Hair', 'scalp',
    { kind: 'rigged-mesh', requiresHairRigOf: 'enzo_amore',
      note: 'RECONCILED 2026-11-22: enzo-hair IS the rigged mesh — its skin weights drive the 287-joint Enzo hair rig (Hair_b00–Hair_b157). There is no separate unrigged Enzo M_Hair. Fits only Enzo; cross-model refuses MISSING_JOINTS.' }),
  { id: 'enzo-hair-rigged', category: 'hairstyles', sourceModel: 'enzo_amore',
    mesh: 'M_Hair', kind: 'rigged-mesh', subSlot: 'scalp',
    requiresHairRigOf: 'enzo_amore',
    note: 'Requires the full Enzo hair rig (287 hair joints, Hair_b00–Hair_b157).' },
  meshPart('enzo-eyes', 'eyes', 'enzo_amore', 'M_EYE', 'eyes'),
  meshPart('enzo-eyelashes', 'eyelashes', 'enzo_amore', 'M_transB_eyelash', 'eyelashes'),
  meshPart('enzo-teeth', 'teeth', 'enzo_amore', 'M_Teeth', 'teeth'),
  meshPart('enzo-head', 'face', 'enzo_amore', 'M_Head', 'head'),
  meshPart('enzo-body', 'body', 'enzo_amore', 'M_Body', 'body'),
  meshPart('enzo-bottoms', 'clothing', 'enzo_amore', 'M_Bottoms', 'bottoms'),
  meshPart('enzo-socks', 'clothing', 'enzo_amore', 'M_Socks', 'footwear-socks'),
  meshPart('enzo-shoes', 'clothing', 'enzo_amore', 'M_Shoes', 'footwear'),
  meshPart('enzo-outfit', 'clothing', 'enzo_amore', 'M_Outfit', 'full'),
  meshPart('enzo-combinations', 'clothing', 'enzo_amore', 'M_Combinations', 'full'),
  meshPart('enzo-pierce', 'accessories', 'enzo_amore', 'M_Pierce', 'piercing'),
  meshPart('enzo-acc-arm-l', 'accessories', 'enzo_amore', 'M_L_A_Acce', 'arm-l'),
  meshPart('enzo-acc-arm-r', 'accessories', 'enzo_amore', 'M_R_A_Acce', 'arm-r'),
  meshPart('enzo-acc-upper', 'accessories', 'enzo_amore', 'M_U_Acce', 'upper'),
  // ---- Beard parts (RECONCILED 2026-11-22): the beard carrier is
  // M_Combinations, present on all 4 models, so beard parts swap on the
  // shared-slot rule like any other M_Combinations part. The mesh is
  // the whole front-face overlay (chin-to-brow), not a beard-only mesh:
  // swapping it swaps the donor's whole overlay, beard zone included.
  // Per-stage beard variants do NOT exist (each fighter has only their
  // own default painted beard in head_color.dds) — style choice beyond
  // the donor's own beard is data via the hair-growth brick.
  meshPart('finn-beard', 'beard/facial hair', 'finn_balor_2019', 'M_Combinations', 'beard',
    { note: 'Beard carrier M_Combinations; beard-zone verts 460. Painted beard also in head_color.dds.' }),
  meshPart('cass-beard', 'beard/facial hair', 'big_cass', 'M_Combinations', 'beard',
    { note: 'Beard carrier M_Combinations; beard-zone verts 334. Painted beard also in head_color.dds.' }),
  meshPart('elias-beard', 'beard/facial hair', 'elias', 'M_Combinations', 'beard',
    { note: 'Beard carrier M_Combinations; beard-zone verts 1,360. Painted beard also in head_color.dds.' }),
  meshPart('enzo-beard', 'beard/facial hair', 'enzo_amore', 'M_Combinations', 'beard',
    { note: 'Beard carrier M_Combinations; beard-zone verts 1,145. Painted beard also in head_color.dds.' }),
  // ---- Material / parameter parts (no geometry; CAS values) ----
  // Applicable to any target that has the target mesh. Two-tone hair
  // colour and the skin/eye tints are CAS parameters, not meshes.
  { id: 'param-skin-tone', category: 'skin', sourceModel: null, mesh: null,
    kind: 'material', subSlot: 'skin', targetMeshes: ['M_Body', 'M_Head'],
    note: 'Skin tone tint on M_Body + M_Head. No skin mesh exists; this is a material parameter.' },
  { id: 'param-hair-colour', category: 'hair', sourceModel: null, mesh: null,
    kind: 'material', subSlot: 'hair-colour', targetMeshes: ['M_Hair'],
    note: 'Two-tone hair colour (primary/secondary) on M_Hair.' },
  { id: 'param-eye-colour', category: 'eye color', sourceModel: null, mesh: null,
    kind: 'material', subSlot: 'eye-colour', targetMeshes: ['M_EYE'],
    note: 'Eye colour tint on M_EYE. Composes with (does not replace) an eyes mesh swap.' },
];

// Beard carrier — CORRECTED 2026-11-22 (reconciled). Beard geometry IS
// present on all 4 models; there is only no mesh NAMED M_Beard. The
// carrier is M_Combinations (front-face chin-to-brow overlay, 100%
// rigid to J_Head, no beard joint) plus beard painted into
// head_color.dds on M_Head. Beard parts (finn/cass/elias/enzo-beard
// above) are registered on M_Combinations and swap on the shared-slot
// rule. Still missing: per-stage head_color variants and the region
// mapping from 2K26 CAS facial-hair labels to zones in M_Combinations.
const BEARD_CARRIER = {
  mesh: 'M_Combinations',
  painted: 'head_color.dds on M_Head (all 4 fighters, eye-checked)',
  skinning: '100% rigid to J_Head in all four; no beard joint exists',
  texture: 'combinations_color.dds (Enzo only, textured strand cards); Finn/Cass/Elias flat',
  beardZoneVerts: { finn_balor_2019: 460, big_cass: 334, elias: 1360, enzo_amore: 1145 },
  namedBeardMesh: 0,
  namedBeardMeshNote: 'Zero meshes named beard/mustache/goatee — the beard is real but not named M_Beard.',
  missing: 'per-stage head_color variants (each fighter has only their own default painted beard); region mapping from 2K26 CAS facial-hair labels to zones inside M_Combinations',
};

// Categories with NO part in inventory in hand. A swap request in one of
// these categories can only refuse — there is no geometry to apply.
// NOTE (reconciled 2026-11-22): 'beard/facial hair' is NOT in this list
// any more — beard parts exist on the M_Combinations carrier (above).
const EMPTY_CATEGORIES = {
  tattoos: 'No tattoo mesh (M_Tattoo) exists on any of the 4 models in hand.',
  masks: 'No mask mesh (M_Mask) exists on any of the 4 models in hand.',
  'face paint': 'No face-paint mesh (M_FacePaint) exists on any of the 4 models in hand.',
  eyebrows: 'No separable eyebrow mesh (M_Eyebrow) exists on any of the 4 models in hand.',
};

module.exports = { MODELS, PARTS, EMPTY_CATEGORIES, BEARD_CARRIER };
