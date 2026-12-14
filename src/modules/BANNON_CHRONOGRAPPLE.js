// === BANNON_CHRONOGRAPPLE — BEGIN ===
// ChronoGrapple — deterministic joint-constraint grappling solver + data-driven submission chains (armbar/kimura/triangle/RNC) with torque-node strain, tap-out + bone-snap.
// PROVENANCE: mhvnsnt/western-heart main @ 9c3461db41ff00decc216391ef35fcd8c7e57280 — game/js/chrono-grapple.js.
//   The WH logic below is VERBATIM apart from the mechanical ESM->IIFE
//   transform (import/export lines removed; see the pull-in lane's
//   transform.py). The BANNON BINDING section at the end is new: the
//   window namespace, kill switches, the {ok, reason} contract and
//   selfTest. Nothing here edits engine code; nothing here replaces
//   BANNON_MOVEMENT / BANNON_ACTIVERAGDOLL / BPHYS.
// MODULE FORM: no <script> tags — spliced raw by scripts/build_web.cjs
//   at <!--@BANNON_MODULES@--> (manifest order; see manifest-patch.json).
// KILL SWITCH: window.BANNON_CHRONOGRAPPLE_OFF = true before load installs a stub that
//   reports {ok:false, reason:'off-at-load'}; at runtime .disable()
//   stops the binding layer (pure-math classes stay exported: they are
//   inert without a caller). The hub (BANNON_WH_PHYSICS) also gates
//   every subsystem per frame.
(function(){
'use strict';
var W = (typeof window !== 'undefined') ? window : (typeof globalThis !== 'undefined' ? globalThis : {});
if (W.BANNON_CHRONOGRAPPLE){ try{ console.warn('[BANNON_CHRONOGRAPPLE] already present — refusing to install twice.'); }catch(e){} return; }
var VERSION = '1.0.0-wh9c3461db';
var _OFF_AT_LOAD = (W.BANNON_CHRONOGRAPPLE_OFF === true);
var _enabled = !_OFF_AT_LOAD;
function _warn(){ try{ if (typeof console !== 'undefined' && console.warn) console.warn.apply(console, arguments); }catch(e){} }
function _fail(reason, extra){ var r = { ok:false, reason: reason }; if (extra) for (var k in extra) r[k] = extra[k]; return r; }
function _installStub(reason) {
  W.BANNON_CHRONOGRAPPLE = {
    version: VERSION, enabled: false, reason: reason,
    status: function(){ return { ok:false, reason: reason }; },
    selfTest: function(){ return { pass: 0, fail: 1, total: 1, results: [{ name: 'install', ok: false, detail: reason }] }; },
    enable: function(){ return _fail(reason + ' — reload with the flag cleared to install'); },
    disable: function(){ return { ok: true, reason: 'already-off' }; }
  };
}
if (_OFF_AT_LOAD) { _installStub('off-at-load'); return; }
/* ============================================================
   WESTERN HEART — ChronoGrapple (joint-constraint grappling lane)

   Track 4 (advanced-systems integration, 2026-10-23): Project Chrono
   evaluation, wired as a grappling subsystem. See research report:
   docs/research/CHRONO-PHYSICS-2026-10-23.md

   WHAT THIS IS — a deterministic, dependency-free (no three.js, no
   WASM, no vendor blob) joint-constraint solver modeled on Project
   Chrono's ChLink architecture, purpose-built for WH's ground game:
     - ChronoBody      — rigid limb segment (ChBody analog)
     - ChronoLink      — joint taxonomy: FIXED / SPHERICAL / REVOLUTE /
                         PRISMATIC / UNIVERSAL (ChLinkLock* analogs)
     - ChronoEngine    — torque / speed / position motor on a joint's
                         free DOF (ChLinkEngine analog)
     - ChronoSpring    — linear/angular spring-damper with RUNTIME-
                         VARIABLE stiffness = the muscle model
                         (ChLinkTSDA / ChLinkRSDA analog)
     - Torque nodes    — per-link getReactionForce()/getReactionTorque()
                         (ChLink::Get_react_force/torque analogs)
     - MuscleStrain    — real-time muscle-strain force calculation per
                         target joint (elbow/shoulder/knee/ankle/neck)
     - SubmissionChain — data-driven multi-step ground-game transitions:
                         armbar / kimura / triangle / rear-naked choke,
                         with dwell bands, escapes, tap-out + bone-snap.

   WHAT THIS IS NOT — not a general physics engine, not a replacement
   for cannon-es (arena props/debris/KO tumble, visuals-only) or Jolt
   (XPBD soft tissue). It fills the gap neither covers: ARTICULATED
   JOINT CONSTRAINTS with torque readout for grappling. Full Chrono
   C++ → WASM remains a documented SPEC path (see research doc).

   DETERMINISM CONTRACT (owner law): combat sim never reads
   nondeterministic physics state. This module IS deterministic game
   logic: fixed substep dt, fixed iteration count, no Math.random, no
   wall clock, no allocation-order dependence. Identical inputs ⇒
   bit-identical outputs (asserted in game/tests/chrono-grapple.test.mjs).
   The joint solver is the AUTHORITY for grappling state — it is never
   "sampled" like a cosmetic sim.

   INTEGRATION CONTRACT (mirrors game/js/softbody.js):
     1. Lazy-load (integration.js block 8): const g = new ChronoGrapple();
     2. On clinch/grapple entry (fight state machine):
          g.startChain('armbar', { attacker, defender });
        Returns immediately; safe to call stepCombat/update before start
        (they no-op while idle — zero cost).
     3. Every COMBAT tick (fixed dt, authoritative):
          const ev = g.stepCombat(fixedDt, { defenderInput });
        ev ∈ {step advanced} | {event:'tap'|'snap'|'escape'} → drive the
        fight state machine (round end, damage, commentary).
     4. Every RENDER frame (cosmetic joint solve for the servo layer):
          g.update(dt);  const targets = g.getServoTargets();
        Feed targets into the PhysicsServo per-limb PD controllers
        (driveScale blend). Null while idle.
     5. On break/disengage: g.reset().

   No top-level imports — unit-testable in node, zero boot cost.
   ============================================================ */

const CHRONO_GRAPPLE_VERSION = '1.0.0-track4';

/* ---------------- deterministic math (no THREE) ---------------- */
// vec3 = [x,y,z]; quat = [x,y,z,w]; mat3 = 9-array row-major.

function v3add(a, b) { return [a[0]+b[0], a[1]+b[1], a[2]+b[2]]; }
function v3sub(a, b) { return [a[0]-b[0], a[1]-b[1], a[2]-b[2]]; }
function v3scale(a, s) { return [a[0]*s, a[1]*s, a[2]*s]; }
function v3dot(a, b) { return a[0]*b[0] + a[1]*b[1] + a[2]*b[2]; }
function v3cross(a, b) {
  return [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]];
}
function v3len(a) { return Math.sqrt(v3dot(a, a)); }

function qmul(a, b) {
  const [ax,ay,az,aw] = a, [bx,by,bz,bw] = b;
  return [
    aw*bx + ax*bw + ay*bz - az*by,
    aw*by - ax*bz + ay*bw + az*bx,
    aw*bz + ax*by - ay*bx + az*bw,
    aw*bw - ax*bx - ay*by - az*bz,
  ];
}
function qconj(q) { return [-q[0], -q[1], -q[2], q[3]]; }
function qrot(q, v) {
  // v' = v + 2 * cross(q.xyz, cross(q.xyz, v) + w * v)
  const qv = [q[0], q[1], q[2]];
  const c1 = v3cross(qv, v);
  const c2 = v3add(c1, v3scale(v, q[3]));
  const c3 = v3cross(qv, c2);
  return v3add(v, v3scale(c3, 2));
}
function qNormalize(q) {
  const l = Math.sqrt(q[0]*q[0]+q[1]*q[1]+q[2]*q[2]+q[3]*q[3]) || 1;
  return [q[0]/l, q[1]/l, q[2]/l, q[3]/l];
}

// world inverse inertia from body-frame diagonal: Iw^-1 = R * diag(invI) * R^T
function worldInvInertia(q, invI) {
  const [x,y,z,w] = q;
  // rotation matrix columns from quat
  const r00 = 1-2*(y*y+z*z), r01 = 2*(x*y-z*w),   r02 = 2*(x*z+y*w);
  const r10 = 2*(x*y+z*w),   r11 = 1-2*(x*x+z*z), r12 = 2*(y*z-x*w);
  const r20 = 2*(x*z-y*w),   r21 = 2*(y*z+x*w),   r22 = 1-2*(x*x+y*y);
  const R = [r00,r01,r02, r10,r11,r12, r20,r21,r22];
  // M = R D R^T, symmetric: compute upper triangle
  const out = new Array(9).fill(0);
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
    let s = 0;
    for (let k = 0; k < 3; k++) s += R[i*3+k] * invI[k] * R[j*3+k];
    out[i*3+j] = s;
  }
  return out;
}
function m3v(M, v) {
  return [
    M[0]*v[0]+M[1]*v[1]+M[2]*v[2],
    M[3]*v[0]+M[4]*v[1]+M[5]*v[2],
    M[6]*v[0]+M[7]*v[1]+M[8]*v[2],
  ];
}
function m3invSym(M) {
  // inverse of symmetric 3x3 via adjugate; falls back to scaled identity
  const [a,b,c,d,e,f,g,h,i] = M; // rows: [a b c; b e f; c f i]
  const A = e*i - f*h, B = c*h - b*i, C = b*f - c*e;
  const det = a*A + b*B + c*C;
  if (Math.abs(det) < 1e-12) return [1,0,0, 0,1,0, 0,0,1];
  const s = 1/det;
  return [
    A*s, B*s, C*s,
    B*s, (a*i-c*g)*s, (c*d-a*f)*s,
    C*s, (c*d-a*f)*s, (a*e-b*d)*s,
  ];
}
function skew(v) {
  return [0,-v[2],v[1], v[2],0,-v[0], -v[1],v[0],0];
}

