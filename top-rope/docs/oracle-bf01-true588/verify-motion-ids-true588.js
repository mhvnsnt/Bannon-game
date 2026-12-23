'use strict';
// verify-motion-ids-true588.js — every one of the 588 target motions must have
// >=1 clip record (header motion ID u32 @ record offset 0x08) in its source file.
// Usage: node verify-motion-ids-true588.js <out-root> <targets.tsv>
//   targets.tsv rows: relpath<TAB>catalog_expanded_bytes<TAB>motion_id,motion_id,...
const fs = require('node:fs');
const path = require('node:path');
const layout = require('/data/2k/tools/animation-toolchain-src/animation-toolchain/animation/tools/clips-layout');
const [root, tsvPath] = process.argv.slice(2);
if (!root || !tsvPath) { console.error('usage: node verify-motion-ids-true588.js <out-root> <targets.tsv>'); process.exit(2); }
let filesOk = 0, motionsOk = 0, motionsTotal = 0; const failures = [];
for (const line of fs.readFileSync(tsvPath, 'utf8').trim().split('\n')) {
  const [rel, bytes, ids] = line.split('\t');
  const targets = ids.split(',').map(Number); motionsTotal += targets.length;
  const full = path.join(root, rel);
  if (!fs.existsSync(full)) { failures.push(`MISSING ${rel}`); continue; }
  const size = fs.statSync(full).size;
  if (size !== Number(bytes)) { failures.push(`SIZE ${rel}: got ${size} want catalog ${bytes}`); continue; }
  const report = layout.parseFile(full, { includeRaw: false });
  const raw = fs.readFileSync(full);
  const present = new Set();
  for (const r of report.records) present.add(raw.readUInt32LE(r.offset + 0x08));
  const missing = targets.filter(id => !present.has(id));
  if (missing.length) failures.push(`MOTIONS ${rel}: missing ${missing.join(',')} (${report.count} records)`);
  else { filesOk++; motionsOk += targets.length; console.log(`OK ${rel} bytes=${size} records=${report.count} motions=${targets.length}/${targets.length}`); }
}
console.log(`VERIFY-TRUE588 files_ok=${filesOk}/96 motions_ok=${motionsOk}/${motionsTotal}`);
if (failures.length || filesOk !== 96 || motionsOk !== 588) {
  for (const f of failures) console.log(`FAIL ${f}`);
  console.log('VERIFY-TRUE588: FAILED'); process.exit(1);
}
console.log('VERIFY-TRUE588: ALL 588 MOTIONS FOUND IN 96 FILES');
