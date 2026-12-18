// Top Rope joint guard (runtime). Stops past-limit joints, spinning/windmilling limbs and long-way quaternion flips.
// Limits: top-rope/docs/rig/JOINT_LIMITS_2K26_SECTORS.json (built from all 33,229 2K26 clips + 2K ragdoll limits) by
// top-rope/tools/rig/joint_gate.py. Works in the UNIVERSAL rig space the anim26 clips use: each track value q is the
// bone's rotation relative to the universal rest pose, in the bone's own local frame (local = rest_local * q).
// Run it on the sampled clip values (after blending, before retargeting onto a character), every frame, per performer.
//
//   const guard = makeJointGuard(limitsJson);           // once
//   guard.apply(performerId, bones, dt);                // bones: {'LeftArm':[x,y,z,w], ...} universal deltas, edited in place
//   guard.override(performerId, seconds);               // force, injury or trauma: allow past the 2K envelope for a while
//   guard.report()                                      // counts per joint: clamped, slowed, flipped (for the fight-motion gate)
//
// What it does per body joint:
//  1. hemisphere: keep q on the same side as last frame's q (same rotation, no long-way spin).
//  2. limit: split q into twist about the bone and swing of the bone; clamp twist to [twist_min, twist_max] and the
//     swing angle to the 2K envelope for that swing direction (24 sectors). Knees and elbows only bend one way.
//  3. speed: if the joint turned faster than the 2K limit for that joint this frame, move only as far as the limit allows
//     (catches windmilling and spinning from bad blends or broken retargets).
// Override (force/injury/trauma): swing limit +25 deg, twist +-25 deg, no speed cap; ragdoll physics takes it from there.
export function makeJointGuard(L) {
  const J = L.joints, state = new Map(), counts = {};
  const norm = q => { const n = Math.hypot(q[0], q[1], q[2], q[3]) || 1; return [q[0] / n, q[1] / n, q[2] / n, q[3] / n]; };
  const mul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
                         a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
  const axisAngle = (ax, deg) => { const h = deg * Math.PI / 360, s = Math.sin(h); return [ax[0] * s, ax[1] * s, ax[2] * s, Math.cos(h)]; };
  const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const slerp = (a, b, t) => { let d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3]; if (d < 0) { b = b.map(x => -x); d = -d; }
    if (d > 0.9995) return norm(a.map((x, i) => x + (b[i] - x) * t)); const th = Math.acos(d), s = Math.sin(th);
    const wa = Math.sin((1 - t) * th) / s, wb = Math.sin(t * th) / s; return a.map((x, i) => x * wa + b[i] * wb); };
  const angle = (a, b) => 2 * Math.acos(Math.min(1, Math.abs(a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3]))) * 180 / Math.PI;
  const bump = (j, k) => { (counts[j] ||= { clamped: 0, slowed: 0, flipped: 0 })[k]++; };
  function limitPose(name, q, ov) {
    const lim = J[name]; if (!lim) return q; const g = lim.gate, a = lim.bone_axis_local, [e1, e2] = lim.swing_basis_e1_e2;
    if (q[3] < 0) q = q.map(x => -x);
    const p = dot3(q, a); let tw = 2 * Math.atan2(p, q[3]) * 180 / Math.PI; tw = ((tw + 540) % 360) - 180;
    const T = norm([a[0] * p, a[1] * p, a[2] * p, q[3]]); const S = mul(q, [-T[0], -T[1], -T[2], T[3]]);
    let sw = 2 * Math.acos(Math.min(1, Math.abs(S[3]))) * 180 / Math.PI; const sAx = S[3] < 0 ? [-S[0], -S[1], -S[2]] : [S[0], S[1], S[2]];
    const n = g.swing_max_deg_by_sector.length, ang = Math.atan2(dot3(sAx, e2), dot3(sAx, e1));
    const sec = Math.floor((ang + Math.PI) / (2 * Math.PI) * n) % n; const extra = ov ? 25 : 0;
    const smax = g.swing_max_deg_by_sector[sec] + extra, tlo = g.twist_min_deg - extra, thi = g.twist_max_deg + extra;
    let changed = false;
    if (tw < tlo) { tw = tlo; changed = true; } else if (tw > thi) { tw = thi; changed = true; }
    if (sw > smax) { sw = smax; changed = true; }
    if (!changed) return q;
    bump(name, 'clamped');
    const l = Math.hypot(sAx[0], sAx[1], sAx[2]) || 1, sa = [sAx[0] / l, sAx[1] / l, sAx[2] / l];
    return norm(mul(axisAngle(sa, sw), axisAngle(a, tw)));
  }
  return {
    override(id, seconds) { const s = state.get(id) || { prev: {}, ov: 0 }; s.ov = Math.max(s.ov, seconds); state.set(id, s); },
    apply(id, bones, dt) {
      const s = state.get(id) || { prev: {}, ov: 0 }; state.set(id, s); const ov = s.ov > 0; s.ov = Math.max(0, s.ov - dt);
      for (const name in bones) {
        if (!J[name]) continue; let q = norm(bones[name]); const pr = s.prev[name];
        if (pr && pr[0] * q[0] + pr[1] * q[1] + pr[2] * q[2] + pr[3] * q[3] < 0) { q = q.map(x => -x); bump(name, 'flipped'); }
        q = limitPose(name, q, ov);
        if (pr && !ov && dt > 0) { const vmax = J[name].gate.speed_max_deg_per_s * dt, d = angle(pr, q);
          if (d > vmax) { q = slerp(pr, q, vmax / d); bump(name, 'slowed'); } }
        if (pr && pr[0] * q[0] + pr[1] * q[1] + pr[2] * q[2] + pr[3] * q[3] < 0) q = q.map(x => -x);
        s.prev[name] = q; bones[name][0] = q[0]; bones[name][1] = q[1]; bones[name][2] = q[2]; bones[name][3] = q[3];
      }
    },
    reset(id) { state.delete(id); },
    report() { return JSON.parse(JSON.stringify(counts)); },
  };
}
