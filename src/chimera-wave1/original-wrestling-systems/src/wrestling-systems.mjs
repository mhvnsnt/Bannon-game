// Original wrestling systems for Bannon / Top Rope. Signed: Muse Fringe.
// Behaviour-only implementation: no commercial assets, code, animation,
// audio, textures, meshes or commentary. Animation is driven by emitting
// named hooks; the host game maps hooks to HIS OWN rigs/clips.
// Protected good segments are listed read-only and are never modified here.

export const PROTECTED_SEGMENTS = Object.freeze([
  "iron-knuckle-punch",
  "chokeslam",
  "collar-and-elbow-good-segment",
]);

export const CARRY_POSITIONS = Object.freeze({
  shoulder: Object.freeze({ walkSpeedFactor: 0.55, staminaDrainPerSec: 6, escapeRate: 0.55, branches: Object.freeze(["signature", "finisher", "drop", "shove"]) }),
  front:    Object.freeze({ walkSpeedFactor: 0.45, staminaDrainPerSec: 8, escapeRate: 0.70, branches: Object.freeze(["signature", "drop", "shove"]) }),
  back:     Object.freeze({ walkSpeedFactor: 0.60, staminaDrainPerSec: 5, escapeRate: 0.45, branches: Object.freeze(["signature", "finisher", "drop"]) }),
  cradle:   Object.freeze({ walkSpeedFactor: 0.50, staminaDrainPerSec: 7, escapeRate: 0.60, branches: Object.freeze(["signature", "drop", "shove"]) }),
});

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const dist = (a, b) => Math.hypot(a.position.x - b.position.x, a.position.z - b.position.z);
const facingDot = (a, b) => {
  const dx = b.position.x - a.position.x, dz = b.position.z - a.position.z;
  const len = Math.hypot(dx, dz) || 1;
  return (a.facing.x * dx + a.facing.z * dz) / len;
};

export function createFighter({ id, name = id, x = 0, z = 0, facing = { x: 1, z: 0 } }) {
  if (!id) throw new TypeError("fighter id required");
  const fl = Math.hypot(facing.x, facing.z) || 1;
  return {
    id, name,
    position: { x, z },
    facing: { x: facing.x / fl, z: facing.z / fl },
    velocity: { x: 0, z: 0 },
    state: "idle",            // idle|strike|clinch|grapple|carry|carried|knockdown|getup|stunned
    phase: null,              // sub-phase within state
    phaseTime: 0,
    health: 100, stamina: 100, stunMeter: 0, momentum: 0, // momentum = signature/finisher meter 0..100
    blocking: false,
    carryPosition: null,      // key of CARRY_POSITIONS when carrying / carried
    partnerId: null,
    escapeMeter: 0,           // carried fighter struggle progress 0..1
    downTime: 0, stunTime: 0,
    strike: null,             // {kind, resolved}
  };
}

export class WrestlingSystem {
  constructor(fighterA, fighterB, opts = {}) {
    this.fighters = new Map([[fighterA.id, fighterA], [fighterB.id, fighterB]]);
    this.events = [];
    this.time = 0;
    this.grapple = null; // {aId,bId,advantage:-1..1,lockedTime}
    this.cfg = Object.freeze({
      clinchRange: 1.25, grappleRange: 1.45, strikeRange: 1.6,
      grappleTimeoutSec: 6, grappleAdvantageToWin: 0.85,
      stunThreshold: 60, signatureCost: 50, finisherCost: 100,
      ...opts,
    });
  }
  get(id) { const f = this.fighters.get(id); if (!f) throw new RangeError(`unknown fighter ${id}`); return f; }
  other(id) { return [...this.fighters.values()].find((f) => f.id !== id); }
  emit(type, data = {}) { this.events.push({ t: +this.time.toFixed(3), type, ...data }); }
  drainEvents() { const e = this.events; this.events = []; return e; }
  #set(f, state, phase = null) { f.state = state; f.phase = phase; f.phaseTime = 0; this.emit("state", { fighter: f.id, state, phase, hook: `anim:${state}${phase ? ":" + phase : ""}` }); }
  #spend(f, n) { f.stamina = clamp(f.stamina - n, 0, 100); }
  get exhausted() { return (f) => f.stamina < 15; }

