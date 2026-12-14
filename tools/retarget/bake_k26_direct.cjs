/* bake_k26_direct.cjs — bake ALL 97 landed AnimIT 2K26 clips into engine
 * STUDIO clips via the direct converter (k26-direct.js), plus the LIFT/DLV
 * grapple segments, and the clips_available / clip_conventions patch files.
 *
 * Reproducible from the repo alone: inputs are all in the tree
 * (assets/moves/2k26/clips-animit/*.json, clip-joint-hashes.json,
 * k26-clip-roles.json, tools/retarget/skeleton_ref_26.json) + the two
 * converter modules. Run from the repo root:
 *   node tools/retarget/bake_k26_direct.cjs \
 *     --clips-dir assets/moves/2k26/clips-animit \
 *     --out-dir assets/moves/clips
 * Every clip is validated with retarget-core.validateStudioClip and its
 * convention margin measured with k26-direct.measureConventionDirect.
 * Fails (exit 1) on any invalid clip, any convention that is not ABSOLUTE,
 * or any name collision with the live clips_available.json.
 *
 * Naming: K26_<MOTION>_<ROLE>_<HASH8> (ROLE ATK/VIC/REV/ENT).
 * Segments: K26_<MOTION>_<ROLE>_LIFT_<HASH8> / _DLV_<HASH8>, split at the
 * receiver's apex frame (FK max hips height); both roles at the same frame
 * indices (pairs are time-aligned). The 50079 native phase clips
 * (a080/b080 lift, a001/b001 carry, a002/a003 deliver) are baked whole and
 * NOT re-segmented. The f465 full pair IS segmented (it is the full move).
 */
'use strict';

const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const CORE = require('./retarget-core.js');
const K26 = require('./k26-direct.js');

function readJson(p) { return JSON.parse(fs.readFileSync(p, 'utf8')); }

