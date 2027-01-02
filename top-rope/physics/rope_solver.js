// Top Rope rope / mat / apron solver tuning + XPBD chain solver.
// Muse Fringe, Jan 1 2027. Lane 4/5 (rope/physics solver).
//
// WHY THIS EXISTS
// Owner verdict on v1054 (Jan 1 2027): ropes spread into a big unnatural
// oval on ring entry, no real physics. This module replaces oval-style
// spread (whole-side sine/ellipse displacement) with:
//   1. A real pre-tensioned XPBD rope chain per rope (25 nodes = held
//      2K26 rig bones, 0.208 m spacing), distance constraints with
//      physical compliance, small substeps (Macklin et al. 2019).
//   2. Entry spread as a LOCALIZED, capped, critically damped separation
//      field (Gaussian, sigma 0.22 m around the body), never a whole-side
//      oval. Max per-rope displacement is hard-capped.
//   3. Body contact on the held Havok capsule (r 0.099 m, restitution
//      0.3984, friction 0) for rebound; the chain supplies bow/sag/waves.
//   4. Mat as the held 50 kg prismatic body, travel limited to +-0.08 m,
//      with tuned spring/damper (no stiffness exists in 2K data files).
//
// SOURCE TRUTH (no fake claims)
// HELD from 2K data (top-rope/docs/decoded/2k-physics/
// rope_physics_summary.json): capsule r/length, restitution, friction,
// post r, mat mass + prismatic limit, rig bones/spacing/heights/diameter.
// MEASURED from the 2K26 kit (docs/GAP_LIST_ROPES_VIOLENCE.md item 1):
// sag ~0.056 m, thrown-body bow ~0.2 m, snap-back ~1 s.
// NO stiffness/damping/tension value exists in any 2K22/2K26 data file
// (compiled engine code). Every stiffness/damping/tension number below
// is TUNED by this lane's harness against the held + measured envelope
// and real-ring references, and is labelled TUNED. It is not 2K source.
//
// METHOD (pre-done, public): Havok's solver is velocity-based PGS with
// Baumgarte tau/damping (havok.com/blog/how-havoks-constraint-solver-
// works-pgs-baumgarte). For a chain that must hold length under load,
// XPBD compliance (Macklin, Mueller, Chentanez 2016) + many small
// substeps with few iterations each (Macklin et al. 2019, "Small Steps")
// gives stiffness in physical units, independent of step/iteration
// count. PGS equivalents (ERP/CFM, tau/damping) for the same k/c are
// exported in PGS_EQUIVALENTS for engines running a Havok-style solver.

'use strict';

const HELD = Object.freeze({
  // 2K22 ring_break.hkt live rope capsules + material
  capsuleRadiusM: 0.099,
  capsuleLengthM: 5.8,
  restitution: 0.3984,
  friction: 0.0,
  // 2K22 posts
  postRadiusM: 0.0834,
  postFriction: 0.2988,
  postRestitution: 0.7969,
  // 2K22 ring.hkt RB_RingTop prismatic mat
  matMassKg: 50,
  matTravelM: 0.08,
  matFriction: 0.5,
  matRestitution: 0.3984,
  // 2K26 rope rig
  bones: 25,
  boneSpacingM: 0.208,
  heightsM: [0.4531, 0.9031, 1.3531],
  diameterM: 0.0322,
  // Measured 2K26 kit behaviour (GAP_LIST_ROPES_VIOLENCE.md)
  measuredSagM: 0.056,
  measuredBowM: 0.2,
  measuredSnapBackS: 1.0,
});