/* ---------------- ChronoBody (ChBody analog) ---------------- */

let _bodySeq = 0;

class ChronoBody {
  constructor({ mass = 1, inertia = [1,1,1], pos = [0,0,0], quat = [0,0,0,1], kinematic = false, name = '' } = {}) {
    this.id = _bodySeq++;
    this.name = name || ('body'+this.id);
    this.kinematic = kinematic;
    this.invMass = (kinematic || mass <= 0) ? 0 : 1/mass;
    this.invI = (kinematic || mass <= 0) ? [0,0,0]
      : [inertia[0] > 0 ? 1/inertia[0] : 0, inertia[1] > 0 ? 1/inertia[1] : 0, inertia[2] > 0 ? 1/inertia[2] : 0];
    this.p = [...pos];
    this.q = qNormalize([...quat]);
    this.v = [0,0,0];
    this.w = [0,0,0];
    this.force = [0,0,0];
    this.torque = [0,0,0];
  }
  applyForce(f, atWorld = null) {
    this.force = v3add(this.force, f);
    if (atWorld) {
      const r = v3sub(atWorld, this.p);
      this.torque = v3add(this.torque, v3cross(r, f));
    }
  }
  applyTorque(t) { this.torque = v3add(this.torque, t); }
  clearForces() { this.force = [0,0,0]; this.torque = [0,0,0]; }
  integrateForces(dt) {
    if (this.invMass === 0) { this.clearForces(); return; }
    this.v = v3add(this.v, v3scale(this.force, this.invMass * dt));
    const Iw = worldInvInertia(this.q, this.invI);
    this.w = v3add(this.w, m3v(Iw, v3scale(this.torque, dt)));
    this.clearForces();
  }
  integrateVelocities(dt) {
    if (this.invMass === 0) return;
    this.p = v3add(this.p, v3scale(this.v, dt));
    // dq/dt = 0.5 * w_quat * q
    const wq = [this.w[0]*dt*0.5, this.w[1]*dt*0.5, this.w[2]*dt*0.5, 0];
    const dq = qmul(wq, this.q);
    this.q = qNormalize([this.q[0]+dq[0], this.q[1]+dq[1], this.q[2]+dq[2], this.q[3]+dq[3]]);
  }
  snapshot() {
    return { p:[...this.p], q:[...this.q], v:[...this.v], w:[...this.w] };
  }
}

/* ---------------- ChronoLink: joint taxonomy (ChLinkLock* analogs) ---------------- */

const JOINT = {
  FIXED: 'fixed',           // ChLinkLockLock: welds bodies (0 DOF)
  SPHERICAL: 'spherical',   // ChLinkLockSpherical: ball-and-socket (3 DOF)
  REVOLUTE: 'revolute',     // ChLinkLockRevolute: hinge (1 DOF, about joint Z)
  PRISMATIC: 'prismatic',   // ChLinkLockPrismatic: slider (1 DOF, along joint Z)
  UNIVERSAL: 'universal',   // ChLinkLockUniversal: U-joint (2 DOF)
};

const BAUMGARTE = 0.1; // positional stabilization (Chrono uses stabilization too)

class ChronoLink {
  constructor(type, bodyA, bodyB, {
    anchorA = [0,0,0], anchorB = [0,0,0],
    frameA = [0,0,0,1], frameB = [0,0,0,1], name = '',
  } = {}) {
    this.type = type;
    this.bodyA = bodyA; this.bodyB = bodyB;
    this.anchorA = [...anchorA]; this.anchorB = [...anchorB];
    this.frameA = qNormalize([...frameA]); this.frameB = qNormalize([...frameB]);
    this.name = name || (type + '_link');
    // reaction accumulators (torque-node readouts, reset each step)
    this._linLambda = [0,0,0];
    this._angLambda = [0,0,0];
    this.reactionForce = [0,0,0];   // N — ChLink::Get_react_force analog
    this.reactionTorque = [0,0,0];  // N·m — ChLink::Get_react_torque analog
    // revolute free-DOF angle state (integrated, no branch cuts)
    this.angle = 0;
  }

  // joint-frame world axes for a body
  _axes(body, frame) {
    const jq = qmul(body.q, frame);
    return {
      X: qrot(jq, [1,0,0]), Y: qrot(jq, [0,1,0]), Z: qrot(jq, [0,0,1]),
    };
  }
  _worldAnchors() {
    const A = this.bodyA, B = this.bodyB;
    const rA = qrot(A.q, this.anchorA);
    const rB = qrot(B.q, this.anchorB);
    return { rA, rB, pA: v3add(A.p, rA), pB: v3add(B.p, rB) };
  }

  _solveAngularRow(u, v, dt) {
    // scalar constraint C = dot(u,v) = 0 ; u fixed on A, v fixed on B
    const A = this.bodyA, B = this.bodyB;
    const J = v3cross(u, v);            // JwA
    const C = v3dot(u, v);
    const IwA = worldInvInertia(A.q, A.invI);
    const IwB = worldInvInertia(B.q, B.invI);
    const JW1 = m3v(IwA, J), JW2 = m3v(IwB, J);
    const K = v3dot(J, JW1) + v3dot(J, JW2);
    if (K < 1e-12) return;
    const bias = (BAUMGARTE / dt) * C;
    const jv = v3dot(J, A.w) - v3dot(J, B.w); // JwB = -J
    const lambda = -(jv + bias) / K;
    A.w = v3add(A.w, v3scale(JW1, lambda));
    B.w = v3add(B.w, v3scale(JW2, -lambda));
    this._angLambda = v3add(this._angLambda, v3scale(J, lambda));
  }

