// Twist spread for the *_refit_twist.glb models (three.js).
// Each LeftForeArmTwist / RightForeArmTwist bone sits mid-forearm, as a child of the forearm.
// Every frame it takes half of the hand's roll about the forearm, so the wrist roll is shared along the
// forearm instead of pinching at the wrist ("candy wrapper"). Call after the animation mixer updates.
import * as THREE from 'three';
const _axis = new THREE.Vector3(), _v = new THREE.Vector3(), _twist = new THREE.Quaternion(), _id = new THREE.Quaternion();
export function makeTwistSpread(root, share = 0.5) {
  const pairs = [];
  for (const side of ['Left', 'Right']) {
    const twist = root.getObjectByName(side + 'ForeArmTwist') || root.getObjectByName('mixamorig:' + side + 'ForeArmTwist');
    const hand = root.getObjectByName(side + 'Hand') || root.getObjectByName('mixamorig:' + side + 'Hand');
    if (twist && hand) pairs.push({ twist, hand });
  }
  return function update() {
    for (const { twist, hand } of pairs) {
      _axis.copy(hand.position).normalize();               // forearm direction in the forearm's own space
      const q = hand.quaternion;                            // swing-twist: keep only the roll about _axis
      _v.set(q.x, q.y, q.z);
      const d = _v.dot(_axis);
      _twist.set(_axis.x * d, _axis.y * d, _axis.z * d, q.w);
      if (_twist.lengthSq() < 1e-12) _twist.identity(); else _twist.normalize();
      twist.quaternion.copy(_id).slerp(_twist, share);
    }
  };
}