// TUNED values. Each was set by tools/rope_solver_harness.js against the
// targets in docs/ROPE_SOLVER_TUNING_JAN1.md. None is a 2K source value.
const TUNED = Object.freeze({
  // Rope chain
  pretensionN: 1200,          // ~247 lbf; real-ring refs cite 175-225 lbf
                              // working tension; raised so a firm hand
                              // press stays near 2 in (see tuning doc).
  axialStiffnessEA_N: 220000, // effective EA of cable+cover+turnbuckle give
  linearMassKgPerM: 1.1,      // visual mass: sets sag + wave speed together
  bendComplianceMPerN: 1.0e-5, // 2nd-neighbour distance compliance (anti-kink)
  turnbuckleComplianceMPerN: 4.0e-6, // end-anchor give (~4 mm at 1000 N)
  velocityDampingPerS: 2.2,   // exp damping rate; snap-back settles < 1 s
  // Solver stepping (small steps: many substeps, few iterations each)
  substepsPerFrame: 40,       // at 60 Hz -> h = 1/2400 s; stiff chain needs small steps (sweep in tuning doc)
  iterationsPerSubstep: 2,
  expectedDeltaTimeS: 1 / 60, // Havok m_expectedDeltaTime analogue
  // Entry spread (the anti-oval fix)
  entrySigmaM: 0.22,          // Gaussian width around the entering body
  entryMaxPerRopeM: 0.09,     // hard cap per rope; total gap gain <= 0.18 m
  entryStiffnessNPerM: 2600,  // per-node spring toward spread target
  entryDampingRatio: 1.0,     // critically damped: no oscillation/oval bloom
  // Body contact (capsule geometry/material are HELD; stiffness TUNED)
  contactStiffnessNPerM: 45000, // soft body-lean coupling only
  contactDampingRatio: 0.55,
  // Whip impact: held capsule restitution sets rebound; this fraction of
  // the impact impulse drives rope bow (rest goes to body rotation/mat).
  whipImpulseCoupling: 0.06,
  whipContactDurationS: 0.25,
  // Mat (mass/travel HELD; spring TUNED)
  matStiffnessNPerM: 90000,
  matDampingRatio: 0.28,
  matStopStiffnessNPerM: 420000, // progressive stop before the +-0.08 limit
  matStopEngageM: 0.055,
  // Apron: no held apron physics data; rigid platform, mat friction.
  apronStiffnessNPerM: 900000,
  apronDampingRatio: 0.5,
});

// Derived chain constants.
const SPAN_M = (HELD.bones - 1) * HELD.boneSpacingM; // 4.992 m post to post
const SEG_K = TUNED.axialStiffnessEA_N / HELD.boneSpacingM; // N/m per segment
const SEG_COMPLIANCE = 1 / SEG_K; // m/N, XPBD alpha
const REST_SEG_M =
  HELD.boneSpacingM * (1 - TUNED.pretensionN / TUNED.axialStiffnessEA_N);
const NODE_MASS_KG = TUNED.linearMassKgPerM * HELD.boneSpacingM;

// PGS / Baumgarte equivalents for a Havok-style velocity solver, from the
// same tuned k/c (ODE/Catto soft-constraint relations):
//   CFM = 1 / (dt*k + c),  ERP = dt*k / (dt*k + c)
//   tau ~ ERP / dt (position-error rate), damping ~ c / (k*dt) style term.
// Havok scales tau with dt^2 and damping with dt, so retune per timestep
// or enable m_adjustSolverSettingsBasedOnTimestep with
// m_expectedDeltaTime = 1/60 (havok.com PGS/Baumgarte deep dive).
function pgsEquivalents(kNPerM, dampingRatio, massKg, dtS) {
  const c = 2 * dampingRatio * Math.sqrt(kNPerM * massKg);
  const dt = dtS || TUNED.expectedDeltaTimeS;
  return {
    stiffnessNPerM: kNPerM,
    dampingNsPerM: c,
    cfm: 1 / (dt * kNPerM + c),
    erp: (dt * kNPerM) / (dt * kNPerM + c),
    tauPerS: (dt * kNPerM) / (dt * kNPerM + c) / dt,
    solverIterations: 10, // PGS rows for a 25-node chain; XPBD path uses
                          // 40 substeps x 2 iterations instead (small steps)
  };
}

const PGS_EQUIVALENTS = Object.freeze({
  ropeSegment: pgsEquivalents(SEG_K, 0.05, NODE_MASS_KG),
  entrySpread: pgsEquivalents(TUNED.entryStiffnessNPerM, 1.0, NODE_MASS_KG),
  bodyContact: pgsEquivalents(
    TUNED.contactStiffnessNPerM, TUNED.contactDampingRatio, 100),
  mat: pgsEquivalents(TUNED.matStiffnessNPerM, TUNED.matDampingRatio,
    HELD.matMassKg + 100),
});