  _solveLinearRows(dt) {
    // point-to-point: C = (pB + rB) - (pA + rA) = 0  (3 rows, block solve)
    const A = this.bodyA, B = this.bodyB;
    const { rA, rB } = this._worldAnchors();
    const C = v3sub(v3add(B.p, rB), v3add(A.p, rA));
    const IwA = worldInvInertia(A.q, A.invI);
    const IwB = worldInvInertia(B.q, B.invI);
    const sA = skew(rA), sB = skew(rB);
    // K = (invMA+invMB) I + sA IwA sA^T + sB IwB sB^T ; sA^T = -sA
    const K = new Array(9).fill(0);
    const mSum = A.invMass + B.invMass;
    for (let i = 0; i < 3; i++) K[i*3+i] = mSum;
    const addTerm = (s, Iw) => {
      // s * Iw * s^T ; s^T = -s so = -(s Iw s)
      const sIw = new Array(9).fill(0);
      for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
        let t = 0;
        for (let k = 0; k < 3; k++) t += s[i*3+k] * (Iw[k*3+j]);
        sIw[i*3+j] = t;
      }
      for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
        let t = 0;
        // s^T = -s  ⇒  s^T[k,j] = -s[k,j]
        for (let k = 0; k < 3; k++) t += sIw[i*3+k] * (-s[k*3+j]);
        K[i*3+j] += t;
      }
    };
    addTerm(sA, IwA); addTerm(sB, IwB);
    const Kinv = m3invSym(K);
    const jv = v3sub(
      v3add(B.v, v3cross(B.w, rB)),
      v3add(A.v, v3cross(A.w, rA))
    );
    const rhs = v3add(jv, v3scale(C, BAUMGARTE / dt));
    const lambda = v3scale(m3v(Kinv, rhs), -1);
    A.v = v3add(A.v, v3scale(lambda, -A.invMass));
    A.w = v3add(A.w, m3v(IwA, v3scale(v3cross(rA, lambda), -1)));
    B.v = v3add(B.v, v3scale(lambda, B.invMass));
    B.w = v3add(B.w, m3v(IwB, v3cross(rB, lambda)));
    this._linLambda = v3add(this._linLambda, lambda);
  }

  solveVelocity(dt) {
    const axA = this._axes(this.bodyA, this.frameA);
    const axB = this._axes(this.bodyB, this.frameB);
    switch (this.type) {
      case JOINT.FIXED:
        this._solveLinearRows(dt);
        this._solveAngularRow(axA.X, axB.Y, dt);
        this._solveAngularRow(axA.Y, axB.Z, dt);
        this._solveAngularRow(axA.Z, axB.X, dt);
        break;
      case JOINT.SPHERICAL:
        this._solveLinearRows(dt);
        break;
      case JOINT.REVOLUTE:
        this._solveLinearRows(dt);
        this._solveAngularRow(axA.X, axB.Z, dt);
        this._solveAngularRow(axA.Y, axB.Z, dt);
        break;
      case JOINT.PRISMATIC: {
        // 2 linear rows ⟂ to slide axis + 3 angular rows; translation along Z free
        const A = this.bodyA, B = this.bodyB;
        const { rA, rB } = this._worldAnchors();
        // project point-to-point onto X,Y of joint frame (perp to Z slide axis)
        const Z = axA.Z;
        const X = axA.X, Y = axA.Y;
        const Cfull = v3sub(v3add(B.p, rB), v3add(A.p, rA));
        for (const ax of [X, Y]) {
          const C = v3dot(Cfull, ax);
          // scalar row along ax: J = [ax, rA×ax, -ax, -(rB×ax)]
          const IwA = worldInvInertia(A.q, A.invI);
          const IwB = worldInvInertia(B.q, B.invI);
          const tA = v3cross(rA, ax), tB = v3cross(rB, ax);
          const K = (A.invMass + B.invMass)
            + v3dot(tA, m3v(IwA, tA)) + v3dot(tB, m3v(IwB, tB));
          if (K < 1e-12) continue;
          const jv = v3dot(ax, v3sub(v3add(B.v, v3cross(B.w, rB)), v3add(A.v, v3cross(A.w, rA))));
          const lambda = -(jv + (BAUMGARTE/dt) * C) / K;
          A.v = v3add(A.v, v3scale(ax, -A.invMass * lambda));
          A.w = v3add(A.w, m3v(IwA, v3scale(tA, -lambda)));
          B.v = v3add(B.v, v3scale(ax, B.invMass * lambda));
          B.w = v3add(B.w, m3v(IwB, v3scale(tB, lambda)));
          this._linLambda = v3add(this._linLambda, v3scale(ax, lambda));
        }
        void Z;
        this._solveAngularRow(axA.X, axB.Y, dt);
        this._solveAngularRow(axA.Y, axB.Z, dt);
        this._solveAngularRow(axA.Z, axB.X, dt);
        break;
      }
      case JOINT.UNIVERSAL:
        this._solveLinearRows(dt);
        this._solveAngularRow(axA.X, axB.Y, dt);
        break;
      default:
        throw new Error('chrono-grapple: unknown joint type ' + this.type);
    }
  }

  // hinge axis (world) for the revolute free DOF
  hingeAxis() {
    const jq = qmul(this.bodyA.q, this.frameA);
    return qrot(jq, [0,0,1]);
  }
  // relative angular velocity about the hinge axis
  hingeRelVel() {
    const h = this.hingeAxis();
    return v3dot(v3sub(this.bodyB.w, this.bodyA.w), h);
  }
  trackAngle(dt) {
    if (this.type === JOINT.REVOLUTE) this.angle += this.hingeRelVel() * dt;
  }
  beginStep() {
    this._linLambda = [0,0,0];
    this._angLambda = [0,0,0];
  }
  endStep(dt) {
    // torque nodes: reaction force/torque from accumulated impulses
    this.reactionForce = v3scale(this._linLambda, 1/dt);
    // moment of linear reaction about body-B anchor + pure angular part
    const { rB } = this._worldAnchors();
    const momentArm = v3cross(rB, this.reactionForce);
    this.reactionTorque = v3add(v3scale(this._angLambda, 1/dt), momentArm);
  }
}

/* ---------------- ChronoEngine (ChLinkEngine analog) ---------------- */

const ENG_MODE = {
  TORQUE: 'torque',     // ChLinkEngine::ENG_MODE_TORQUE — constant torque
  SPEED: 'speed',        // ChLinkEngine::ENG_MODE_SPEED — servo to target speed
  POSITION: 'position',  // ChLinkEngine::ENG_MODE_ROTATION — servo to target angle
};

class ChronoEngine {
  constructor(link, {
    mode = ENG_MODE.TORQUE, torque = 0, targetSpeed = 0,
    targetAngle = 0, maxTorque = 100, kp = 40, kd = 4, name = '',
  } = {}) {
    if (link.type !== JOINT.REVOLUTE) {
      throw new Error('chrono-grapple: ChronoEngine needs a REVOLUTE link, got ' + link.type);
    }
    this.link = link;
    this.mode = mode;
    this.torque = torque;             // TORQUE mode: N·m about hinge axis
    this.targetSpeed = targetSpeed;   // SPEED mode: rad/s
    this.targetAngle = targetAngle;   // POSITION mode: rad
    this.maxTorque = maxTorque;
    this.kp = kp; this.kd = kd;       // servo gains (runtime-tunable)
    this.name = name || 'engine';
    this.lastTorque = 0;              // readout for strain calc
  }
  apply(dt) {
    const link = this.link, A = link.bodyA, B = link.bodyB;
    const h = link.hingeAxis();
    let tau = 0;
    if (this.mode === ENG_MODE.TORQUE) {
      tau = this.torque;
    } else if (this.mode === ENG_MODE.SPEED) {
      const err = this.targetSpeed - link.hingeRelVel();
      tau = Math.max(-this.maxTorque, Math.min(this.maxTorque, this.kp * err));
    } else { // POSITION
      const err = this.targetAngle - link.angle;
      tau = Math.max(-this.maxTorque,
        Math.min(this.maxTorque, this.kp * err - this.kd * link.hingeRelVel()));
    }
    this.lastTorque = tau;
    const t = v3scale(h, tau * dt);
    // τ on B about hinge; equal/opposite on A (torque nodes read this too)
    const IwA = worldInvInertia(A.q, A.invI);
    const IwB = worldInvInertia(B.q, B.invI);
    A.w = v3add(A.w, m3v(IwA, v3scale(t, -1)));
    B.w = v3add(B.w, m3v(IwB, t));
  }
}

/* ---------------- ChronoSpring: the muscle model ----------------
   ChLinkTSDA / ChLinkRSDA analog. stiffness/damping are RUNTIME
   VARIABLES (the variable-stiffness principle): the behavior layer + the escape
   minigame modulate them live; PhysicsServo's driveScale blends the
   result with authored animation. */

class ChronoSpring {
  constructor(bodyA, bodyB, {
    anchorA = [0,0,0], anchorB = [0,0,0],
    restLength = 0, stiffness = 100, damping = 5,
    angular = false, link = null, restAngle = 0, name = '',
  } = {}) {
    this.bodyA = bodyA; this.bodyB = bodyB;
    this.anchorA = [...anchorA]; this.anchorB = [...anchorB];
    this.restLength = restLength;
    this.stiffness = stiffness;   // N/m — variable at runtime
    this.damping = damping;       // N·s/m — variable at runtime
    this.angular = angular;       // true: rotational muscle on link's hinge
    this.link = link;             // required when angular
    this.restAngle = restAngle;
    this.name = name || 'muscle';
    this.lastForce = 0;
  }
  apply(dt) {
    const A = this.bodyA, B = this.bodyB;
    if (this.angular) {
      const link = this.link, h = link.hingeAxis();
      const tau = -this.stiffness * (link.angle - this.restAngle)
                  - this.damping * link.hingeRelVel();
      this.lastForce = tau;
      const IwA = worldInvInertia(A.q, A.invI);
      const IwB = worldInvInertia(B.q, B.invI);
      const t = v3scale(h, tau * dt);
      A.w = v3add(A.w, m3v(IwA, v3scale(t, -1)));
      B.w = v3add(B.w, m3v(IwB, t));
      return;
    }
    const pA = v3add(A.p, qrot(A.q, this.anchorA));
    const pB = v3add(B.p, qrot(B.q, this.anchorB));
    const d = v3sub(pB, pA);
    const len = v3len(d) || 1e-9;
    const dir = v3scale(d, 1/len);
    const rA = v3sub(pA, A.p), rB = v3sub(pB, B.p);
    const relVel = v3dot(v3sub(v3add(B.v, v3cross(B.w, rB)), v3add(A.v, v3cross(A.w, rA))), dir);
    const F = this.stiffness * (len - this.restLength) + this.damping * relVel;
    this.lastForce = F;
    // force on B points back toward A (negative dir) when stretched
    const f = v3scale(dir, -F * dt);
    A.v = v3add(A.v, v3scale(f, -A.invMass));
    A.w = v3add(A.w, m3v(worldInvInertia(A.q, A.invI), v3scale(v3cross(rA, f), -1)));
    B.v = v3add(B.v, v3scale(f, B.invMass));
    B.w = v3add(B.w, m3v(worldInvInertia(B.q, B.invI), v3cross(rB, f)));
  }
}

/* ---------------- ChronoSystem: the solver (ChSystem analog) ---------------- */

class ChronoSystem {
  constructor({ substeps = 2, iterations = 12, gravity = [0,-9.81,0] } = {}) {
    this.bodies = [];
    this.links = [];
    this.engines = [];
    this.springs = [];
    this.substeps = substeps;       // fixed — determinism contract
    this.iterations = iterations;   // fixed — determinism contract
    this.gravity = [...gravity];
    this.time = 0;
    // external forces re-applied EVERY substep (attacker drives, muscles):
    // [{ body, force:[x,y,z], at:[x,y,z]|null }] — deterministic, no closures
    this.externalForces = [];
  }
  addBody(b) { this.bodies.push(b); return b; }
  addLink(l) { this.links.push(l); return l; }
  addEngine(e) { this.engines.push(e); return e; }
  addSpring(s) { this.springs.push(s); return s; }

