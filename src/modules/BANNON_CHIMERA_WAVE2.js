/* BANNON_CHIMERA_WAVE2 — Wave 2 wiring (Dec 26). Signed: Muse Fringe.
   Original code + his own material only. No commercial retail assets, code,
   animations, textures, meshes or audio downloaded/copied/added.
   Wires Wave 1 wrestling-systems (src/chimera-wave1, embedded below as the
   classic-script splice of that exact original module) into the real match
   loop: Fighter.updateZone is the per-frame entry point every fighter runs;
   zoneAction is the player/AI zone button; startClimb/startDive/diveImpact
   are the corner/dive entries; window.startPin + BANNON_PINS own falls;
   BANNON_SHOWTIME owns entrances. This module wraps those entries only.
   PROTECTED, untouched: Iron Knuckle Punch, Chokeslam, good collar-and-elbow
   segment. Nothing here wraps grapple delivery/strike resolution for them.
   BROKEN ARCHITECT ARENA: kept exactly as-is (Bannon 'The Broken Architect'
   arena/identity + existing buildArena). Upgrade path, in order, when owner
   calls it: (1) real ring/apron/rope materials + turnbuckle pads as separate
   meshes so pad-removal shows steel, (2) crowd tiers/lighting pass on the
   existing rainbow crowd (never replace), (3) entrance stage/ramp dressing,
   (4) apron skirt + post textures from his own art. No replacement arena. */