// One rope: 25 nodes in 3D, XPBD distance + bend constraints, end nodes
// anchored to the posts through turnbuckle compliance. Flat typed arrays,
// no allocation in the step loop (12 ropes must stay well under 1 ms/frame
// at 40 substeps x 2 iterations; measured in the harness report).
class RopeChain {
  // origin: [x,y,z] of node 0 anchor; dir: unit span direction.
  constructor(origin, dir, opts) {
    const o = opts || {};
    this.n = HELD.bones;
    this.origin = origin.slice();
    this.dir = dir.slice();
    this.heightM = origin[1];
    const n = this.n;
    this.px = new Float64Array(n); this.py = new Float64Array(n);
    this.pz = new Float64Array(n);
    this.ox = new Float64Array(n); this.oy = new Float64Array(n);
    this.oz = new Float64Array(n);
    this.vx = new Float64Array(n); this.vy = new Float64Array(n);
    this.vz = new Float64Array(n);
    this.rx = new Float64Array(n); this.ry = new Float64Array(n);
    this.rz = new Float64Array(n); // rest-line positions
    for (let i = 0; i < n; i++) {
      const a = i * HELD.boneSpacingM;
      this.rx[i] = this.px[i] = origin[0] + dir[0] * a;
      this.ry[i] = this.py[i] = origin[1] + dir[1] * a;
      this.rz[i] = this.pz[i] = origin[2] + dir[2] * a;
    }
    this.anchor0 = [this.px[0], this.py[0], this.pz[0]];
    this.anchor1 = [this.px[n - 1], this.py[n - 1], this.pz[n - 1]];
    this.lambdaSeg = new Float64Array(n - 1);
    this.lambdaBend = new Float64Array(n - 2);
    this.lambdaAnchor = new Float64Array(2);
    this.gravity = o.gravity !== undefined ? o.gravity : -9.81;
    this.externalForces = []; // {node, force:[x,y,z]} applied each substep
    this.spread = null; // {centerAlongM, axis:[x,y,z], amplitudeM}
    // Tuning overrides (harness sweeps); defaults are the shipped TUNED set.
    const ea = o.axialStiffnessEA_N || TUNED.axialStiffnessEA_N;
    const pre = o.pretensionN || TUNED.pretensionN;
    this.segCompliance = HELD.boneSpacingM / ea;
    this.restSegM = HELD.boneSpacingM * (1 - pre / ea);
    this.nodeMassKg = (o.linearMassKgPerM || TUNED.linearMassKgPerM) *
      HELD.boneSpacingM;
    this.invMass = 1 / this.nodeMassKg;
    this.substeps = o.substepsPerFrame || TUNED.substepsPerFrame;
    this.iterations = o.iterationsPerSubstep || TUNED.iterationsPerSubstep;
    this.dampingPerS = o.velocityDampingPerS !== undefined
      ? o.velocityDampingPerS : TUNED.velocityDampingPerS;
    this.bendCompliance = o.bendComplianceMPerN !== undefined
      ? o.bendComplianceMPerN : TUNED.bendComplianceMPerN;
    this.anchorCompliance = o.turnbuckleComplianceMPerN !== undefined
      ? o.turnbuckleComplianceMPerN : TUNED.turnbuckleComplianceMPerN;
    // Public pos/vel views, synced after each step() for renderers/tests.
    this.pos = []; this.vel = [];
    for (let i = 0; i < n; i++) { this.pos.push([0, 0, 0]); this.vel.push([0, 0, 0]); }
    this.syncViews();
  }

  nodeAlongM(i) { return i * HELD.boneSpacingM; }

  // LOD: ropes nobody is touching only need sag/wave motion; contacted
  // ropes (entry, lean, whip, springboard) run full rate.
  setQuality(q) {
    if (q === 'idle') { this.substeps = 10; this.iterations = 1; }
    else { this.substeps = TUNED.substepsPerFrame; this.iterations = TUNED.iterationsPerSubstep; }
  }

  syncViews() {
    for (let i = 0; i < this.n; i++) {
      this.pos[i][0] = this.px[i]; this.pos[i][1] = this.py[i];
      this.pos[i][2] = this.pz[i];
      this.vel[i][0] = this.vx[i]; this.vel[i][1] = this.vy[i];
      this.vel[i][2] = this.vz[i];
    }
  }

  step(dt) {
    const h = dt / this.substeps;
    for (let s = 0; s < this.substeps; s++) this.substep(h);
    this.syncViews();
  }