  step(dt) {
    const h = dt / this.substeps;
    for (let s = 0; s < this.substeps; s++) {
      for (const b of this.bodies) {
        if (b.invMass !== 0) b.applyForce(v3scale(this.gravity, 1 / b.invMass));
      }
      for (const ef of this.externalForces) {
        ef.body.applyForce(ef.force, ef.at
          ? v3add(ef.body.p, qrot(ef.body.q, ef.at)) : null);
      }
      for (const b of this.bodies) b.integrateForces(h);
      for (const l of this.links) l.beginStep();
      for (const e of this.engines) e.apply(h);
      for (const sp of this.springs) sp.apply(h);
      // sequential-impulse iterations (game-realization of Chrono's DVI solve)
      for (let it = 0; it < this.iterations; it++) {
        for (const l of this.links) l.solveVelocity(h);
      }
      for (const b of this.bodies) b.integrateVelocities(h);
      for (const l of this.links) { l.trackAngle(h); l.endStep(h); }
      this.time += h;
    }
  }
}

/* ---------------- MuscleStrain: real-time muscle-strain force calc ----------------
   Reads a link's TORQUE NODE (reactionTorque) every combat tick and turns
   it into gameplay: strain ratio, submission progress, tap-out, bone-snap.

   JOINT_TOLERANCE — gameplay-tunable torque caps (N·m) per target joint,
   order-of-magnitude from sports-biomechanics literature (elbow
   hyperextension / shoulder rotation / knee varus failure ranges). These
   are GAME BALANCE NUMBERS, not medical claims — tune per fighter with
   the owner's feel law (taps should feel earned, snaps should feel rare).
   Calibrated so a 55 N·m armbar engine taps in ~2–3 s of clean control. */

const JOINT_TOLERANCE = {
  neck: 55,      // choke/crank compression
  shoulder: 95,  // kimura/americana rotation
  elbow: 75,     // armbar hyperextension
  wrist: 35,     // wrist-lock compression
  hip: 130,      // leg entanglements
  knee: 125,    // kneebar hyperextension
  ankle: 65,     // ankle-lock / heel-hook rotation
};

const STRAIN_RATE = 0.9;    // progress/sec at ratio 1.55 above the danger floor
const DANGER_FLOOR = 0.55;  // below this torque ratio, the joint recovers
const RECOVER_RATE = 0.35;  // progress/sec recovered under the floor
const SNAP_RATIO = 1.5;     // sustained over-torque ⇒ bone-snap ("bone-snapping")
const SNAP_HOLD = 0.25;     // seconds over SNAP_RATIO before the snap

class MuscleStrain {
  constructor(joint) {
    if (!(joint in JOINT_TOLERANCE)) throw new Error('chrono-grapple: unknown joint ' + joint);
    this.joint = joint;
    this.tauMax = JOINT_TOLERANCE[joint];
    this.progress = 0;      // 0..1 → tap-out
    this.breakTimer = 0;    // sustained over-torque clock
    this.peakRatio = 0;
  }
  /** torqueNm: this tick's |reaction torque| on the joint (from the torque node).
      escapeNm: defender's counter-torque this tick (escape minigame input). */
  update(torqueNm, dt, escapeNm = 0) {
    const eff = Math.max(0, torqueNm - escapeNm);
    const ratio = eff / this.tauMax;
    if (ratio > this.peakRatio) this.peakRatio = ratio;
    if (ratio >= SNAP_RATIO) this.breakTimer += dt;
    else this.breakTimer = 0;
    if (ratio > DANGER_FLOOR) {
      this.progress = Math.min(1.2, this.progress + (ratio - DANGER_FLOOR) * STRAIN_RATE * dt);
    } else {
      this.progress = Math.max(0, this.progress - RECOVER_RATE * dt);
    }
    return {
      ratio, progress: this.progress,
      tap: this.progress >= 1,
      snap: this.breakTimer >= SNAP_HOLD,
    };
  }
  reset() { this.progress = 0; this.breakTimer = 0; this.peakRatio = 0; }
}

/* ---------------- SubmissionChain: multi-step ground-game transitions ----------------
   Data-driven (like the rank ladder — data, not hardcode). Each step names
   the joint lock to build, the torque band the attacker must HOLD, and the
   dwell time to advance. Defender inputs route to escapes. Terminal steps
   end the chain: tap (submission win) or neutral (escape). */

const CHAINS = {
  armbar: { name: 'Armbar', steps: [
    { id: 'entry', label: 'Clinch entry', dwell: 0.35, lock: null,
      escapes: [{ input: 'sprawl', to: null }] },
    { id: 'isolate', label: 'Isolate the arm', dwell: 0.6, lock: { joint: 'shoulder', type: JOINT.SPHERICAL },
      band: [8, 45], drive: { force: [-70, -40, 0] },
      escapes: [{ input: 'stack', to: null }] },
    { id: 'lock', label: 'Hyperextend the elbow', dwell: 1.1, lock: { joint: 'elbow', type: JOINT.REVOLUTE },
      band: [30, 95], engine: { mode: ENG_MODE.TORQUE, torque: 55, maxTorque: 80 },
      escapes: [{ input: 'hitchhiker', to: null }] },
    { id: 'finish', label: 'Tap out', terminal: 'tap' },
  ]},
  kimura: { name: 'Kimura', steps: [
    { id: 'entry', label: 'Side control', dwell: 0.4, lock: null, escapes: [{ input: 'bridge', to: null }] },
    { id: 'grip', label: 'Figure-four grip', dwell: 0.6, lock: { joint: 'shoulder', type: JOINT.UNIVERSAL },
      band: [10, 50], drive: { force: [-60, -30, 0] },
      escapes: [{ input: 'straighten', to: null }] },
    { id: 'lock', label: 'Rotate the shoulder', dwell: 1.2, lock: { joint: 'shoulder', type: JOINT.REVOLUTE },
      band: [35, 95], engine: { mode: ENG_MODE.TORQUE, torque: 62, maxTorque: 95 },
      escapes: [{ input: 'roll', to: null }] },
    { id: 'finish', label: 'Tap out', terminal: 'tap' },
  ]},
  triangle: { name: 'Triangle choke', steps: [
    { id: 'entry', label: 'Guard pull', dwell: 0.4, lock: null, escapes: [{ input: 'posture', to: null }] },
    { id: 'trap', label: 'Trap arm + head', dwell: 0.7, lock: { joint: 'neck', type: JOINT.PRISMATIC },
      band: [8, 40], drive: { force: [0, -80, 0] },
      escapes: [{ input: 'stack', to: null }] },
    { id: 'lock', label: 'Close the triangle', dwell: 1.3, lock: { joint: 'neck', type: JOINT.PRISMATIC },
      band: [25, 55], drive: { force: [0, -140, 0] },
      escapes: [{ input: 'slam', to: null }] },
    { id: 'finish', label: 'Tap out', terminal: 'tap' },
  ]},
  rear_naked_choke: { name: 'Rear-naked choke', steps: [
    { id: 'entry', label: 'Back take', dwell: 0.4, lock: null, escapes: [{ input: 'handfight', to: null }] },
    { id: 'seatbelt', label: 'Seatbelt control', dwell: 0.6, lock: { joint: 'neck', type: JOINT.SPHERICAL },
      band: [6, 30], drive: { force: [-90, -60, 0] },
      escapes: [{ input: 'shrug', to: null }] },
    { id: 'lock', label: 'Sink the choke', dwell: 1.0, lock: { joint: 'neck', type: JOINT.PRISMATIC },
      band: [20, 55], drive: { force: [0, -120, 0] },
      escapes: [{ input: 'tuck', to: null }] },
    { id: 'finish', label: 'Tap out', terminal: 'tap' },
  ]},
};

class SubmissionChain {
  constructor(chainId) {
    if (!(chainId in CHAINS)) throw new Error('chrono-grapple: unknown chain ' + chainId);
    this.chainId = chainId;
    this.def = CHAINS[chainId];
    this.stepIndex = 0;
    this.dwell = 0;
    this.done = false;
    this.result = null; // 'tap' | 'escape' | null
  }
  get step() { return this.def.steps[this.stepIndex]; }
  get stepId() { return this.step.id; }

  /** Authoritative combat-tick advance. torqueNm: |reaction torque| on the
      step's lock joint this tick. defenderInput: escape attempt id or null.
      Returns { advanced, event } — event ∈ null | 'escape' | 'tap'. */
  stepCombat(dt, { torqueNm = 0, defenderInput = null } = {}) {
    if (this.done) return { advanced: false, event: null };
    const s = this.step;
    if (s.terminal) {
      this.done = true; this.result = s.terminal;
      return { advanced: false, event: s.terminal };
    }
    if (defenderInput && (s.escapes || []).some(e => e.input === defenderInput)) {
      this.done = true; this.result = 'escape';
      return { advanced: false, event: 'escape' };
    }
    const [lo, hi] = s.band || [0, Infinity];
    if (torqueNm >= lo && torqueNm <= hi) this.dwell += dt;
    else this.dwell = Math.max(0, this.dwell - dt * 2); // torque lost: dwell bleeds
    if (this.dwell >= s.dwell) {
      this.stepIndex++;
      this.dwell = 0;
      return { advanced: true, event: null };
    }
    return { advanced: false, event: null };
  }
  reset() { this.stepIndex = 0; this.dwell = 0; this.done = false; this.result = null; }
}