  // ---------- Strike / clinch ----------
  attemptStrike(id, kind = "jab") {
    const f = this.get(id), o = this.other(id);
    if (!["idle", "clinch"].includes(f.state)) return { ok: false, reason: `cannot strike from ${f.state}` };
    if (f.stamina < 4) return { ok: false, reason: "exhausted" };
    const fromClinch = f.state === "clinch";
    if (fromClinch) this.#releasePair(f, o);
    this.#spend(f, kind === "heavy" ? 9 : 4);
    f.strike = { kind: fromClinch ? `clinch-${kind}` : kind, resolved: false, fromClinch };
    this.#set(f, "strike", "windup");
    return { ok: true, kind: f.strike.kind };
  }
  setBlocking(id, on) { const f = this.get(id); f.blocking = !!on && f.state === "idle"; return f.blocking; }

  enterClinch(id) {
    const f = this.get(id), o = this.other(id);
    if (f.state !== "idle" || o.state !== "idle") return { ok: false, reason: "both must be idle" };
    if (dist(f, o) > this.cfg.clinchRange) return { ok: false, reason: "out of clinch range" };
    if (facingDot(f, o) < 0.35) return { ok: false, reason: "not facing opponent" };
    f.partnerId = o.id; o.partnerId = f.id;
    this.#set(f, "clinch", "locked"); this.#set(o, "clinch", "locked");
    this.emit("clinch:locked", { a: f.id, b: o.id });
    return { ok: true };
  }
  breakClinch(id) {
    const f = this.get(id), o = this.other(id);
    if (f.state !== "clinch") return { ok: false, reason: "not in clinch" };
    this.#releasePair(f, o); this.#set(f, "idle"); this.#set(o, "idle");
    this.emit("clinch:break", { by: id });
    return { ok: true };
  }
  #releasePair(f, o) { f.partnerId = null; o.partnerId = null; }