  substep(h) {
    const n = this.n, w = this.invMass;
    const dampF = Math.exp(-this.dampingPerS * h);
    const gh = this.gravity * h;
    for (let i = 0; i < n; i++) {
      this.vx[i] *= dampF;
      this.vy[i] = (this.vy[i] + gh) * dampF;
      this.vz[i] *= dampF;
      this.ox[i] = this.px[i]; this.oy[i] = this.py[i]; this.oz[i] = this.pz[i];
      this.px[i] += this.vx[i] * h;
      this.py[i] += this.vy[i] * h;
      this.pz[i] += this.vz[i] * h;
    }
    const wh2 = w * h * h;
    for (const ef of this.externalForces) {
      const i = ef.node, f = ef.force;
      this.px[i] += f[0] * wh2;
      this.py[i] += f[1] * wh2;
      this.pz[i] += f[2] * wh2;
    }
    if (this.spread) {
      // Localized Gaussian separation field, hard-capped, critically
      // damped. This is the anti-oval entry spread: displacement dies
      // within ~0.5 m of the body instead of bowing the whole side.
      const kS = TUNED.entryStiffnessNPerM;
      const cS = 2 * TUNED.entryDampingRatio *
        Math.sqrt(kS * this.nodeMassKg);
      const amp = Math.max(-TUNED.entryMaxPerRopeM,
        Math.min(TUNED.entryMaxPerRopeM, this.spread.amplitudeM));
      const ax = this.spread.axis;
      const twoSigma2 = 2 * TUNED.entrySigmaM * TUNED.entrySigmaM;
      for (let i = 0; i < n; i++) {
        const d = this.nodeAlongM(i) - this.spread.centerAlongM;
        const g = amp * Math.exp(-(d * d) / twoSigma2);
        const fx = kS * (this.rx[i] + ax[0] * g - this.px[i]) - cS * this.vx[i];
        const fy = kS * (this.ry[i] + ax[1] * g - this.py[i]) - cS * this.vy[i];
        const fz = kS * (this.rz[i] + ax[2] * g - this.pz[i]) - cS * this.vz[i];
        this.px[i] += fx * wh2;
        this.py[i] += fy * wh2;
        this.pz[i] += fz * wh2;
      }
    }
    this.lambdaSeg.fill(0);
    this.lambdaBend.fill(0);
    this.lambdaAnchor.fill(0);
    const alphaSeg = this.segCompliance / (h * h);
    const alphaBend = this.bendCompliance / (h * h);
    const alphaAnchor = this.anchorCompliance / (h * h);
    const px = this.px, py = this.py, pz = this.pz;
    const restSeg = this.restSegM, restBend = 2 * this.restSegM;
    const denomSeg = 2 * w + alphaSeg, denomBend = 2 * w + alphaBend;
    for (let it = 0; it < this.iterations; it++) {
      for (let i = 0; i < n - 1; i++) {
        const j = i + 1;
        const dx = px[j] - px[i], dy = py[j] - py[i], dz = pz[j] - pz[i];
        const len = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-9;
        const dL = (-(len - restSeg) - alphaSeg * this.lambdaSeg[i]) / denomSeg;
        this.lambdaSeg[i] += dL;
        const sc = w * dL / len;
        px[i] -= sc * dx; py[i] -= sc * dy; pz[i] -= sc * dz;
        px[j] += sc * dx; py[j] += sc * dy; pz[j] += sc * dz;
      }
      for (let i = 0; i < n - 2; i++) {
        const j = i + 2;
        const dx = px[j] - px[i], dy = py[j] - py[i], dz = pz[j] - pz[i];
        const len = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-9;
        const dL = (-(len - restBend) - alphaBend * this.lambdaBend[i]) / denomBend;
        this.lambdaBend[i] += dL;
        const sc = w * dL / len;
        px[i] -= sc * dx; py[i] -= sc * dy; pz[i] -= sc * dz;
        px[j] += sc * dx; py[j] += sc * dy; pz[j] += sc * dz;
      }
      this.solveAnchor(0, this.anchor0, alphaAnchor);
      this.solveAnchor(n - 1, this.anchor1, alphaAnchor);
    }
    const invH = 1 / h;
    for (let i = 0; i < n; i++) {
      this.vx[i] = (this.px[i] - this.ox[i]) * invH;
      this.vy[i] = (this.py[i] - this.oy[i]) * invH;
      this.vz[i] = (this.pz[i] - this.oz[i]) * invH;
    }
  }

  solveAnchor(i, anchor, alphaTilde) {
    const idx = i === 0 ? 0 : 1;
    const dx = this.px[i] - anchor[0];
    const dy = this.py[i] - anchor[1];
    const dz = this.pz[i] - anchor[2];
    const len = Math.sqrt(dx * dx + dy * dy + dz * dz);
    if (len < 1e-9) return;
    const dLambda = (-len - alphaTilde * this.lambdaAnchor[idx]) /
      (this.invMass + alphaTilde);
    this.lambdaAnchor[idx] += dLambda;
    const s = this.invMass * dLambda / len;
    this.px[i] += s * dx; this.py[i] += s * dy; this.pz[i] += s * dz;
  }