/* ---------------- GrappleRig: bodies + links + servo contract ----------------
   Minimal two-fighter limb rig for a lock: defender torso (kinematic
   anchor) → defender upper arm → defender forearm, plus attacker torso
   anchor. The active chain step builds its lock link + engine on the fly;
   MuscleStrain reads the lock link's torque node every combat tick. */

function limbSegment(mass, len) {
  // capsule-ish: inertia of a rod about its center, diag approx
  const i = (1/12) * mass * len * len;
  return { mass, inertia: [i, i, i * 0.4] };
}

class GrappleRig {
  constructor() {
    this.system = new ChronoSystem({ substeps: 2, iterations: 12 });
    this.bodies = {};
    this.activeLink = null;
    this.activeEngine = null;
    this.strain = null;
    this.strains = new Map();   // joint -> MuscleStrain (persists across steps)
    this.chain = null;
    this.muscles = [];
    this._buildBodies();
  }
  _buildBodies() {
    const S = this.system, B = this.bodies;
    // kinematic anchors (the fighters' torsos during the lock)
    B.defTorso = S.addBody(new ChronoBody({ kinematic: true, pos: [0, 1.1, 0], name: 'defTorso' }));
    B.atkTorso = S.addBody(new ChronoBody({ kinematic: true, pos: [0.35, 1.0, 0], name: 'atkTorso' }));
    // defender arm: shoulder → elbow → wrist
    const up = limbSegment(2.2, 0.32), fo = limbSegment(1.4, 0.30);
    B.defUpper = S.addBody(new ChronoBody({ ...up, pos: [0.12, 0.95, 0], name: 'defUpper' }));
    B.defFore = S.addBody(new ChronoBody({ ...fo, pos: [0.12, 0.66, 0], name: 'defFore' }));
    // defender head (neck locks: triangle / rear-naked choke)
    B.defHead = S.addBody(new ChronoBody({ mass: 5, inertia: [0.06, 0.06, 0.06], pos: [0, 1.48, 0], name: 'defHead' }));
    // base posture links (always on during a grapple: limbs attached to body)
    this._shoulderBase = S.addLink(new ChronoLink(JOINT.SPHERICAL, B.defTorso, B.defUpper,
      { anchorA: [0.12, 0.28, 0], anchorB: [0, 0.16, 0], name: 'shoulder_base' }));
    this._neckBase = S.addLink(new ChronoLink(JOINT.SPHERICAL, B.defTorso, B.defHead,
      { anchorA: [0, 0.32, 0], anchorB: [0, -0.12, 0], name: 'neck_base' }));
    this._elbowBase = S.addLink(new ChronoLink(JOINT.REVOLUTE, B.defUpper, B.defFore,
      { anchorA: [0, -0.16, 0], anchorB: [0, 0.15, 0], name: 'elbow_base' }));
  }
  _clearActiveLock() {
    const S = this.system;
    if (this.activeLink) S.links = S.links.filter(l => l !== this.activeLink);
    if (this.activeEngine) S.engines = S.engines.filter(e => e !== this.activeEngine);
    S.externalForces = [];
    this.activeLink = null; this.activeEngine = null;
  }
  _targetBody(joint) {
    const B = this.bodies;
    if (joint === 'elbow' || joint === 'wrist') return B.defFore;
    if (joint === 'neck') return B.defHead;
    return B.defUpper; // shoulder / everything else on the arm
  }
  _buildStepLock(step) {
    this._clearActiveLock();
    if (!step.lock) return;
    const B = this.bodies, S = this.system;
    const { joint, type } = step.lock;
    const target = this._targetBody(joint);
    // attacker grips the limb AWAY from its center of mass so the pull
    // produces a real moment about the joint (the torque the node reads).
    // The grip anchor is placed AT the limb's current position — zero
    // initial constraint error, so the link transmits the attacker's pull
    // instead of yanking (no Baumgarte transient pumping the torque node).
    const gripLocal = joint === 'neck' ? [0, 0.10, 0] : [0, -0.15, 0];
    const gripWorld = v3add(target.p, qrot(target.q, gripLocal));
    const anchorA = v3sub(gripWorld, B.atkTorso.p); // atkTorso: identity rotation
    const link = new ChronoLink(type, B.atkTorso, target, {
      anchorA, anchorB: [...gripLocal], name: joint + '_lock',
    });
    S.addLink(link);
    this.activeLink = link;
    if (step.engine && type === JOINT.REVOLUTE) {
      const eng = new ChronoEngine(link, { ...step.engine, name: joint + '_engine' });
      S.addEngine(eng);
      this.activeEngine = eng;
    }
    if (step.drive) {
      // attacker's constant pull on the limb (the "control" force)
      S.externalForces.push({
        body: target, force: [...step.drive.force], at: [...gripLocal],
      });
    }
    if (!this.strains.has(joint)) this.strains.set(joint, new MuscleStrain(joint));
    this.strain = this.strains.get(joint);
  }

  startChain(chainId) {
    this.chain = new SubmissionChain(chainId);
    this._buildStepLock(this.chain.step);
    return this.chain.stepId;
  }
  /** Authoritative combat tick. Returns chain events + strain state. */
  stepCombat(dt, { defenderInput = null, escapeTorque = 0 } = {}) {
    if (!this.chain || this.chain.done) return { event: null, idle: true };
    // advance the cosmetic solver a matching fixed step so torque nodes are fresh
    this.system.step(dt);
    const link = this.activeLink || this._elbowBase;
    // TORQUE NODE SELECTION (documented in the research doc):
    // - Arm locks (shoulder/elbow): the attacker's grip link IS the lever,
    //   so the joint torque = attacker's applied torque (engine) + the
    //   grip link's constraint reaction.
    // - Chokes (neck): the damage is axial compression of the anatomical
    //   neck joint, so read neck_base: |axial force| × squeeze lever.
    const step = this.chain.step;
    let torqueNm;
    if (step.lock && step.lock.joint === 'neck') {
      const f = this._neckBase.reactionForce;
      const axis = qrot(this.bodies.defTorso.q, [0, 1, 0]); // spine direction
      torqueNm = Math.abs(f[0]*axis[0] + f[1]*axis[1] + f[2]*axis[2]) * 0.18; // NECK_SQUEEZE_LEVER
      torqueNm += v3len(this._neckBase.reactionTorque);
    } else {
      torqueNm = v3len(link.reactionTorque)
        + (this.activeEngine ? Math.abs(this.activeEngine.lastTorque) : 0);
    }
    const sr = this.strain
      ? this.strain.update(torqueNm, dt, escapeTorque)
      : { ratio: 0, progress: 0, tap: false, snap: false };
    if (sr.snap) { this.chain.done = true; this.chain.result = 'snap'; }
    const cev = sr.snap ? { advanced: false, event: 'snap' }
      : sr.tap ? { advanced: false, event: 'tap' }
      : this.chain.stepCombat(dt, { torqueNm, defenderInput });
    if (cev.event === 'tap' || cev.event === 'snap') { this.chain.done = true; this.chain.result = cev.event; }
    if (cev.advanced && !this.chain.done) this._buildStepLock(this.chain.step);
    return {
      event: cev.event, stepId: this.chain.stepId,
      torqueNm, strainRatio: sr.ratio, progress: sr.progress,
    };
  }
  /** Cosmetic per-frame solve for the servo layer. No-op cost while idle. */
  update(dt) {
    if (!this.chain || this.chain.done) return;
    this.system.step(Math.min(dt, 1/30));
  }
  /** PhysicsServo contract: per-limb PD targets. Null while idle. */
  getServoTargets() {
    if (!this.chain || this.chain.done) return null;
    const step = this.chain.step;
    const targets = {};
    // defender limb goes limp-then-tense with strain (stiffness is the
    // control signal: muscles fight back harder as danger rises)
    const strain = this.strain ? this.strain.progress : 0;
    targets.defFore = {
      joint: 'elbow',
      targetAngle: step.lock && step.lock.joint === 'elbow' ? -2.4 : -0.5,
      stiffness: 30 + 220 * strain,   // muscles fight back as danger rises
      damping: 6,
      driveScale: 0.85,              // mostly servo-driven during the lock
    };
    targets.defUpper = {
      joint: 'shoulder',
      targetAngle: -0.9,
      stiffness: 60 + 120 * strain,
      damping: 8,
      driveScale: 0.7,
    };
    return targets;
  }
  reset() {
    this._clearActiveLock();
    this.chain = null;
    this.strain = null;
    this.strains.clear();
  }
}

/* ---------------- ChronoGrapple facade (integration.js block 8) ---------------- */

class ChronoGrapple {
  constructor() {
    this.rig = new GrappleRig();
    this.ready = true;
  }
  startChain(chainId) { return this.rig.startChain(chainId); }
  stepCombat(dt, opts) { return this.rig.stepCombat(dt, opts); }
  update(dt) { this.rig.update(dt); }
  getServoTargets() { return this.rig.getServoTargets(); }
  reset() { this.rig.reset(); }
}