function parseArgs(argv) {
  const a = {};
  for (let i = 0; i < argv.length; i++) {
    const m = argv[i].match(/^--([a-z-]+)(?:=(.*))?$/);
    if (!m) continue;
    if (m[2] !== undefined) a[m[1]] = m[2];
    else if (i + 1 < argv.length && !argv[i + 1].startsWith('--')) a[m[1]] = argv[++i];
    else a[m[1]] = true;
  }
  return a;
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  const repoRoot = args['repo-root'] ? path.resolve(args['repo-root']) : path.resolve(__dirname, '..', '..');
  const clipsDir = path.resolve(args['clips-dir'] || path.join(repoRoot, 'assets/moves/2k26/clips-animit'));
  const outDir = path.resolve(args['out-dir'] || path.join(repoRoot, 'assets/moves/clips'));
  const keyStep = args['key-step'] ? parseInt(args['key-step'], 10) : 2;
  const only = args.only ? new Set(args.only.split(',')) : null;
  const skipValidation = args['skip-validation'] === true || args['skip-validation'] === 'true';

  const hashes = readJson(path.join(repoRoot, 'assets/moves/2k26/clip-joint-hashes.json'));
  const skeleton = readJson(path.join(repoRoot, 'tools/retarget/skeleton_ref_26.json'));
  const roles = readJson(path.join(repoRoot, 'assets/moves/2k26/k26-clip-roles.json')).clips;
  const rest = K26.loadRest26(skeleton);
  console.log(`rest: ${rest.count} joints loaded`);

  // collision guard: the live name registry (if present). The engine unions
  // both arrays (AVAIL[n] for names + keys), so check both.
  const liveNames = new Set();
  const availPath = path.join(repoRoot, 'assets/moves/clips_available.json');
  if (fs.existsSync(availPath)) {
    const avail = readJson(availPath);
    (avail.names || []).forEach(c => liveNames.add(c));
    (avail.keys || []).forEach(c => liveNames.add(c));
  }

  fs.mkdirSync(outDir, { recursive: true });

  const manifest = [];
  const conventions = {};
  const availNames = [];
  const errors = [];
  let bytesJson = 0, bytesJgz = 0;

  function writeClip(name, studio) {
    const json = JSON.stringify(studio);
    const jgz = zlib.gzipSync(Buffer.from(json, 'utf8'), { level: 9 });
    fs.writeFileSync(path.join(outDir, name + '.json'), json);
    fs.writeFileSync(path.join(outDir, name + '.json.jgz'), jgz);
    bytesJson += json.length; bytesJgz += jgz.length;
    availNames.push(name);
    return { jsonBytes: json.length, jgzBytes: jgz.length };
  }

  function convertAndWrite(name, clip, meta) {
    const r = K26.animitToStudioDirect(clip, hashes, rest, {
      keyStep,
      frameStart: meta.frameStart, frameEnd: meta.frameEnd,
      name, source: meta.source || 'animit-2k26'
    });
    if (!r.ok) { errors.push(`${name}: conversion failed (${r.reason})`); return null; }
    const clip2 = r.clip;
    if (!skipValidation) {
      const v = CORE.validateStudioClip(clip2);
      if (!v.ok) { errors.push(`${name}: validateStudioClip failed: ${v.errors.join('; ')}`); return null; }
    }
    const conv = K26.measureConventionDirect(clip2, clip, hashes, rest);
    if (!conv.absolute) {
      errors.push(`${name}: convention NOT absolute (margin ${conv.margin.toFixed(2)}m, offset ${conv.offsetScore.toFixed(2)}m, absolute ${conv.absoluteScore.toFixed(3)}m)`);
      return null;
    }
    const sizes = writeClip(name, clip2);
    conventions[name] = {
      absolute: true,
      margin: Math.round(conv.margin * 1000) / 1000,
      offsetScore: Math.round(conv.offsetScore * 1000) / 1000,
      absoluteScore: Math.round(conv.absoluteScore * 1000) / 1000,
      meanOffsetScore: Math.round(conv.meanOffsetScore * 1000) / 1000,
      meanAbsoluteScore: Math.round(conv.meanAbsoluteScore * 1000) / 1000,
      source: 'k26-direct-baked'
    };
    manifest.push(Object.assign({
      name, kind: meta.kind || 'full',
      clipHash: clip.clip_hash, motionId: clip.motion_id,
      moveName: clip.move_name, dur: clip2.dur,
      keys: clip2.keys.length, mapped: r.meta.mapped.length,
      dropped: r.meta.dropped.length, insertedKeys: r.meta.insertedKeys || 0,
      frameRange: r.meta.frameRange
    }, sizes));
    return r;
  }

  // --- apex frame of a clip: argmax of the receiver's FK hips height (m) ---
  function apexFrame(clip) {
    const res = K26.resolveClip(clip, hashes);
    let best = 0, bestY = -Infinity;
    for (let f = 0; f < res.frames; f++) {
      const lQ = {}, lT = {};
      res.mapped.forEach(b => {
        const tr = res.named[b];
        const qi = Math.min(f, tr.q.length - 1);
        const ti = Math.min(f, tr.t.length - 1);
        lQ[b] = K26.k26QuatToThree(tr.q[qi]);
        const t3 = K26.k26VecToThree(tr.t[ti] || [0, 0, 0]);
        const rt = rest.restT[b] || [0, 0, 0];
        lT[b] = [rt[0] + t3[0] / 100, rt[1] + t3[1] / 100, rt[2] + t3[2] / 100];
      });
      const fk = K26.fkFrame26(rest, lQ, lT);
      const y = fk.pos.J_Hips ? fk.pos.J_Hips[1] : 0;
      if (y > bestY) { bestY = y; best = f; }
    }
    return { frame: best, height: bestY };
  }

  // --- load the clips ---
  const files = fs.readdirSync(clipsDir)
    .filter(f => f.endsWith('.json') && f !== 'clips-manifest.json' && f !== 'decode-report.json')
    .sort();
  const clips = {};
  for (const f of files) {
    const clip = readJson(path.join(clipsDir, f));
    if (!clip.ok) { errors.push(`${f}: clip.ok is false`); continue; }
    clips[clip.clip_hash] = clip;
  }
  console.log(`clips: ${Object.keys(clips).length} loaded`);

  // --- 1. bake every clip whole ---
  const bakedNames = {};
  for (const hash of Object.keys(clips).sort()) {
    const role = roles[hash];
    if (!role) { errors.push(`${hash}: no entry in k26-clip-roles.json`); continue; }
    const name = `K26_${role.motion_id}_${role.role}_${hash.slice(0, 8)}`;
    if (only && !only.has(name) && !only.has(hash)) continue;
    if (liveNames.has(name)) { errors.push(`${name}: collision with clips_available.json`); continue; }
    const r = convertAndWrite(name, clips[hash], { kind: 'full', source: role.clip_name || 'animit-2k26' });
    if (r) bakedNames[hash] = name;
  }

  // --- 2b. windowed strike clips (the strike child's verified windows) ---
  // The full clips are 2-5.5 s; the strike itself is a ~1 s window inside
  // (the rest is setup/recovery). A strike bound to the full clip would play
  // at 3-7x over the attack window. The _WIN clip is the window only, so the
  // contact lands at the recorded phase (see k26-clip-roles.json).
  for (const hash of Object.keys(clips).sort()) {
    const role = roles[hash];
    if (!role || !role.window || !role.contact) continue;
    const name = `K26_${role.motion_id}_${role.role}_${hash.slice(0, 8)}_WIN`;
    if (only && !only.has(name) && !only.has(hash)) continue;
    if (liveNames.has(name)) { errors.push(`${name}: collision with clips_available.json`); continue; }
    const r = convertAndWrite(name, clips[hash], {
      kind: 'window', frameStart: role.window[0], frameEnd: role.window[1],
      source: role.clip_name || 'animit-2k26'
    });
    if (r) {
      const m = manifest[manifest.length - 1];
      m.contactPhase = Math.round((role.contact - role.window[0]) / (role.window[1] - role.window[0]) * 10000) / 10000;
      m.strike = role.strike || null;
    }
  }

  // --- 2. grapple segments (paired grapples only) ---
  const GRAPPLE_MOTIONS = new Set([1294, 15409, 4022, 50005, 50079, 50199, 50378, 50552, 11752, 11753]);
  const NATIVE_PHASE = new Set(['50079a080', '50079b080', '50079a001', '50079b001', '50079a002', '50079b002', '50079a003', '50079b003']);
  const donePairs = new Set();
  for (const hash of Object.keys(clips).sort()) {
    const role = roles[hash];
    if (!role || !role.pair) continue;
    if (!GRAPPLE_MOTIONS.has(role.motion_id)) continue;
    const pairKey = [hash, role.pair].sort().join('|');
    if (donePairs.has(pairKey)) continue;
    donePairs.add(pairKey);
    const vicHash = roles[hash].role === 'VIC' ? hash : role.pair;
    const atkHash = vicHash === hash ? role.pair : hash;
    const vicName = roles[vicHash] && roles[vicHash].clip_name;
    if (vicName && NATIVE_PHASE.has(vicName)) {
      console.log(`  skip segments for ${vicName} (native phase clip)`);
      continue;
    }
    const vicClip = clips[vicHash], atkClip = clips[atkHash];
    if (!vicClip || !atkClip) { errors.push(`pair ${pairKey}: missing clip`); continue; }
    const mid = role.motion_id;
    const aH8 = atkHash.slice(0, 8), vH8 = vicHash.slice(0, 8);
    const aRole = roles[atkHash].role, vRole = roles[vicHash].role;
    const segNames = [
      `K26_${mid}_${aRole}_LIFT_${aH8}`, `K26_${mid}_${vRole}_LIFT_${vH8}`,
      `K26_${mid}_${aRole}_DLV_${aH8}`, `K26_${mid}_${vRole}_DLV_${vH8}`
    ];
    if (only && !segNames.some(n => only.has(n))) continue;
    const apex = apexFrame(vicClip);
    console.log(`  segment ${mid} (${roles[atkHash].clip_name || atkHash.slice(0, 8)}): apex f${apex.frame} (${apex.height.toFixed(2)}m)`);
    convertAndWrite(`K26_${mid}_${aRole}_LIFT_${aH8}`, atkClip,
      { kind: 'lift', frameStart: 0, frameEnd: apex.frame, source: roles[atkHash].clip_name || 'animit-2k26' });
    convertAndWrite(`K26_${mid}_${vRole}_LIFT_${vH8}`, vicClip,
      { kind: 'lift', frameStart: 0, frameEnd: apex.frame, source: roles[vicHash].clip_name || 'animit-2k26' });
    convertAndWrite(`K26_${mid}_${aRole}_DLV_${aH8}`, atkClip,
      { kind: 'deliver', frameStart: apex.frame, frameEnd: atkClip.frames - 1, source: roles[atkHash].clip_name || 'animit-2k26' });
    convertAndWrite(`K26_${mid}_${vRole}_DLV_${vH8}`, vicClip,
      { kind: 'deliver', frameStart: apex.frame, frameEnd: vicClip.frames - 1, source: roles[vicHash].clip_name || 'animit-2k26' });
  }

  // --- 3. patches + manifest (patch shapes match the retarget lane's:
  // clips_available.{retarget,k26}-patch.json = {_note, names};
  // clip_conventions.{retarget,k26}-patch.json = {_note, clips}) ---
  const patchDir = path.join(repoRoot, 'assets/moves');
  fs.writeFileSync(path.join(patchDir, 'clips_available.k26-patch.json'),
    JSON.stringify({
      _note: 'Merge into assets/moves/clips_available.json (names + keys, count updated). K26 direct-baked 2K26 AnimIT clips (k26-direct/' + K26.VERSION + ').',
      names: availNames.sort()
    }, null, 1));
  fs.writeFileSync(path.join(patchDir, 'clip_conventions.k26-patch.json'),
    JSON.stringify({
      _note: 'Merge into assets/moves/clip_conventions.json under "clips" (' + Object.keys(conventions).length + ' entries). Measured by k26-direct measureConventionDirect: pose-reproduction vs the source clip on the 2K26 rest at 4 phases; margin = max-joint-error(offset) - max-joint-error(absolute) in meters. The engine applies rows with margin >= 1.0. Belt-and-suspenders: the baked clips also carry __conv=true in the file itself.',
      clips: conventions
    }, null, 1));
  fs.writeFileSync(path.join(repoRoot, 'assets/moves/2k26/k26-baked-manifest.json'),
    JSON.stringify({
      format: 'bannon-k26-baked-manifest/1',
      core: 'k26-direct/' + K26.VERSION,
      keyStep,
      totals: {
        clips: manifest.length,
        jsonBytes: bytesJson, jgzBytes: bytesJgz,
        jsonMB: Math.round(bytesJson / 1048576 * 100) / 100,
        jgzMB: Math.round(bytesJgz / 1048576 * 100) / 100
      },
      clips: manifest
    }, null, 1));

  console.log(`\nbaked: ${manifest.length} clips (${availNames.length} names)`);
  console.log(`sizes: JSON ${(bytesJson / 1048576).toFixed(2)} MB, .jgz ${(bytesJgz / 1048576).toFixed(2)} MB`);
  if (errors.length) {
    console.log(`\nERRORS (${errors.length}):`);
    errors.forEach(e => console.log('  ' + e));
    process.exit(1);
  }
  console.log('all clips valid, all conventions ABSOLUTE');
}

main();