  // Max transverse displacement from the straight anchor line, and where.
  maxDeflection() {
    let best = 0, at = 0;
    for (let i = 0; i < this.n; i++) {
      const dx = this.px[i] - this.rx[i];
      const dy = this.py[i] - this.ry[i];
      const dz = this.pz[i] - this.rz[i];
      const d = Math.sqrt(dx * dx + dy * dy + dz * dz);
      if (d > best) { best = d; at = i; }
    }
    return { m: best, node: at, alongM: this.nodeAlongM(at) };
  }

  // Displacement profile along the span (for oval/localization metrics).
  deflectionProfile() {
    const out = new Array(this.n);
    for (let i = 0; i < this.n; i++) {
      const dx = this.px[i] - this.rx[i];
      const dy = this.py[i] - this.ry[i];
      const dz = this.pz[i] - this.rz[i];
      out[i] = Math.sqrt(dx * dx + dy * dy + dz * dz);
    }
    return out;
  }
}

// Rebound speed from the held capsule material (restitution 0.3984,
// friction 0): a body leaves the ropes at ~40% of its incoming speed.
function reboundVelocity(vIn) { return -HELD.restitution * vIn; }

// Whip/thrown-body impact: total impulse J = m*(1+e)*vIn; the coupled
// fraction drives the rope chain as a half-sine force over the contact
// duration, distributed over the 5 nodes around the contact node.
class RopeImpact {
  constructor(rope, nodeIdx, bodyMassKg, vIn, dir, opts) {
    const o = opts || {};
    this.rope = rope;
    this.nodeIdx = nodeIdx;
    this.dir = dir || [0, 0, 1];
    this.durationS = o.durationS || TUNED.whipContactDurationS;
    this.t = 0;
    this.totalImpulseNs = (o.coupling !== undefined ? o.coupling : TUNED.whipImpulseCoupling) *
      bodyMassKg * (1 + HELD.restitution) * Math.abs(vIn);
  }
  // Advance; sets rope.externalForces for this frame. Returns done flag.
  step(dt) {
    if (this.t >= this.durationS) { this.rope.externalForces = []; return true; }
    const peak = (Math.PI / 2) * this.totalImpulseNs / this.durationS;
    const f = peak * Math.sin(Math.PI * (this.t + dt / 2) / this.durationS);
    this.rope.externalForces = [];
    for (let i = this.nodeIdx - 2; i <= this.nodeIdx + 2; i++) {
      if (i < 0 || i >= this.rope.n) continue;
      const w = [0.12, 0.24, 0.28, 0.24, 0.12][i - this.nodeIdx + 2];
      this.rope.externalForces.push({
        node: i,
        force: [this.dir[0] * f * w, this.dir[1] * f * w, this.dir[2] * f * w],
      });
    }
    this.t += dt;
    return false;
  }
}

// Mat: held 50 kg prismatic body, +-0.08 m travel, tuned spring/damper
// with a progressive stop so the hard limit is approached, not slammed.
class MatSolver {
  constructor() {
    this.y = 0;      // displacement from rest (m, negative = compressed)
    this.v = 0;
    this.massKg = HELD.matMassKg;
  }
  // bodyMassKg/loadN: coupled body; returns mat displacement.
  step(dt, bodyMassKg, loadN) {
    const sub = TUNED.substepsPerFrame;
    const h = dt / sub;
    const m = this.massKg + (bodyMassKg || 0);
    const k = TUNED.matStiffnessNPerM;
    const c = 2 * TUNED.matDampingRatio * Math.sqrt(k * m);
    for (let s = 0; s < sub; s++) {
      let f = -k * this.y - c * this.v + (loadN || 0);
      const over = Math.abs(this.y) - TUNED.matStopEngageM;
      if (over > 0) f += -Math.sign(this.y) *
        TUNED.matStopStiffnessNPerM * over;
      this.v += (f / m) * h;
      this.y += this.v * h;
      if (this.y > HELD.matTravelM) { this.y = HELD.matTravelM; this.v = Math.min(this.v, 0); }
      if (this.y < -HELD.matTravelM) { this.y = -HELD.matTravelM; this.v = Math.max(this.v, 0); }
    }
    return this.y;
  }
}

// Apron: rigid platform (no held apron physics data). Standing load
// deflection only; friction uses the held mat material value.
function apronDeflectionM(loadN) {
  return loadN / TUNED.apronStiffnessNPerM;
}

module.exports = {
  HELD, TUNED, SPAN_M, SEG_K, SEG_COMPLIANCE, REST_SEG_M, NODE_MASS_KG,
  PGS_EQUIVALENTS, pgsEquivalents, RopeChain, RopeImpact, reboundVelocity,
  MatSolver, apronDeflectionM,
};