/* --- BANNON BINDING --- */
// ChronoGrapple — deterministic joint-constraint grappling solver + data-driven submission chains (armbar/kimura/triangle/RNC) with torque-node strain, tap-out + bone-snap.
var CFG = {
  wrapSubmission: true,   // chain onto window._v77StartSubmission: run a Chrono chain in parallel with the engine minigame
  authoritative: false,   // false (default): the engine minigame decides the outcome; Chrono is telemetry + servo targets. true: a Chrono tap ends the match like the engine's own resolution (match lane's call to flip)
  snapDislocates: true,   // a Chrono bone-snap writes victim._limbDamage like the engine's own dislocation code
  escapeTorqueMax: 25,    // N·m of escape torque at full victim stamina (proxy until the escape minigame wires in)
  debug: false,
  /* Engine SUBMISSION position -> WH chain. TUNED mapping (the engine has
     no per-move chain ids yet); the match lane can set attacker._chronoChain
     to a chain id to override per move. */
  chainMap: {
    ARM: 'armbar', LEG: 'triangle', NECK: 'rear_naked_choke', BACK: 'kimura',
    STANDING: 'kimura', GROUNDED: 'armbar',
    ARMBAR: 'armbar', KIMURA: 'kimura', TRIANGLE: 'triangle',
    REAR_NAKED_CHOKE: 'rear_naked_choke', RNC: 'rear_naked_choke',
    CHOKE: 'rear_naked_choke', HEADLOCK: 'triangle'
  }
};
try{
  if (W.BANNON_CHRONOGRAPPLE_CFG && typeof W.BANNON_CHRONOGRAPPLE_CFG === 'object') {
    for (var _k in W.BANNON_CHRONOGRAPPLE_CFG) CFG[_k] = W.BANNON_CHRONOGRAPPLE_CFG[_k];
  }
}catch(e){}
var _stats = { installedAt: 0, chainsStarted: 0, taps: 0, snaps: 0, escapes: 0, steps: 0 };
try{ _stats.installedAt = Date.now(); }catch(e){}
var _active = null; // { grapple, attacker, victim, chainId, startedAt }
var _listeners = [];
var _origSub = null;
var _wrapInstalled = false;

function status(){
  return { ok: true, enabled: _enabled, version: VERSION,
    active: !!_active, chainId: _active ? _active.chainId : null,
    wrapInstalled: _wrapInstalled, authoritative: CFG.authoritative,
    exports: ['ChronoBody', 'ChronoLink', 'ChronoEngine', 'ChronoSpring', 'ChronoSystem', 'MuscleStrain', 'SubmissionChain', 'GrappleRig', 'ChronoGrapple', 'JOINT', 'ENG_MODE', 'JOINT_TOLERANCE', 'CHAINS'] };
}
function stamina01(f){
  try{
    if (!f || f.stamina == null) return 0.5;
    var s = f.stamina;
    if (s > 1.5) s = s / 100;
    return Math.max(0, Math.min(1, s));
  }catch(e){ return 0.5; }
}
function fname(f){ try{ return (f && f.opts && f.opts.name) || ''; }catch(e){ return ''; } }
function emit(ev){
  for (var i = 0; i < _listeners.length; i++) {
    try{ _listeners[i](ev); }catch(e){}
  }
}
function onEvent(cb){
  if (typeof cb !== 'function') return _fail('bad-listener');
  _listeners.push(cb);
  return { ok: true, listeners: _listeners.length };
}
function offEvent(cb){
  var n0 = _listeners.length;
  _listeners = _listeners.filter(function(l){ return l !== cb; });
  return { ok: true, removed: n0 - _listeners.length };
}
function chainForPosition(pos, attacker){
  try{
    if (attacker && typeof attacker._chronoChain === 'string' && CHAINS[attacker._chronoChain]) return attacker._chronoChain;
  }catch(e){}
  var p = String(pos || '').toUpperCase().replace(/[^A-Z0-9_]/g, '');
  if (CFG.chainMap[p]) return CFG.chainMap[p];
  if (p.indexOf('ARM') !== -1 || p.indexOf('BAR') !== -1) return 'armbar';
  if (p.indexOf('LEG') !== -1 || p.indexOf('KNEE') !== -1 || p.indexOf('ANKLE') !== -1) return 'triangle';
  if (p.indexOf('NECK') !== -1 || p.indexOf('CHOKE') !== -1 || p.indexOf('RNC') !== -1) return 'rear_naked_choke';
  if (p.indexOf('BACK') !== -1 || p.indexOf('SHOULDER') !== -1) return 'kimura';
  return 'armbar';
}
function startFor(attacker, victim, pos){
  try{
    if (!_enabled) return _fail('disabled');
    if (!attacker || !victim) return _fail('bad-fighters');
    if (_active) {
      if (_active.attacker === attacker && _active.victim === victim) return _fail('chain-active', { chainId: _active.chainId });
      reset();
    }
    var chainId = chainForPosition(pos, attacker);
    var grapple = new ChronoGrapple();
    var stepId = grapple.startChain(chainId);
    _active = { grapple: grapple, attacker: attacker, victim: victim, chainId: chainId, startedAt: 0 };
    try{ _active.startedAt = Date.now(); }catch(e){}
    _stats.chainsStarted++;
    if (CFG.debug) _warn('[BANNON_CHRONOGRAPPLE] chain started: ' + chainId + ' (' + fname(attacker) + ' on ' + fname(victim) + ')');
    return { ok: true, chainId: chainId, stepId: stepId };
  }catch(e){ return _fail('start-failed', { detail: String(e && e.message || e) }); }
}
function meterEl(){
  try{ return (typeof document !== 'undefined') ? document.getElementById('subMeter') : null; }catch(e){ return null; }
}
function stopEngineMeter(meter){
  // Authoritative mode only: end the engine's minigame interval so the
  // outcome resolves once (mirrors the engine's own cleanup in the tick).
  try{
    if (!meter) return;
    if (meter._subTick) { try{ clearInterval(meter._subTick); }catch(e){} meter._subTick = null; }
    meter._subActive = false;
    if (meter.classList) meter.classList.remove('active');
  }catch(e){}
}
function resolveTap(attacker, victim){
  // Mirror the engine's own tap resolution (v152 SUBMISSION MATCH rule).
  try{
    if (W.MATCH_SETUP && W.MATCH_SETUP.matchType === 'SUBMISSION') {
      if (victim.hp !== undefined) victim.hp = 0;
      if (typeof announce === 'function') announce('TAP OUT', fname(attacker));
    } else if (victim.hp !== undefined) {
      victim.hp = Math.max(0, victim.hp - 120);
    }
  }catch(e){}
}
function applySnap(attacker, victim, chainId){
  try{
    if (!victim._limbDamage) victim._limbDamage = {};
    var neckChain = (chainId === 'triangle' || chainId === 'rear_naked_choke');
    if (neckChain) {
      victim._limbDamage._neckInjury = true;
      victim._limbDamage._t = 0;
      try{ if (typeof announce === 'function') announce('NECK INJURY', fname(victim)); }catch(e){}
    } else {
      victim._limbDamage._dislocated = 'armR';
      victim._limbDamage._t = 0;
      try{ if (typeof announce === 'function') announce('JOINT DISLOCATED', fname(victim)); }catch(e){}
    }
    try{ if (W.spawnSpark) W.spawnSpark(victim.x || 0, 1.0, victim.z || 0, 0xaa0000, 8); }catch(e){}
    try{ if (W.spawnSweat) W.spawnSweat(victim.x || 0, 1.1, victim.z || 0, 10, 1.2); }catch(e){}
    try{ if (W.camShake != null) W.camShake = Math.max(W.camShake || 0, 0.4); }catch(e){}
  }catch(e){}
}
function stepActive(dt, opts){
  try{
    if (!_enabled) return _fail('disabled');
    if (!_active) return { ok: true, idle: true };
    opts = opts || {};
    var stepDt = (typeof dt === 'number' && dt > 0) ? Math.min(dt, 1 / 30) : 1 / 60;
    var escapeTorque = (opts.escapeTorque != null) ? opts.escapeTorque : stamina01(_active.victim) * CFG.escapeTorqueMax;
    var r = _active.grapple.stepCombat(stepDt, { defenderInput: opts.defenderInput || null, escapeTorque: escapeTorque });
    _stats.steps++;
    var meter = meterEl();
    if (meter) {
      try{ meter._chrono = { chainId: _active.chainId, stepId: r.stepId, torqueNm: r.torqueNm, strainRatio: r.strainRatio, progress: r.progress, event: r.event || null }; }catch(e){}
    }
    var out = { ok: true, event: r.event || null, stepId: r.stepId, chainId: _active.chainId,
      torqueNm: r.torqueNm, strainRatio: r.strainRatio, progress: r.progress };
    if (r.event === 'tap') {
      _stats.taps++;
      emit({ type: 'tap', chainId: _active.chainId, attacker: _active.attacker, victim: _active.victim, progress: r.progress });
      if (CFG.authoritative) { resolveTap(_active.attacker, _active.victim); stopEngineMeter(meter); }
      reset();
    } else if (r.event === 'snap') {
      _stats.snaps++;
      emit({ type: 'snap', chainId: _active.chainId, attacker: _active.attacker, victim: _active.victim, torqueNm: r.torqueNm });
      if (CFG.snapDislocates) applySnap(_active.attacker, _active.victim, _active.chainId);
      reset();
    } else if (r.event === 'escape') {
      _stats.escapes++;
      emit({ type: 'escape', chainId: _active.chainId, attacker: _active.attacker, victim: _active.victim });
      reset();
    }
    return out;
  }catch(e){ return _fail('step-failed', { detail: String(e && e.message || e) }); }
}
/* Defender escape input (the escape minigame's call): routes into the
   chain's escape table for the current step. Uses a real combat tick —
   dt=0 would divide by zero in the solver's torque nodes. */