(function (root) {
  'use strict';
  if (root.BANNON_CHIMERA_WAVE2) return;

  /* ---- Wave 1 wrestling-systems, classic splice (original, his repo) ---- */
// Original wrestling systems for Bannon / Top Rope. Signed: Muse Fringe.
// Behaviour-only implementation: no commercial assets, code, animation,
// audio, textures, meshes or commentary. Animation is driven by emitting
// named hooks; the host game maps hooks to HIS OWN rigs/clips.
// Protected good segments are listed read-only and are never modified here.

const PROTECTED_SEGMENTS = Object.freeze([
  "iron-knuckle-punch",
  "chokeslam",
  "collar-and-elbow-good-segment",
]);

const CARRY_POSITIONS = Object.freeze({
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

function createFighter({ id, name = id, x = 0, z = 0, facing = { x: 1, z: 0 } }) {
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

class WrestlingSystem {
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

  var wrestling = { PROTECTED_SEGMENTS: PROTECTED_SEGMENTS, CARRY_POSITIONS: CARRY_POSITIONS,
    createFighter: createFighter, WrestlingSystem: WrestlingSystem };

  /* ---- geometry / helpers ---- */
  function AH() { try { return ARENA_HALF; } catch (e) { return 2.98; } }
  function AHZ() { try { return ARENA_HALF_Z; } catch (e) { return 2.98; } }
  function clampW2(v, lo, hi) { return Math.min(hi, Math.max(lo, v)); }
  function smooth(t) { t = clampW2(t, 0, 1); return t * t * (3 - 2 * t); }
  function nameOf(f) { try { return (f.opts && f.opts.name) || (f.who && f.who()) || 'BANNON'; } catch (e) { return 'BANNON'; } }
  function say(a, b) { try { if (typeof announce === 'function') announce(a, b); } catch (e) {} }

  var ZONE_STATES = ['floor', 'apron', 'ring_entry_through_ropes', 'ring', 'corner',
    'turnbuckle', 'climb', 'middle_rope', 'top_rope', 'rope_lean', 'rope_grab', 'pad_removal', 'airborne'];
  var TRANSITIONS = {
    floor: ['apron'], apron: ['floor', 'ring_entry_through_ropes', 'corner'],
    ring_entry_through_ropes: ['ring', 'apron'], ring: ['apron', 'corner', 'rope_lean', 'rope_grab'],
    corner: ['ring', 'turnbuckle', 'pad_removal', 'climb'], turnbuckle: ['climb', 'middle_rope', 'pad_removal', 'ring'],
    climb: ['middle_rope', 'top_rope', 'turnbuckle'], middle_rope: ['top_rope', 'airborne', 'climb'],
    top_rope: ['airborne', 'middle_rope'], rope_lean: ['ring', 'airborne'], rope_grab: ['ring', 'airborne'],
    pad_removal: ['corner', 'turnbuckle'], airborne: ['ring', 'apron', 'floor']
  };
  function canTransition(from, to) { return (TRANSITIONS[from] || []).indexOf(to) >= 0; }

  var pads = { 'X+Z+': true, 'X+Z-': true, 'X-Z+': true, 'X-Z-': true }; // true = pad on
  function cornerKey(x, z) { return (x >= 0 ? 'X+' : 'X-') + (z >= 0 ? 'Z+' : 'Z-'); }
  function inCorner(f) { return Math.abs(f.x || 0) > AH() - 0.58 && Math.abs(f.z || 0) > AHZ() - 0.58; }

  function w2(f) {
    if (!f._wave2) f._wave2 = { zoneState: null, entry: null, aiCD: 0, pinCD: 0, lastDiveContact: null, pinSetup: null };
    return f._wave2;
  }
  function zoneStateOf(f) {
    if (!f) return null;
    var s = w2(f);
    if (s.entry) return s.entry.legs[s.entry.leg].state;
    var st = f.state || '';
    if (st === 'perch' || (st === 'ropeperch' && f.ropePerchLevel === 'top')) return 'top_rope';
    if (st === 'midrope' || st === 'ropeperch') return 'middle_rope';
    if (st === 'climb' || st === 'ropeclimb') return (f.airLift || 0) > 0.25 ? 'climb' : 'turnbuckle';
    if (st === 'dive' || st === 'vault' || st === 'falling') return 'airborne';
    if (st === 'ropelean' || st === 'ropepinned') return 'rope_lean';
    if (st === 'ropegrab') return 'rope_grab';
    if (st === 'ropeexit') return 'ring_entry_through_ropes';
    if (f.zone === 'APRON') return 'apron';
    if (f.zone === 'FLOOR') return 'floor';
    if (inCorner(f)) return 'corner';
    return 'ring';
  }

  /* ---- staged zone transitions: floor/apron/ring-entry through ropes ----
     Owner verdict: entrances clip/phase, no apron zoning. Root cause was
     zoneAction snapping x/z/zone in one frame and entrance act('ring')
     doing a single FLOOR->APRON hop then finishing. Here every leg walks:
     floor -> apron (climb up, zoneY rises), apron -> ring through the ropes
     (existing poseRopeExit duck, rope impulse at the rope line), and back.
     Position is interpolated; no frame moves the body more than a step. */
  function sideOf(f) {
    if (f.apronSide) return f.apronSide;
    var dx = AH() - Math.abs(f.x || 0), dz = AHZ() - Math.abs(f.z || 0);
    if (dx <= dz) return (f.x >= 0 ? 'X+' : 'X-');
    return (f.z >= 0 ? 'Z+' : 'Z-');
  }
  function pointFor(f, zone, side) {
    var ah = AH(), ahz = AHZ(), y = zone === 'FLOOR' ? -1.0668 : 0;
    var along = side[0] === 'X' ? clampW2(f.z || 0, -ahz + 0.3, ahz - 0.3) : clampW2(f.x || 0, -ah + 0.3, ah - 0.3);
    var off = zone === 'RING' ? -0.45 : zone === 'APRON' ? 0.29 : 0.95;
    if (side === 'X+') return { x: ah + off, z: along, y: y };
    if (side === 'X-') return { x: -(ah + off), z: along, y: y };
    if (side === 'Z+') return { x: along, z: ahz + off, y: y };
    return { x: along, z: -(ahz + off), y: y };
  }
  function legsFor(f, to) {
    var from = f.zone || 'RING', side = sideOf(f), legs = [];
    function leg(zone, state, dur) {
      var prev = legs.length ? legs[legs.length - 1].to : { x: f.x || 0, z: f.z || 0, y: f.zoneY || 0 };
      legs.push({ zone: zone, state: state, dur: dur, from: prev, to: pointFor(f, zone, side), side: side });
    }
    if (from === 'FLOOR' && to === 'RING') { leg('APRON', 'apron', 0.55); leg('RING', 'ring_entry_through_ropes', 0.5); }
    else if (from === 'RING' && to === 'FLOOR') { leg('APRON', 'ring_entry_through_ropes', 0.5); leg('FLOOR', 'floor', 0.45); }
    else if (from === 'RING' && to === 'APRON') leg('APRON', 'ring_entry_through_ropes', 0.5);
    else if (from === 'APRON' && to === 'RING') leg('RING', 'ring_entry_through_ropes', 0.5);
    else if (from === 'APRON' && to === 'FLOOR') leg('FLOOR', 'floor', 0.45);
    else if (from === 'FLOOR' && to === 'APRON') leg('APRON', 'apron', 0.55);
    return legs;
  }
  function startZoneTransition(f, to, opts) {
    opts = opts || {};
    if (!f || f.ragdoll || w2(f).entry) return false;
    if ((f.zone || 'RING') === to) return false;
    var legs = legsFor(f, to);
    if (!legs.length) return false;
    w2(f).entry = { legs: legs, leg: 0, t: 0, to: to, onDone: opts.onDone || null, entrance: !!opts.entrance };
    f.state = legs[0].state === 'ring_entry_through_ropes' ? 'ropeexit' : 'walk';
    f.stateTime = 0; f.vx = 0; f.vz = 0;
    return true;
  }
  function stepZoneTransition(f, dt) {
    var s = w2(f), e = s.entry;
    if (!e) return false;
    var leg = e.legs[e.leg];
    e.t += Math.max(0, dt || 0);
    var u = smooth(e.t / leg.dur);
    var nx = leg.from.x + (leg.to.x - leg.from.x) * u;
    var nz = leg.from.z + (leg.to.z - leg.from.z) * u;
    var dx = nx - (f.x || 0), dz = nz - (f.z || 0);
    if (Math.abs(dx) > 0.001 || Math.abs(dz) > 0.001) f.facing = Math.atan2(-dz, dx); // facing == travel
    f.x = nx; f.z = nz; f.zoneY = leg.from.y + (leg.to.y - leg.from.y) * u;
    f.state = leg.state === 'ring_entry_through_ropes' ? 'ropeexit' : 'walk';
    f.stateTime = e.t;
    s.zoneState = leg.state;
    if (leg.state === 'ring_entry_through_ropes' && u > 0.45 && !leg._ropeHit) {
      leg._ropeHit = true;
      try { if (root.BANNON_ZONING && root.BANNON_ZONING.ropes) {
        var side = leg.side[0] === 'X' ? (leg.side === 'X+' ? 'east' : 'west') : (leg.side === 'Z+' ? 'north' : 'south');
        root.BANNON_ZONING.ropes[side].impulse(0.5, 1.6);
      } } catch (err) {}
      try { if (root.ropeHit) root.ropeHit(f.x, f.z, 0.8); } catch (err) {}
    }
    if (e.t >= leg.dur) {
      f.zone = leg.zone;
      f.apronSide = leg.zone === 'APRON' ? leg.side : null;
      f.zoneY = leg.to.y;
      try { if (root.BANNON_ZONING && root.BANNON_ZONING.recordTransition)
        root.BANNON_ZONING.recordTransition(f, leg.state, leg.zone.toLowerCase(), e.entrance ? 'entrance' : 'wave2-zone'); } catch (err) {}
      e.leg++; e.t = 0;
      if (e.leg >= e.legs.length) {
        s.entry = null; s.zoneState = zoneStateOf(f);
        f.state = 'idle'; f.stateTime = 0;
        if (f.isPlayer) say(e.to === 'RING' ? 'IN THE RING' : e.to === 'APRON' ? 'ON THE APRON' : 'TO THE FLOOR', nameOf(f));
        if (e.onDone) { var cb = e.onDone; cb(f); }
      }
    }
    return true;
  }
  // Entrance: ramp/floor -> apron -> through ropes -> ring, one staged path.
  function entranceEntry(f, onDone) {
    if (!f) return false;
    if (f.zone === 'RING') { if (onDone) onDone(f); return true; }
    return startZoneTransition(f, 'RING', { entrance: true, onDone: onDone });
  }

  /* ---- turnbuckle pad removal ---- */
  function removePad(f, key) {
    if (!f) return { ok: false, reason: 'no fighter' };
    key = key || cornerKey(f.x || 0, f.z || 0);
    if (!inCorner(f) && !key) return { ok: false, reason: 'not in a corner' };
    if (pads[key] === false) return { ok: false, reason: 'pad already off', corner: key };
    pads[key] = false;
    w2(f).zoneState = 'pad_removal';
    f._exposedTurnbuckle = key; // exposed steel: corner impact/dive checks read this
    say('PAD REMOVED', nameOf(f) + ' exposes the steel');
    return { ok: true, corner: key, exposed: true };
  }
  function restorePad(key) { if (key && pads.hasOwnProperty(key)) pads[key] = true; return { ok: true, corner: key }; }

  /* ---- dynamic pin: any-position IK-style setup, distinct covers ----
     Setup is computed from where the bodies actually are (relative angle,
     victim facing/down state, rope distance, zone, hp/stamina/momentum),
     producing IK targets (attacker root offset/yaw, shoulder targets, leg
     hook hand target) + leverage that feeds the existing count/kick-out
     numbers via __pinMods. Simulation freedom: cover choice is not a fixed
     clip; the same downed body pins differently from head/side/feet/ropes. */
  function computePinSetup(a, v, opts) {
    opts = opts || {};
    if (!a || !v) return null;
    var dx = (a.x || 0) - (v.x || 0), dz = (a.z || 0) - (v.z || 0);
    var dist = Math.hypot(dx, dz);
    var vf = v.facing || 0, fwd = { x: Math.cos(vf), z: -Math.sin(vf) };
    var rel = dist > 0.001 ? (dx * fwd.x + dz * fwd.z) / dist : 0; // +1 at head, -1 at feet
    var side = dist > 0.001 ? (dx * -fwd.z + dz * fwd.x) / dist : 0;
    var ropeDist = Math.min(AH() - Math.abs(v.x || 0), AHZ() - Math.abs(v.z || 0));
    var prone = false;
    try { prone = !!(root.groundFacingOf && root.groundFacingOf(v) === 'DOWN'); } catch (e) {}
    var down = !!(v.isDown && v.isDown()) || v.state === 'down' || prone;
    var hpRatio = clampW2((v.hp != null ? v.hp : 5000) / (v.maxHp || 10000), 0, 1);
    var type, label, kick = 1, speed = 1, illegal = false, cocky = false;
    if (!down && rel < -0.45) { type = 'schoolboy_rollup'; label = 'Schoolboy Roll-Up'; speed = 0.55; kick = 0.9; }
    else if (!down && rel > 0.45) { type = 'la_magistral'; label = 'La Magistral'; speed = 0.6; kick = 0.85; }
    else if (!down) { type = 'crucifix_rollup'; label = 'Crucifix Pin'; speed = 0.65; kick = 0.95; }
    else if (prone) { type = 'turn_and_cover'; label = 'Turn & Cover'; kick = 1.05; }
    else if (ropeDist < 0.55 && (a.zone === 'RING')) { type = 'feet_on_ropes'; label = 'Feet on the Ropes'; kick = 0.55; illegal = true; }
    else if (hpRatio < 0.18 && (a.momentum || 0) > 70) { type = 'one_foot_cocky'; label = 'One-Foot Cover'; kick = 1.45; cocky = true; }
    else if (rel < -0.5) { type = 'jackknife'; label = 'Jackknife Pin'; kick = 0.8; }
    else if (rel > 0.5) { type = 'bridge_pin'; label = 'Bridge Pin'; kick = 0.85; }
    else if (Math.abs(side) > 0.6) { type = 'lateral_press'; label = 'Lateral Press'; kick = 1; }
    else { type = 'victory_roll'; label = 'Victory Roll'; speed = 0.7; kick = 0.92; }
    var hookSide = side >= 0 ? 'left' : 'right';
    var leverage = clampW2(1.15 - kick * 0.25 + (1 - hpRatio) * 0.2 - clampW2(dist - 0.6, 0, 1) * 0.15, 0.4, 1.4);
    return {
      type: type, label: label, kick: kick, speed: speed, illegal: illegal, cocky: cocky,
      leverage: +leverage.toFixed(3), ropeDist: +ropeDist.toFixed(3), prone: prone, down: down,
      rel: +rel.toFixed(3), side: +side.toFixed(3), dist: +dist.toFixed(3),
      ik: { // IK-style targets in victim-local space (x=head direction, z=side)
        attackerRoot: { x: +(rel * 0.35).toFixed(3), z: +(side * 0.3).toFixed(3), yaw: +(vf + Math.PI / 2).toFixed(3) },
        shoulderL: { x: 0.55, y: 0.12, z: 0.22 }, shoulderR: { x: 0.55, y: 0.12, z: -0.22 },
        legHookHand: { side: hookSide, x: -0.55, y: 0.3, z: hookSide === 'left' ? 0.18 : -0.18 },
        chestPress: { x: 0.25, y: 0.32, z: 0 }
      },
      shouldersDown: down && !prone, countLegalZone: (a.zone || 'RING') === 'RING' && (v.zone || 'RING') === 'RING'
    };
  }

  /* ---- dive contact check ---- */
  function diveContactCheck(f, opp) {
    if (!f || !opp) return { tier: 'miss', damageScale: 0, dist: null };
    var dist = Math.hypot((opp.x || 0) - (f.x || 0), (opp.z || 0) - (f.z || 0));
    var down = !!(opp.isDown && opp.isDown());
    var height = f.airLift || 0;
    var reach = down ? 1.05 : 0.95;
    var tier, scale;
    if (dist <= reach * 0.55 && height < 1.1) { tier = 'full'; scale = 1; }
    else if (dist <= reach) { tier = 'partial'; scale = 0.7; }
    else if (dist <= reach * 1.45) { tier = 'glancing'; scale = 0.4; }
    else { tier = 'miss'; scale = 0; }
    var exposed = !!(opp._exposedTurnbuckle && inCorner(opp));
    if (exposed && tier !== 'miss') scale = +(scale * 1.2).toFixed(3);
    return { tier: tier, damageScale: scale, dist: +dist.toFixed(3), down: down, height: +height.toFixed(3), exposedTurnbuckle: exposed };
  }

  /* ---- Wave 1 match-loop adapter ---- */
  var sys = null, sysIds = null, lastTickAt = 0, events = [];
  function ensureSystem() {
    var fs = null;
    try { fs = (typeof fighters !== 'undefined') ? fighters : null; } catch (e) {}
    if (!fs || fs.length < 2 || !fs[0] || !fs[1]) return null;
    var ids = [nameOf(fs[0]) + '#0', nameOf(fs[1]) + '#1'];
    if (!sys || !sysIds || sysIds.join('|') !== ids.join('|')) {
      sys = new WrestlingSystem(
        createFighter({ id: ids[0], x: fs[0].x || 0, z: fs[0].z || 0 }),
        createFighter({ id: ids[1], x: fs[1].x || 0, z: fs[1].z || 0 }));
      sysIds = ids;
    }
    return { sys: sys, fs: fs, ids: ids };
  }
  function tickMatchLoop(dt) {
    var now = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
    if (now - lastTickAt < 8) return; // updateZone runs per fighter; tick once per frame
    lastTickAt = now;
    var ctx = ensureSystem();
    if (!ctx) return;
    var inputs = {};
    ctx.fs.slice(0, 2).forEach(function (f, i) {
      var wf = ctx.sys.get(ctx.ids[i]);
      wf.position.x = f.x || 0; wf.position.z = f.z || 0;
      wf.health = clampW2(((f.hp != null ? f.hp : 5000) / (f.maxHp || 10000)) * 100, 0, 100);
      wf.stamina = clampW2(f.stamina != null ? f.stamina : 100, 0, 100);
      wf.momentum = clampW2(f.momentum || 0, 0, 100);
      inputs[ctx.ids[i]] = {
        effort: f.grappling ? 0.8 : 0,
        struggle: !!(f.grabbedBy || f.state === 'grabbed'),
        block: !!f.blockHold,
        move: (f._lastMoveIx || f._lastMoveIz) ? { x: f._lastMoveIx || 0, z: f._lastMoveIz || 0 } : undefined
      };
    });
    try { ctx.sys.tick(clampW2(dt || 0.016, 0.001, 0.25), inputs); } catch (e) { return; }
    ctx.sys.drainEvents().forEach(function (ev) { events.push(ev); if (events.length > 64) events.shift(); });
  }

  /* ---- HUD prompt (input/AI/HUD entry) ---- */
  var hudEl = null;
  function hudPrompt(f) {
    var zs = zoneStateOf(f), opp = null;
    try { opp = f.opponent && f.opponent(); } catch (e) {}
    if (w2(f).entry) return zs.replace(/_/g, ' ').toUpperCase() + '…';
    if (opp && opp.isDown && opp.isDown() && f.zone === 'RING')
      return 'ZONE (hold down): ' + computePinSetup(f, opp).label.toUpperCase();
    if (zs === 'corner') return pads[cornerKey(f.x, f.z)] ? 'P: REMOVE TURNBUCKLE PAD · climb: push to corner' : 'EXPOSED STEEL · climb: push to corner';
    if (zs === 'apron') return 'ZONE: drop to floor · hold toward ring: enter through ropes';
    if (zs === 'floor') return 'ZONE: climb to apron, then through the ropes';
    if (zs === 'top_rope' || zs === 'middle_rope') return 'ATTACK: dive · contact checked on landing';
    return zs.replace(/_/g, ' ').toUpperCase();
  }
  function updateHud(f) {
    if (typeof document === 'undefined' || !document.body || !f || !f.isPlayer) return;
    try {
      if (!hudEl) {
        hudEl = document.createElement('div'); hudEl.id = 'bannon-wave2-hud';
        hudEl.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);bottom:54px;z-index:99990;' +
          'background:rgba(10,12,18,.82);color:#ffd9a8;font:700 11px sans-serif;letter-spacing:1px;' +
          'padding:5px 10px;border:1px solid #ff7a1a66;border-radius:6px;pointer-events:none';
        document.body.appendChild(hudEl);
      }
      var txt = hudPrompt(f);
      if (hudEl.textContent !== txt) hudEl.textContent = txt;
    } catch (e) {}
  }

  /* ---- AI: use the same paths the player uses ---- */
  function aiTick(f, dt) {
    if (!f || f.isPlayer) return;
    var s = w2(f); s.aiCD -= dt; s.pinCD -= dt;
    if (s.aiCD > 0 || s.entry || f.ragdoll || f.grappling || f.grabbedBy) return;
    var opp = null; try { opp = f.opponent && f.opponent(); } catch (e) {}
    if (!opp) return;
    // Outside while opponent is in: come back through apron + ropes, never clip.
    if ((f.zone === 'FLOOR' || f.zone === 'APRON') && opp.zone === 'RING' &&
        (f.state === 'idle' || f.state === 'walk') && Math.random() < 0.5) {
      if (startZoneTransition(f, 'RING', {})) { s.aiCD = 2.5; return; }
    }
    // Dynamic pin when opponent is down in the ring.
    if (f.zone === 'RING' && opp.zone === 'RING' && opp.isDown && opp.isDown() && s.pinCD <= 0 &&
        Math.hypot((opp.x || 0) - (f.x || 0), (opp.z || 0) - (f.z || 0)) < 1.1 &&
        (f.state === 'idle' || f.state === 'walk')) {
      s.pinCD = 6; s.aiCD = 2;
      try { if (typeof root.startPin === 'function') root.startPin(f, opp); } catch (e) {}
      return;
    }
    // Rare pad removal when opponent is down and AI is in a corner.
    if (inCorner(f) && pads[cornerKey(f.x, f.z)] && opp.isDown && opp.isDown() && Math.random() < 0.2) {
      removePad(f); s.aiCD = 3;
    }
  }

  /* ---- install: wrap real entry points ---- */
  var installed = false, deferredDone = { pin: false, showtime: false };
  function installDeferred() {
    if (!deferredDone.pin && typeof root.startPin === 'function' && !root.startPin.__wave2) {
      var origPin = root.startPin;
      var wrappedPin = function (a, v) {
        try {
          var setup = computePinSetup(a, v);
          if (setup) {
            w2(a).pinSetup = setup; a._wave2PinSetup = setup;
            if (!root.__pinMods) root.__pinMods = { label: setup.label, kick: setup.kick, speed: setup.speed,
              lift: 1, hold: 0, illegal: setup.illegal, cocky: setup.cocky, id: 'WAVE2_' + setup.type.toUpperCase() };
            else { root.__pinMods.label = setup.label; root.__pinMods.kick = setup.kick; }
          }
        } catch (e) {}
        return origPin.apply(this, arguments);
      };
      wrappedPin.__wave2 = true; root.startPin = wrappedPin; deferredDone.pin = true;
    }
    if (!deferredDone.showtime && root.BANNON_SHOWTIME && root.BANNON_SHOWTIME.act && !root.BANNON_SHOWTIME.act.__wave2) {
      var origAct = root.BANNON_SHOWTIME.act;
      var wrappedAct = function (what) {
        if (what === 'ring') {
          var f = null;
          try { f = (typeof fighters !== 'undefined' && fighters) ? fighters[0] : null; } catch (e) {}
          if (f && entranceEntry(f, function () {
            try { root.BANNON_SHOWTIME.end(); } catch (e) {}
            say('IN THE RING', 'ring the bell');
          })) return true;
        }
        return origAct.apply(this, arguments);
      };
      wrappedAct.__wave2 = true; root.BANNON_SHOWTIME.act = wrappedAct; deferredDone.showtime = true;
    }
    return deferredDone.pin && deferredDone.showtime;
  }
  function install(FighterCtor) {
    var F = FighterCtor || null;
    if (!F) { try { F = (typeof Fighter !== 'undefined') ? Fighter : null; } catch (e) {} }
    if (!F || !F.prototype || installed) { installDeferred(); return installed; }
    var P = F.prototype;
    if (typeof P.updateZone === 'function' && !P.updateZone.__wave2) {
      var origUZ = P.updateZone;
      var uz = function (dt) {
        if (w2(this).entry) { stepZoneTransition(this, dt); }
        else {
          // Apron -> ring by holding toward the ring (entrance + match).
          var r = origUZ.apply(this, arguments);
          w2(this).zoneState = zoneStateOf(this);
          aiTick(this, dt || 0.016);
          tickMatchLoop(dt || 0.016);
          updateHud(this);
          return r;
        }
        tickMatchLoop(dt || 0.016); updateHud(this);
      };
      uz.__wave2 = true; P.updateZone = uz;
    }
    if (typeof P.zoneAction === 'function' && !P.zoneAction.__wave2) {
      var origZA = P.zoneAction;
      var za = function (arg) {
        if (this.grappling && this.grabTarget) return origZA.apply(this, arguments); // whip/suplex out: untouched
        if (this.ragdoll || w2(this).entry) return false;
        var to = null;
        if (typeof arg === 'string') to = arg.toUpperCase();
        else if (arg && arg.to) to = String(arg.to).toUpperCase();
        if (to === 'ENTER' || to === 'RING_ENTRY') to = 'RING';
        if (to === 'EXIT') to = 'APRON';
        if (!to) to = this.zone === 'RING' ? 'APRON' : this.zone === 'APRON' ? 'FLOOR' : 'APRON';
        if (this.zone === 'RING' && to === 'APRON' &&
            Math.abs(this.x || 0) < AH() - 1.8 && Math.abs(this.z || 0) < AHZ() - 1.8) return false;
        return startZoneTransition(this, to, {});
      };
      za.__wave2 = true; P.zoneAction = za;
    }
    if (typeof P.startClimb === 'function' && !P.startClimb.__wave2) {
      var origSC = P.startClimb;
      var sc = function (corner, target) {
        var r = origSC.apply(this, arguments);
        if (r) w2(this).zoneState = target === 'mid' ? 'middle_rope' : 'climb';
        return r;
      };
      sc.__wave2 = true; P.startClimb = sc;
    }
    if (typeof P.startDive === 'function' && !P.startDive.__wave2) {
      var origSD = P.startDive;
      var sd = function (type, sb) {
        var r = origSD.apply(this, arguments);
        try { var opp = this.opponent && this.opponent();
          w2(this).lastDiveContact = opp ? diveContactCheck(this, opp) : null; } catch (e) {}
        return r;
      };
      sd.__wave2 = true; P.startDive = sd;
    }
    if (typeof P.diveImpact === 'function' && !P.diveImpact.__wave2) {
      var origDI = P.diveImpact;
      var di = function (opp) {
        var chk = diveContactCheck(this, opp);
        w2(this).lastDiveContact = chk;
        if (chk.tier === 'miss' && typeof this.diveCrash === 'function') return this.diveCrash();
        return origDI.apply(this, arguments);
      };
      di.__wave2 = true; P.diveImpact = di;
    }
    if (typeof P.posePinCover === 'function' && !P.posePinCover.__wave2) {
      var origPP = P.posePinCover;
      var pp = function (dt) {
        var r = origPP.apply(this, arguments);
        try { // IK leg-hook: hand settles on the hooked leg per setup
          var s = this._wave2PinSetup;
          if (s && this.J) {
            var hand = s.ik.legHookHand.side === 'left' ? this.J.haL : this.J.haR;
            if (hand && hand.set) hand.set(0.32, 0.3, s.ik.legHookHand.z);
          }
        } catch (e) {}
        return r;
      };
      pp.__wave2 = true; P.posePinCover = pp;
    }
    P.wave2RemovePad = function () { return removePad(this); };
    P.wave2EnterRing = function (cb) { return entranceEntry(this, cb); };
    installed = true;
    installDeferred();
    if (typeof setInterval !== 'undefined') {
      var tries = 0;
      var iv = setInterval(function () { if (installDeferred() || ++tries > 60) clearInterval(iv); }, 250);
    }
    return installed;
  }
  try {
    if (typeof root.addEventListener === 'function') root.addEventListener('keydown', function (e) {
      try {
        if (!e || (e.key || '').toLowerCase() !== 'p' || e.repeat) return;
        if (/input|textarea/i.test((e.target && e.target.tagName) || '')) return;
        var f = (typeof fighters !== 'undefined' && fighters) ? fighters[0] : null;
        if (f && inCorner(f)) removePad(f);
      } catch (err) {}
    });
  } catch (e) {}

  function selfTest() {
    var fails = [], checks = 0;
    function chk(n, c) { checks++; if (!c) fails.push(n); }
    chk('protected frozen', PROTECTED_SEGMENTS.indexOf('iron-knuckle-punch') >= 0 &&
      PROTECTED_SEGMENTS.indexOf('chokeslam') >= 0 && PROTECTED_SEGMENTS.indexOf('collar-and-elbow-good-segment') >= 0);
    chk('transition floor->apron', canTransition('floor', 'apron'));
    chk('transition apron->entry', canTransition('apron', 'ring_entry_through_ropes'));
    chk('no floor->ring direct', !canTransition('floor', 'ring'));
    var f = { x: 0, z: -(AHZ() + 1.2), zone: 'FLOOR', zoneY: -1.0668, state: 'idle', isPlayer: true };
    chk('entrance starts', entranceEntry(f));
    var maxStep = 0, sawApron = false, sawRopes = false, px = f.x, pz = f.z;
    for (var i = 0; i < 240 && w2(f).entry; i++) {
      if (f.zone === 'APRON') sawApron = true;
      if (zoneStateOf(f) === 'ring_entry_through_ropes') sawRopes = true;
      stepZoneTransition(f, 1 / 60);
      maxStep = Math.max(maxStep, Math.hypot(f.x - px, f.z - pz)); px = f.x; pz = f.z;
    }
    chk('entrance ends in ring', f.zone === 'RING' && !w2(f).entry);
    chk('entrance used apron', sawApron);
    chk('entrance through ropes', sawRopes);
    chk('entrance no teleport step<0.2', maxStep < 0.2);
    var c = { x: 2.8, z: 2.8, zone: 'RING', state: 'idle' };
    chk('corner state', zoneStateOf(c) === 'corner');
    chk('pad removal', removePad(c).ok && pads['X+Z+'] === false);
    restorePad('X+Z+');
    var v = { x: 0, z: 0, zone: 'RING', state: 'down', facing: 0, hp: 5000, maxHp: 10000, isDown: function () { return true; } };
    var aSide = computePinSetup({ x: 0, z: 0.7, zone: 'RING' }, v);
    var aFeet = computePinSetup({ x: -0.7, z: 0, zone: 'RING' }, v);
    var aRopes = computePinSetup({ x: 2.6, z: 0.5, zone: 'RING' },
      { x: 2.55, z: 0, zone: 'RING', state: 'down', facing: 0, hp: 5000, maxHp: 10000, isDown: function () { return true; } });
    chk('pin distinct covers', aSide.type !== aFeet.type);
    chk('pin feet-on-ropes illegal', aRopes.type === 'feet_on_ropes' && aRopes.illegal);
    chk('pin IK targets', !!(aSide.ik.legHookHand && aSide.ik.shoulderL));
    chk('dive full', diveContactCheck({ x: 0, z: 0, airLift: 0.4 }, { x: 0.3, z: 0, isDown: function () { return true; } }).tier === 'full');
    chk('dive miss', diveContactCheck({ x: 0, z: 0, airLift: 0.4 }, { x: 3, z: 0, isDown: function () { return false; } }).tier === 'miss');
    return { checks: checks, fails: fails, pass: !fails.length, maxEntranceStep: +maxStep.toFixed(4) };
  }

  var api = { ZONE_STATES: ZONE_STATES, TRANSITIONS: TRANSITIONS, canTransition: canTransition,
    zoneStateOf: zoneStateOf, startZoneTransition: startZoneTransition, stepZoneTransition: stepZoneTransition,
    entranceEntry: entranceEntry, removePad: removePad, restorePad: restorePad, pads: pads,
    computePinSetup: computePinSetup, diveContactCheck: diveContactCheck, hudPrompt: hudPrompt,
    wrestling: wrestling, events: events, install: install, selfTest: selfTest,
    ARENA_UPGRADE_PATH: 'Broken Architect arena kept; upgrade in place: pad/post meshes, crowd/lighting on existing rainbow crowd, stage/ramp dressing, apron skirt/post art from his own material. No replacement.',
    get installed() { return installed; } };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.BANNON_CHIMERA_WAVE2 = api;
  try { install(); } catch (e) {}
})(typeof window !== 'undefined' ? window : globalThis);