  // ---------- Grapple: collar-and-elbow ----------
  attemptGrapple(id) {
    const f = this.get(id), o = this.other(id);
    if (!["idle", "clinch"].includes(f.state)) return { ok: false, reason: `cannot grapple from ${f.state}` };
    if (!["idle", "clinch"].includes(o.state)) return { ok: false, reason: `opponent ${o.state}` };
    if (dist(f, o) > this.cfg.grappleRange) { this.#set(f, "grapple", "approach"); this.emit("grapple:approach", { by: id }); return { ok: true, phase: "approach" }; }
    if (facingDot(f, o) < 0.2) return { ok: false, reason: "not facing opponent" };
    return this.#lockGrapple(f, o);
  }
  #lockGrapple(f, o) {
    f.partnerId = o.id; o.partnerId = f.id;
    this.grapple = { aId: f.id, bId: o.id, advantage: 0, lockedTime: 0 };
    this.#set(f, "grapple", "collar-elbow"); this.#set(o, "grapple", "collar-elbow");
    // Hook only: host plays his existing good collar-and-elbow segment; untouched here.
    this.emit("grapple:collar-elbow-locked", { a: f.id, b: o.id, hook: "anim:collar-and-elbow-good-segment" });
    return { ok: true, phase: "collar-elbow" };
  }
  // effortA/effortB in tick inputs drive advantage; this resolves a won grapple.
  grappleTransition(id, to, carryPosition = "shoulder") {
    const f = this.get(id), o = this.other(id);
    if (!this.grapple || f.state !== "grapple") return { ok: false, reason: "not in grapple" };
    const mine = this.grapple.aId === id ? this.grapple.advantage : -this.grapple.advantage;
    if (mine < this.cfg.grappleAdvantageToWin) return { ok: false, reason: "advantage not won", advantage: +mine.toFixed(3) };
    this.grapple = null; this.#releasePair(f, o);
    if (to === "carry") return this.#startCarry(f, o, carryPosition);
    if (to === "clinch") { this.#set(f, "idle"); this.#set(o, "idle"); return this.enterClinch(id); }
    if (to === "strike-opening") { this.#set(f, "idle"); this.#set(o, "stunned", "groggy"); o.stunTime = 0.9; return { ok: true, opening: true }; }
    if (to === "shove") { this.#set(f, "idle"); this.#knockdown(o, "grapple-shove", 6); return { ok: true }; }
    return { ok: false, reason: `unknown transition ${to}` };
  }

  // ---------- Carry: walk-holding, interrupt, signature/finisher ----------
  startCarry(id, position = "shoulder") { // direct entry from clinch
    const f = this.get(id), o = this.other(id);
    if (f.state !== "clinch") return { ok: false, reason: "carry entry needs clinch or won grapple" };
    this.#releasePair(f, o);
    return this.#startCarry(f, o, position);
  }
  #startCarry(f, o, position) {
    if (!CARRY_POSITIONS[position]) return { ok: false, reason: `unknown carry position ${position}` };
    if (f.stamina < 10) return { ok: false, reason: "exhausted: cannot lift" };
    this.#spend(f, 10);
    f.partnerId = o.id; o.partnerId = f.id;
    f.carryPosition = position; o.carryPosition = position; o.escapeMeter = 0;
    o.position = { ...f.position };
    this.#set(f, "carry", position); this.#set(o, "carried", position);
    this.emit("carry:start", { carrier: f.id, carried: o.id, position });
    return { ok: true, position };
  }
  // move = {x,z} desired direction (unit-ish). Facing always equals velocity direction.
  carryWalk(id, move, dt) {
    const f = this.get(id), o = this.other(id);
    if (f.state !== "carry") return { ok: false, reason: "not carrying" };
    const spec = CARRY_POSITIONS[f.carryPosition];
    const len = Math.hypot(move.x, move.z);
    if (len < 1e-6) { f.velocity = { x: 0, z: 0 }; return { ok: true, moving: false }; }
    const speed = 2.2 * spec.walkSpeedFactor * (f.stamina < 15 ? 0.6 : 1);
    f.velocity = { x: (move.x / len) * speed, z: (move.z / len) * speed };
    f.facing = { x: move.x / len, z: move.z / len }; // facing == velocity direction
    f.position.x += f.velocity.x * dt; f.position.z += f.velocity.z * dt;
    o.position = { ...f.position }; o.facing = { ...f.facing };
    this.#spend(f, spec.staminaDrainPerSec * dt);
    if (f.stamina <= 0) { this.emit("carry:exhausted-drop", { carrier: f.id }); return this.interruptCarry(id, "drop"); }
    return { ok: true, moving: true, speed: +speed.toFixed(3) };
  }
  // Interrupt input: carrier cancels (drop/shove) or carried fighter escapes.
  interruptCarry(id, action = "drop") {
    const f = this.get(id), o = this.other(id);
    if (f.state === "carried" && action === "escape") {
      if (f.escapeMeter < 1) return { ok: false, reason: "escape not built", escapeMeter: +f.escapeMeter.toFixed(3) };
      const carrier = o; this.#endCarry(carrier, f);
      this.#set(carrier, "stunned", "groggy"); carrier.stunTime = 0.7; this.#set(f, "idle");
      this.emit("carry:escape", { by: id });
      return { ok: true, escaped: true };
    }
    if (f.state !== "carry") return { ok: false, reason: "not carrying" };
    if (!CARRY_POSITIONS[f.carryPosition].branches.includes(action)) return { ok: false, reason: `${action} not a branch from ${f.carryPosition}` };
    const carried = o; this.#endCarry(f, carried); this.#set(f, "idle");
    if (action === "shove") this.#knockdown(carried, "carry-shove", 8);
    else { this.#set(carried, "idle"); carried.position.x += f.facing.x * 0.8; carried.position.z += f.facing.z * 0.8; }
    this.emit("carry:interrupt", { by: id, action });
    return { ok: true, action };
  }
  carryBranch(id, branch) { // "signature" | "finisher"
    const f = this.get(id), o = this.other(id);
    if (f.state !== "carry") return { ok: false, reason: "branch needs carry" };
    if (!CARRY_POSITIONS[f.carryPosition].branches.includes(branch)) return { ok: false, reason: `${branch} not available from ${f.carryPosition}` };
    const cost = branch === "finisher" ? this.cfg.finisherCost : this.cfg.signatureCost;
    if (f.momentum < cost) return { ok: false, reason: "momentum short", need: cost, have: Math.floor(f.momentum) };
    if (f.stamina < 12) return { ok: false, reason: "exhausted" };
    f.momentum -= cost; this.#spend(f, 12);
    const position = f.carryPosition; this.#endCarry(f, o); this.#set(f, "idle");
    this.emit(`carry:${branch}`, { by: id, position, hook: `anim:carry-${position}-${branch}` });
    this.#damage(o, branch === "finisher" ? 28 : 16, branch, { grantMomentum: false });
    if (o.state !== "knockdown") this.#knockdown(o, branch, 0);
    return { ok: true, branch, position };
  }
  #endCarry(carrier, carried) {
    carrier.carryPosition = null; carried.carryPosition = null;
    carrier.velocity = { x: 0, z: 0 }; this.#releasePair(carrier, carried);
  }

  // ---------- Knockdown / getup / stun / stamina ----------
  #damage(f, amount, source, { grantMomentum = true } = {}) {
    f.health = clamp(f.health - amount, 0, 100);
    f.stunMeter = clamp(f.stunMeter + amount * 1.4, 0, 100);
    const attacker = this.other(f.id);
    if (grantMomentum) attacker.momentum = clamp(attacker.momentum + amount * 1.6, 0, 100);
    this.emit("damage", { fighter: f.id, amount, source, health: f.health });
    if (f.stunMeter >= this.cfg.stunThreshold && !["knockdown", "carried"].includes(f.state)) {
      f.stunMeter = 0; f.stunTime = f.stamina < 15 ? 2.4 : 1.6;
      if (f.state === "grapple") this.grapple = null;
      this.#set(f, "stunned", "dazed"); this.emit("stun", { fighter: f.id, seconds: f.stunTime });
    }
  }
  #knockdown(f, source, damage) {
    if (damage) this.#damage(f, damage, source);
    f.downTime = f.stamina < 15 ? 3.2 : 2.0; f.velocity = { x: 0, z: 0 };
    this.#set(f, "knockdown", "prone");
    this.emit("knockdown", { fighter: f.id, source, downTime: f.downTime });
  }
  knockdown(id, source = "manual") { const f = this.get(id); if (["carried", "carry"].includes(f.state)) return { ok: false, reason: "resolve carry first" }; this.#knockdown(f, source, 0); return { ok: true }; }
  quickGetup(id) {
    const f = this.get(id);
    if (f.state !== "knockdown") return { ok: false, reason: "not down" };
    if (f.stamina < 15) return { ok: false, reason: "too exhausted for quick getup" };
    this.#spend(f, 8); f.downTime = Math.min(f.downTime, 0.35);
    this.emit("getup:quick", { fighter: id });
    return { ok: true };
  }

  // inputs: { [fighterId]: { effort?:0..1, struggle?:bool, block?:bool, move?:{x,z} } }
  tick(dt, inputs = {}) {
    if (!(dt > 0) || dt > 0.25) throw new RangeError("dt must be in (0, 0.25]");
    this.time += dt;
    for (const f of this.fighters.values()) {
      const inp = inputs[f.id] ?? {};
      f.phaseTime += dt;
      if (inp.block !== undefined) this.setBlocking(f.id, inp.block);
      // stamina regen only when free and not exerting
      if (["idle"].includes(f.state) && !inp.effort) f.stamina = clamp(f.stamina + 7 * dt, 0, 100);
      if (f.state === "idle") f.stunMeter = clamp(f.stunMeter - 5 * dt, 0, 100);

      if (f.state === "strike") {
        const o = this.other(f.id), heavy = f.strike.kind.includes("heavy");
        const windup = heavy ? 0.32 : 0.16, active = 0.14;
        if (f.phase === "windup" && f.phaseTime >= windup) this.#set(f, "strike", "active");
        else if (f.phase === "active") {
          if (!f.strike.resolved) {
            f.strike.resolved = true;
            const inRange = dist(f, o) <= this.cfg.strikeRange && facingDot(f, o) > 0;
            if (!inRange) this.emit("strike:whiff", { by: f.id, kind: f.strike.kind });
            else if (o.blocking) { this.#spend(o, 3); this.emit("strike:blocked", { by: f.id, kind: f.strike.kind }); }
            else {
              const dmg = (heavy ? 12 : 6) + (f.strike.fromClinch ? 3 : 0);
              this.emit("strike:hit", { by: f.id, kind: f.strike.kind, damage: dmg });
              if (["idle", "clinch", "stunned"].includes(o.state)) this.#damage(o, dmg, f.strike.kind);
              if (heavy && o.state !== "knockdown") this.#knockdown(o, f.strike.kind, 0);
            }
          }
          if (f.phaseTime >= active) this.#set(f, "strike", "recovery");
        } else if (f.phase === "recovery" && f.phaseTime >= (heavy ? 0.45 : 0.28)) { f.strike = null; this.#set(f, "idle"); }
      }
      if (f.state === "grapple" && f.phase === "approach") {
        const o = this.other(f.id);
        if (dist(f, o) <= this.cfg.grappleRange) this.#lockGrapple(f, o);
        else if (f.phaseTime > 1.2) this.#set(f, "idle");
      }
      if (f.state === "carried" && inp.struggle) {
        const carrier = this.other(f.id);
        f.escapeMeter = clamp(f.escapeMeter + CARRY_POSITIONS[f.carryPosition].escapeRate * dt * (f.stamina > 15 ? 1 : 0.5), 0, 1);
        this.#spend(f, 5 * dt); this.#spend(carrier, 3 * dt);
        if (f.escapeMeter >= 1) this.emit("carry:escape-ready", { fighter: f.id });
      }
      if (f.state === "carry" && inp.move) this.carryWalk(f.id, inp.move, dt);
      if (f.state === "stunned") { f.stunTime -= dt; if (f.stunTime <= 0) this.#set(f, "idle"); }
      if (f.state === "knockdown") {
        f.downTime -= dt;
        if (f.downTime <= 0.55 && f.phase === "prone") this.#set(f, "knockdown", "kneeling");
        if (f.downTime <= 0) { this.#set(f, "getup", "rising"); }
      } else if (f.state === "getup" && f.phaseTime >= 0.5) this.#set(f, "idle");
    }
    // grapple struggle, once per tick (not per fighter)
    if (this.grapple) {
      const a = this.get(this.grapple.aId), b = this.get(this.grapple.bId);
      const ea = clamp(inputs[a.id]?.effort ?? 0, 0, 1), eb = clamp(inputs[b.id]?.effort ?? 0, 0, 1);
      this.grapple.lockedTime += dt;
      const staminaFactor = (f) => (f.stamina < 15 ? 0.45 : 1);
      this.grapple.advantage = clamp(this.grapple.advantage + (ea * staminaFactor(a) - eb * staminaFactor(b)) * 0.9 * dt, -1, 1);
      this.#spend(a, ea * 7 * dt); this.#spend(b, eb * 7 * dt);
      if (this.grapple.lockedTime >= this.cfg.grappleTimeoutSec || a.stamina <= 0 || b.stamina <= 0) {
        this.emit("grapple:break", { reason: a.stamina <= 0 || b.stamina <= 0 ? "exhaustion" : "timeout", advantage: +this.grapple.advantage.toFixed(3) });
        this.grapple = null; this.#releasePair(a, b); this.#set(a, "idle"); this.#set(b, "idle");
      }
    }
    return this.snapshot();
  }
  snapshot() {
    return {
      t: +this.time.toFixed(3),
      grapple: this.grapple ? { ...this.grapple, advantage: +this.grapple.advantage.toFixed(3) } : null,
      fighters: [...this.fighters.values()].map((f) => ({
        id: f.id, state: f.state, phase: f.phase,
        position: { x: +f.position.x.toFixed(3), z: +f.position.z.toFixed(3) },
        facing: { x: +f.facing.x.toFixed(3), z: +f.facing.z.toFixed(3) },
        health: Math.round(f.health), stamina: Math.round(f.stamina),
        stunMeter: Math.round(f.stunMeter), momentum: Math.round(f.momentum),
        carryPosition: f.carryPosition, escapeMeter: +f.escapeMeter.toFixed(3),
      })),
    };
  }
}