function escape(input){
  if (!_active) return { ok: true, idle: true };
  return stepActive(1 / 60, { defenderInput: input });
}
function getServoTargets(){
  try{
    if (!_active) return null;
    return _active.grapple.getServoTargets();
  }catch(e){ return null; }
}
function state(){
  if (!_active) return { ok: true, active: false };
  var t = null;
  try{ t = _active.grapple.getServoTargets(); }catch(e){}
  return { ok: true, active: true, chainId: _active.chainId,
    stepId: _active.grapple.rig.chain ? _active.grapple.rig.chain.stepId : null,
    progress: _active.grapple.rig.strain ? _active.grapple.rig.strain.progress : 0,
    attacker: fname(_active.attacker), victim: fname(_active.victim),
    servoTargets: t };
}
function reset(){
  try{
    if (_active) { try{ _active.grapple.reset(); }catch(e){} }
    _active = null;
    var meter = meterEl();
    if (meter) { try{ meter._chrono = null; }catch(e){} }
    return { ok: true };
  }catch(e){ return _fail('reset-failed', { detail: String(e && e.message || e) }); }
}
/* Wrap window._v77StartSubmission (chains onto whatever is current — the
   engine itself already wraps it once at line ~43885). The original runs
   first and stays authoritative for the outcome; the Chrono chain runs in
   parallel for strain + servo targets + telemetry. */
function installWrap(){
  try{
    if (_wrapInstalled) return { ok: true, reason: 'already-installed' };
    var cur = W._v77StartSubmission;
    if (typeof cur !== 'function') return _fail('no-submission-fn');
    if (cur.__chronograpple) { _wrapInstalled = true; return { ok: true, reason: 'already-installed' }; }
    _origSub = cur;
    var wrapped = function(attacker, victim, type){
      var r = _origSub.apply(this, arguments);
      try{
        if (_enabled && CFG.wrapSubmission && type !== 'PIN' && attacker && victim) {
          var pos = null;
          try{ pos = attacker.grapplePos || attacker._subPos || null; }catch(e){}
          startFor(attacker, victim, pos);
        }
      }catch(e){}
      return r;
    };
    wrapped.__chronograpple = 1;
    wrapped.__chronograppleOrig = _origSub;
    W._v77StartSubmission = wrapped;
    _wrapInstalled = true;
    return { ok: true };
  }catch(e){ return _fail('wrap-failed', { detail: String(e && e.message || e) }); }
}
function removeWrap(){
  try{
    if (!_wrapInstalled) return { ok: true, reason: 'not-installed' };
    if (_origSub && W._v77StartSubmission && W._v77StartSubmission.__chronograpple) W._v77StartSubmission = _origSub;
    _origSub = null;
    _wrapInstalled = false;
    return { ok: true };
  }catch(e){ return _fail('unwrap-failed', { detail: String(e && e.message || e) }); }
}

