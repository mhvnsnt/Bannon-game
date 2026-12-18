'use strict';
/* Build assets/moves/2k26/source-exact-registry.json — the M-Endorphin
   source-exact registry in Bannon form (owner Dec 18 17:30-17:39 CST:
   all clean source animations Bannon can wire, manifest/registry with
   denominators, no huge binaries; file-given names only, unknown stays
   unknown).

   Input: tools/endorphin/m-endorphin-registry-import.json (M-Endorphin
   main 77a565c + Dec 18 placement-corrected evidence-gate triage,
   2,479 unique entries; spear4 duplicate retired).
   Cross-ref: Bannon clips-animit raw files + k26 baked manifest, so every
   entry says exactly what Bannon holds today:
     wireable-now   evidence-gate pass AND every source clip file present
     gate-pass-clip-missing / gate-fail-* / clip-status-unknown otherwise.
   Rebuild: node tools/endorphin/build_source_exact_registry.cjs */
const fs = require('fs');
const path = require('path');
const { pairingClass } = require('./source_exact_gate.cjs');

const ROOT = path.resolve(__dirname, '..', '..');
const imp = JSON.parse(fs.readFileSync(path.join(__dirname, 'm-endorphin-registry-import.json'), 'utf8'));
const clipDir = path.join(ROOT, 'assets/moves/2k26/clips-animit');
const held = new Set(fs.readdirSync(clipDir).map(f => f.split('.')[0].toUpperCase()));
const baked = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/moves/2k26/k26-baked-manifest.json'), 'utf8'));
const bakedHashes = new Set((baked.clips || []).map(c => String(c.clipHash || '').toUpperCase()));

const cols = ['key', 'name', 'paired', 'mode', 'pairing', 'frames', 'clip_a', 'clip_d',
  'gate', 'fails', 'clips_held', 'status', 'contact_min', 'pelvis_sep_min', 'sep0',
  'end_speed', 'reselect_candidate'];
const rows = [], totals = { entries: 0, paired: 0, singles: 0, gate_pass: 0, gate_fail: 0,
  wireable_now: 0, gate_pass_clip_missing: 0, clip_status_unknown: 0,
  exact_j_opponent: 0, exact_root_yaw: 0, not_exact: 0, reversal_named: 0, reversal_gate_pass: 0 };
const failBy = {};
for (const r of imp.rows) {
  const sc = r.source_clips || {};
  const a = sc.a ? String(sc.a).toUpperCase() : null;
  const d = sc.d ? String(sc.d).toUpperCase() : null;
  const want = [a, d].filter(Boolean);
  const heldCount = want.filter(h => held.has(h) || bakedHashes.has(h)).length;
  const gatePass = !(r.evidence_fails && r.evidence_fails.length);
  const pairing = pairingClass(r.mode, r.paired);
  let status;
  if (!want.length) status = 'clip-status-unknown';
  else if (gatePass && heldCount === want.length) status = 'wireable-now';
  else if (gatePass) status = 'gate-pass-clip-missing';
  else status = 'gate-fail';
  totals.entries++; totals[r.paired ? 'paired' : 'singles']++;
  totals[gatePass ? 'gate_pass' : 'gate_fail']++;
  if (status === 'wireable-now') totals.wireable_now++;
  if (status === 'gate-pass-clip-missing') totals.gate_pass_clip_missing++;
  if (status === 'clip-status-unknown') totals.clip_status_unknown++;
  if (pairing === 'exact-j-opponent-frame0') totals.exact_j_opponent++;
  else if (pairing === 'exact-per-frame-root-yaw') totals.exact_root_yaw++;
  else if (pairing === 'not-exact') totals.not_exact++;
  if (/reversal/i.test(r.name || '')) { totals.reversal_named++; if (gatePass) totals.reversal_gate_pass++; }
  for (const f of r.evidence_fails || []) failBy[f] = (failBy[f] || 0) + 1;
  rows.push([r.key, r.name || null, r.paired ? 1 : 0, r.mode || null, pairing,
    r.frames || null, a, d, gatePass ? 'pass' : 'fail',
    (r.evidence_fails || []).join(',') || null,
    want.length ? heldCount + '/' + want.length : null, status,
    r.contact_min ?? null, r.pelvis_sep_min ?? null, r.sep0 ?? null,
    r.end_speed ?? null, r.reselect_candidate || null]);
}
const out = {
  schema: 'bannon/source-exact-registry/v1',
  generated: '2026-12-18',
  source: imp.source,
  unknown_rule: 'File-given names only. TBD/unknown stays unknown; motion key and clip hash only. No invented names, no guessed pairing: no exact data = not-exact, quarantined, never shown as paired proof.',
  pairing_rules: {
    'exact-j-opponent-frame0': 'Attacker clip J_Opponent track: defender placed at attacker J_Opponent frame-0 position+yaw, rigid whole trajectory.',
    'exact-per-frame-root-yaw': 'No J_Opponent: per-frame _root yaw about origin applied to both bodies; the paired animation directs both bodies, reorientation/twist/repositioning built into the files.',
    'not-exact': 'No exact pairing data held. Labelled, quarantined, never proof-shown as paired.',
    single: 'Single-actor source clip, source FK hierarchy as authored.'
  },
  totals, gate_fail_by_class: failBy,
  columns: cols, rows
};
const dest = path.join(ROOT, 'assets/moves/2k26/source-exact-registry.json');
fs.writeFileSync(dest, JSON.stringify(out));
console.log('wrote', path.relative(ROOT, dest), fs.statSync(dest).size, 'bytes');
console.log(JSON.stringify(totals, null, 1));
console.log('gate fails by class', JSON.stringify(failBy));
