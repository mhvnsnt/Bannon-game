// Recover/stumble duration sim (2026-12-18 meshopt+recover lane).
// Deterministic replica of the poseStumble exit maths in BANNON_v150.src.html
// (enterStumble crumple gain, poseStumble poise/crumple rates + exit/collapse
// gates) and the down->getup clocks (updateRagdoll restNeed/ground cap +
// Euphoria getup span stateTime/2.6). Before = base 3c2d523 constants,
// after = this lane. Sell pose itself (clutch/catch-steps/sag) is unchanged;
// only recovery rates/gates move. Run: node tools/harness/recover_sim.cjs
'use strict';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function stumble(p, power, poise0) {
  let crumple = clamp(power / 90, 0, 1), poise = poise0, t = 0;
  const dt = 1 / 60;
  if (crumple >= 1) return { s: 0, end: 'ragdoll-immediate' };
  for (; t < 4; t += dt) {
    poise = clamp(poise + dt * p.poiseRate, 0, 100);
    crumple = Math.max(0, crumple - dt * p.crumpleDecay);
    if (t > p.exitT && crumple < p.exitCrumple && poise > p.exitPoise) return { s: +t.toFixed(2), end: 'recover-standing' };
    if (t > p.cap) return { s: +t.toFixed(2), end: 'collapse-ragdoll' };
  }
  return { s: t, end: 'never' };
}
const BEFORE = { poiseRate: 8, crumpleDecay: 0.35, exitT: 0.55, exitCrumple: 0.35, exitPoise: 32, cap: 1.8 };
const AFTER = { poiseRate: 26, crumpleDecay: 0.50, exitT: 0.50, exitCrumple: 0.38, exitPoise: 30, cap: 1.45 };
console.log('STUMBLE (rocked entry poise=18, as registerHit justRocked sets)');
for (const power of [30, 50, 60, 70, 80]) {
  const b = stumble(BEFORE, power, 18), a = stumble(AFTER, power, 18);
  console.log(` power=${power} before ${b.s}s/${Math.round(b.s * 30)}f ${b.end}  after ${a.s}s/${Math.round(a.s * 30)}f ${a.end}`);
}
console.log('STUMBLE (fresh entry poise=70, whiff/collision)');
for (const power of [30, 50, 70]) {
  const b = stumble(BEFORE, power, 70), a = stumble(AFTER, power, 70);
  console.log(` power=${power} before ${b.s}s/${Math.round(b.s * 30)}f ${b.end}  after ${a.s}s/${Math.round(a.s * 30)}f ${a.end}`);
}
// Down clocks: fall/slide/settle ~0.55s typical before stage-4 rest accrues
// (downRest starts stage 3); restNeed = base*stamFactor*hpFactor*(1+selfHurt*.45),
// ground cap is the hard backstop; getup span 2.6s Euphoria machine (unchanged sell).
function down(base, cap, stam, hpFrac, selfHurt) {
  const stamF = 1 - clamp(stam / 100, 0, 1) * 0.35, hpF = clamp(1 + (1 - hpFrac) * 0.30, 1, 1.30);
  const restNeed = base * stamF * hpF * (1 + selfHurt * 0.45);
  const downS = Math.min(cap, 0.55 + restNeed);
  return { downS: +downS.toFixed(2), totalS: +(downS + 2.574).toFixed(2) };
}
console.log('DOWN->IDLE (down phase + 2.574s getup span, getup sell unchanged)');
for (const [label, stam, hp, sh] of [['fresh', 100, 1, 0], ['mid', 50, 0.6, 0], ['gassed+hurt+selfhurt', 10, 0.25, 1]]) {
  const b = down(1.3, 2.6, stam, hp, sh), a = down(1.0, 2.1, stam, hp, sh);
  console.log(` ${label}: before down ${b.downS}s/${Math.round(b.downS * 30)}f total ${b.totalS}s  after down ${a.downS}s/${Math.round(a.downS * 30)}f total ${a.totalS}s`);
}