function selfTest(){
  var results = [];
  function chk(name, ok, detail){ results.push({ name: name, ok: !!ok, detail: detail || '' }); }
  var DT = 1 / 60;
  function vlen(v){ return Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]); }
  function sysNoGravity(){ return new ChronoSystem({ substeps: 2, iterations: 12, gravity: [0, 0, 0] }); }
  /* — WH suite (game/tests/chrono-grapple.test.mjs, 18 checks) — */
  try{
    var S = sysNoGravity();
    var A = S.addBody(new ChronoBody({ kinematic: true, pos: [0, 0, 0] }));
    var B = S.addBody(new ChronoBody({ mass: 1, inertia: [1, 1, 1], pos: [1, 0, 0] }));
    B.v = [2, 0, 0];
    S.addLink(new ChronoLink(JOINT.FIXED, A, B, {}));
    for (var i = 0; i < 120; i++) S.step(DT);
    chk('FIXED welds bodies', vlen(B.p) < 0.02 && vlen(B.v) < 0.05, '|p|=' + vlen(B.p).toFixed(3));
  }catch(e){ chk('FIXED', false, String(e)); }
  try{
    var S2 = sysNoGravity();
    var A2 = S2.addBody(new ChronoBody({ kinematic: true, pos: [0, 0, 0] }));
    var B2 = S2.addBody(new ChronoBody({ mass: 1, inertia: [1, 1, 1], pos: [0.5, 0, 0] }));
    S2.addLink(new ChronoLink(JOINT.SPHERICAL, A2, B2, { anchorA: [0.5, 0, 0], anchorB: [0, 0, 0] }));
    B2.w = [0, 0, 3];
    for (var i2 = 0; i2 < 60; i2++) S2.step(DT);
    chk('SPHERICAL holds position, frees rotation', vlen([B2.p[0] - 0.5, B2.p[1], B2.p[2]]) < 0.02 && Math.abs(vlen(B2.w) - 3) < 0.2);
  }catch(e){ chk('SPHERICAL', false, String(e)); }
  try{
    var S3 = sysNoGravity();
    var A3 = S3.addBody(new ChronoBody({ kinematic: true, pos: [0, 0, 0] }));
    var B3 = S3.addBody(new ChronoBody({ mass: 1, inertia: [1, 1, 1], pos: [0, 0, 0] }));
    var link3 = S3.addLink(new ChronoLink(JOINT.REVOLUTE, A3, B3, {}));
    B3.w = [3, 2, 0];
    for (var i3 = 0; i3 < 60; i3++) S3.step(DT);
    var offAxisDead = Math.abs(B3.w[0]) < 0.15 && Math.abs(B3.w[1]) < 0.15;
    B3.w = [0, 0, 3];
    for (var j3 = 0; j3 < 60; j3++) S3.step(DT);
    chk('REVOLUTE isolates the hinge', offAxisDead && Math.abs(link3.angle - 3.0) < 0.3, 'angle=' + link3.angle.toFixed(2));
  }catch(e){ chk('REVOLUTE', false, String(e)); }
  try{
    var S4 = sysNoGravity();
    var A4 = S4.addBody(new ChronoBody({ kinematic: true, pos: [0, 0, 0] }));
    var B4 = S4.addBody(new ChronoBody({ mass: 1, inertia: [1, 1, 1], pos: [0, 0, 0] }));
    var link4 = S4.addLink(new ChronoLink(JOINT.REVOLUTE, A4, B4, {}));
    S4.addEngine(new ChronoEngine(link4, { mode: ENG_MODE.SPEED, targetSpeed: 2, maxTorque: 50, kp: 40 }));
    for (var i4 = 0; i4 < 60; i4++) S4.step(DT);
    chk('ChronoEngine SPEED reaches target', Math.abs(link4.hingeRelVel() - 2) < 0.15, 'vel=' + link4.hingeRelVel().toFixed(2));
  }catch(e){ chk('ChronoEngine', false, String(e)); }
  try{
    var S5 = sysNoGravity();
    var A5 = S5.addBody(new ChronoBody({ mass: 1, inertia: [1, 1, 1], pos: [-1, 0, 0] }));
    var B5 = S5.addBody(new ChronoBody({ mass: 1, inertia: [1, 1, 1], pos: [1, 0, 0] }));
    S5.addSpring(new ChronoSpring(A5, B5, { restLength: 0.5, stiffness: 60, damping: 4 }));
    var d0 = vlen([B5.p[0] - A5.p[0], B5.p[1] - A5.p[1], B5.p[2] - A5.p[2]]);
    for (var i5 = 0; i5 < 120; i5++) S5.step(DT);
    var d1 = vlen([B5.p[0] - A5.p[0], B5.p[1] - A5.p[1], B5.p[2] - A5.p[2]]);
    chk('ChronoSpring contracts to rest length', d1 < d0 * 0.7, d0.toFixed(2) + ' -> ' + d1.toFixed(2));
  }catch(e){ chk('ChronoSpring', false, String(e)); }
  try{
    var S6 = new ChronoSystem({ substeps: 2, iterations: 12 });
    var A6 = S6.addBody(new ChronoBody({ kinematic: true, pos: [0, 1, 0] }));
    var B6 = S6.addBody(new ChronoBody({ mass: 2, inertia: [1, 1, 1], pos: [0, 0, 0] }));
    S6.addLink(new ChronoLink(JOINT.FIXED, A6, B6, { anchorA: [0, -1, 0], anchorB: [0, 0, 0] }));
    for (var i6 = 0; i6 < 120; i6++) S6.step(DT);
    var F = vlen(S6.links[0].reactionForce);
    chk('torque node reports weight as reaction force', Math.abs(F - 2 * 9.81) < 2.5, 'F=' + F.toFixed(2));
  }catch(e){ chk('torque node', false, String(e)); }
  try{
    var run = function(){
      var rig = new GrappleRig();
      rig.startChain('armbar');
      for (var i = 0; i < 30; i++) rig.stepCombat(DT, {});
      return JSON.stringify(rig.system.bodies.map(function(b){ return b.snapshot(); }));
    };
    chk('determinism: identical runs, identical snapshots', run() === run());
  }catch(e){ chk('determinism', false, String(e)); }
  try{
    var m = new MuscleStrain('elbow');
    m.update(10, DT);
    var p0 = m.progress;
    for (var i7 = 0; i7 < 120; i7++) m.update(60, DT);
    var p1 = m.progress;
    for (var j7 = 0; j7 < 600; j7++) m.update(10, DT);
    chk('MuscleStrain accumulates + recovers', p0 === 0 && p1 > 0.2 && m.progress < 0.05, 'p ' + p0 + ' -> ' + p1.toFixed(2) + ' -> ' + m.progress.toFixed(3));
  }catch(e){ chk('MuscleStrain recover', false, String(e)); }
  try{
    var tap = new MuscleStrain('elbow'), r;
    for (var i8 = 0; i8 < 300; i8++) r = tap.update(60, DT);
    var snap = new MuscleStrain('elbow');
    for (var j8 = 0; j8 < 20; j8++) r = snap.update(120, DT);
    chk('MuscleStrain taps on progress, snaps on over-torque', tap.progress >= 1 && r.snap);
  }catch(e){ chk('MuscleStrain tap/snap', false, String(e)); }
  try{
    var ma = new MuscleStrain('elbow'), mb = new MuscleStrain('elbow');
    for (var i9 = 0; i9 < 120; i9++) { ma.update(60, DT, 0); mb.update(60, DT, 30); }
    chk('escape torque reduces strain', mb.progress < ma.progress, mb.progress.toFixed(2) + ' < ' + ma.progress.toFixed(2));
  }catch(e){ chk('MuscleStrain escape', false, String(e)); }
  try{
    var c = new SubmissionChain('armbar');
    for (var i10 = 0; i10 < 30; i10++) c.stepCombat(DT, { torqueNm: 0 });
    var adv = (c.stepId === 'isolate');
    c.stepCombat(DT, { torqueNm: 0 });
    var bled = (c.dwell === 0);
    for (var j10 = 0; j10 < 40; j10++) c.stepCombat(DT, { torqueNm: 20 });
    chk('SubmissionChain advances in-band, bleeds out-of-band', adv && bled && c.stepId === 'lock', 'step=' + c.stepId);
  }catch(e){ chk('SubmissionChain advance', false, String(e)); }
  try{
    var c2 = new SubmissionChain('armbar');
    var r2 = c2.stepCombat(DT, { defenderInput: 'sprawl' });
    chk('SubmissionChain escape input ends the chain', r2.event === 'escape' && c2.done);
  }catch(e){ chk('SubmissionChain escape', false, String(e)); }
  try{
    var c3 = new SubmissionChain('armbar');
    c3.stepIndex = 3;
    chk('SubmissionChain terminal step fires tap', c3.stepCombat(DT, {}).event === 'tap');
  }catch(e){ chk('SubmissionChain terminal', false, String(e)); }
  try{
    var rig = new GrappleRig();
    rig.startChain('armbar');
    var ev = null, last = null;
    for (var i11 = 0; i11 < 400 && !ev; i11++) { last = rig.stepCombat(DT, {}); ev = last.event; }
    chk('GrappleRig armbar runs to tap', ev === 'tap' && last.progress > 0.3, 'ev=' + ev + ' progress=' + (last ? last.progress.toFixed(2) : '?'));
  }catch(e){ chk('GrappleRig armbar', false, String(e)); }
  try{
    var allTap = true, which = '';
    var ids = ['armbar', 'kimura', 'triangle', 'rear_naked_choke'];
    for (var ci = 0; ci < ids.length; ci++) {
      var rg = new GrappleRig();
      rg.startChain(ids[ci]);
      var ev2 = null;
      for (var i12 = 0; i12 < 600 && !ev2; i12++) ev2 = rg.stepCombat(DT, {}).event;
      if (ev2 !== 'tap') { allTap = false; which = ids[ci]; }
    }
    chk('all four chains reach tap', allTap, allTap ? '' : ('failed: ' + which));
  }catch(e){ chk('all chains', false, String(e)); }
  try{
    var rig2 = new GrappleRig();
    rig2.startChain('armbar');
    for (var i13 = 0; i13 < 25; i13++) rig2.stepCombat(DT, {});
    var r13 = rig2.stepCombat(DT, { defenderInput: 'stack' });
    chk('GrappleRig escape during isolate ends the chain', r13.event === 'escape');
  }catch(e){ chk('GrappleRig escape', false, String(e)); }
  try{
    var rig3 = new GrappleRig();
    var n0 = (rig3.getServoTargets() === null);
    rig3.startChain('armbar');
    rig3.stepCombat(DT, {});
    var t = rig3.getServoTargets();
    var live = !!(t && t.defFore && t.defUpper && typeof t.defFore.stiffness === 'number');
    rig3.reset();
    chk('servo contract null/live/null', n0 && live && rig3.getServoTargets() === null);
  }catch(e){ chk('servo contract', false, String(e)); }
  try{
    var g = new ChronoGrapple();
    var ready = !!g.ready;
    g.startChain('kimura');
    var tg = g.getServoTargets();
    g.reset();
    chk('ChronoGrapple facade exposes the rig API', ready && !!(tg && tg.defFore) && g.getServoTargets() === null);
  }catch(e){ chk('facade', false, String(e)); }
  /* — Bannon binding checks — */
  try{
    chk('chain map covers engine positions',
      chainForPosition('ARM') === 'armbar' && chainForPosition('NECK') === 'rear_naked_choke' &&
      chainForPosition('LEG') === 'triangle' && chainForPosition('BACK') === 'kimura' &&
      chainForPosition('???') === 'armbar');
  }catch(e){ chk('chain map', false, String(e)); }
  try{
    var bad = startFor(null, null, 'ARM');
    chk('startFor rejects bad fighters honestly', !bad.ok && bad.reason === 'bad-fighters', 'reason=' + bad.reason);
  }catch(e){ chk('startFor guards', false, String(e)); }
  try{
    var atk = { opts: { name: 'A' }, stamina: 80, grapplePos: 'ARM' };
    var vic = { opts: { name: 'V' }, stamina: 80, hp: 400 };
    var s0 = startFor(atk, vic, 'ARM');
    var busy = startFor(atk, vic, 'ARM');
    var stepped = stepActive(1 / 60, {});
    var st = state();
    var cleaned = reset();
    chk('start/step/state/reset round-trip', s0.ok && s0.chainId === 'armbar' && !busy.ok && busy.reason === 'chain-active' &&
      stepped.ok && st.active && st.chainId === 'armbar' && cleaned.ok && !state().active,
      'start=' + s0.chainId + ' step=' + (stepped.stepId || '?'));
  }catch(e){ chk('binding round-trip', false, String(e)); }
  try{
    var sawTap = false;
    var seen = onEvent(function(ev){ if (ev.type === 'tap') sawTap = true; });
    var atk2 = { opts: { name: 'A' }, stamina: 0, grapplePos: 'ARM' };
    var vic2 = { opts: { name: 'V' }, stamina: 0, hp: 400 };
    startFor(atk2, vic2, 'ARM');
    var evT = null;
    for (var i14 = 0; i14 < 600 && !evT; i14++) evT = stepActive(1 / 60, {}).event;
    reset();
    chk('tap event fires through the binding + listeners', evT === 'tap' && sawTap && seen.ok, 'ev=' + evT);
  }catch(e){ chk('tap event', false, String(e)); }
  var pass = 0;
  for (var k = 0; k < results.length; k++) if (results[k].ok) pass++;
  return { pass: pass, fail: results.length - pass, total: results.length, results: results };
}

var NS = {
  version: VERSION,
  enabled: _enabled,
  cfg: CFG,
  CHRONO_GRAPPLE_VERSION: CHRONO_GRAPPLE_VERSION,
  ChronoBody: ChronoBody,
  ChronoLink: ChronoLink,
  ChronoEngine: ChronoEngine,
  ChronoSpring: ChronoSpring,
  ChronoSystem: ChronoSystem,
  MuscleStrain: MuscleStrain,
  SubmissionChain: SubmissionChain,
  GrappleRig: GrappleRig,
  ChronoGrapple: ChronoGrapple,
  JOINT: JOINT,
  ENG_MODE: ENG_MODE,
  JOINT_TOLERANCE: JOINT_TOLERANCE,
  CHAINS: CHAINS,
  chainForPosition: chainForPosition,
  startFor: startFor,
  stepActive: stepActive,
  escape: escape,
  getServoTargets: getServoTargets,
  state: state,
  reset: reset,
  onEvent: onEvent,
  offEvent: offEvent,
  installWrap: installWrap,
  removeWrap: removeWrap,
  stats: _stats,
  status: status,
  selfTest: selfTest,
  enable: function(){ _enabled = true; NS.enabled = true; if (CFG.wrapSubmission) installWrap(); return { ok: true }; },
  disable: function(){ _enabled = false; NS.enabled = false; try{ reset(); }catch(e){} removeWrap(); return { ok: true }; }
};
W.BANNON_CHRONOGRAPPLE = NS;
/* Install the submission wrap at load when the engine's submission entry
   point already exists (it does on web-upgrade: defined before the module
   splice point). If it is absent, the hub retries at its own install. */
try{ if (CFG.wrapSubmission) installWrap(); }catch(e){}

})();
// === BANNON_CHRONOGRAPPLE — END ===
