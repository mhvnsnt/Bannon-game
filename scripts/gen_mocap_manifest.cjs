#!/usr/bin/env node
/* Generate assets/mocap/mocap-manifest.json — the mocap delivery manifest.
   Same pattern as assets/asset-manifest.json (models wiring step 1): this repo
   stays lean, the raw mocap FBX stay in the archive repo (mhvnsnt/Bannon,
   assets/mocap, 1.68 GB), and scripts/sync_mocap.cjs materializes them beside
   the served game on demand, size-verified, via authenticated gh.

   What this records, per file in the archive's assets/mocap tree:
     path / bytes / git_blob_sha   exact source identity
     referenced_by                 which shipped tables name this clip
                                   (bulk ASSETS / COMBAT_CLIPS in
                                   BANNON_v150.src.html, BANNON_MOCAP CORE,
                                   cloned-move clip: refs, drive_manifest.json,
                                   assets/moves/fbx_move_map.json)
     baked_clip                    the converted clip that actually plays at
                                   runtime (assets/moves/clips/<KEY>.json.jgz),
                                   or null when no baked version exists — those
                                   are the clips that still need the raw FBX
                                   (or a bake) to ever animate.

   Usage: node scripts/gen_mocap_manifest.cjs [--check]
     --check  regenerate in memory and fail if the committed manifest differs
              in counts/paths (bytes/shas of the archive may legitimately move)
*/
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const ROOT = path.dirname(__dirname);
const SRC_REPO = 'mhvnsnt/Bannon', SRC_REF = 'main';

function ghApi(p) {
  return JSON.parse(execFileSync('gh', ['api', p], { maxBuffer: 256 * 1024 * 1024 }).toString());
}
function subtreeSha(repo, dir) {
  let cur = SRC_REF;
  for (const part of dir.split('/')) {
    const d = ghApi(`repos/${repo}/git/trees/${cur}`);
    const nxt = d.tree.find(t => t.path === part);
    if (!nxt) throw new Error(`${repo}: ${dir} missing at ${part}`);
    cur = nxt.sha;
  }
  return cur;
}
const keyOf = n => n.replace(/\.fbx$/i, '').toUpperCase().replace(/[^A-Z0-9]/g, '_');

/* ---- shipped-code references, parsed from the shipped source itself ---- */
const src = fs.readFileSync(path.join(ROOT, 'BANNON_v150.src.html'), 'utf8');
function fbxList(marker) {
  const i = src.indexOf(marker); if (i < 0) return [];
  const seg = src.slice(i, src.indexOf('];', i));
  return [...seg.matchAll(/'([^']+\.fbx)'/g)].map(m => m[1]);
}
const bulkAssets = fbxList('const ASSETS = [');
const bulkCombat = fbxList('const COMBAT_CLIPS = [');
const coreMatch = src.match(/var CORE=\[(.*?)\];/s);
const coreNames = coreMatch ? [...coreMatch[1].matchAll(/'([^']+)'/g)].map(m => m[1]) : [];
const clonedRefs = [...new Set([...src.matchAll(/clip:'([^']+\.fbx)'/g)].map(m => m[1]))];
let driveManifest = [];
try { driveManifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/mocap/drive_manifest.json'), 'utf8')).files || []; } catch (_) {}
let fbxMapNames = [];
try {
  const m = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/moves/fbx_move_map.json'), 'utf8'));
  fbxMapNames = (m.clips || []).map(c => c.clip).filter(Boolean);
} catch (_) {}

/* ---- baked (converted) clips present in this repo ---- */
const clipsDir = path.join(ROOT, 'assets/moves/clips');
const bakedStems = new Set(fs.existsSync(clipsDir)
  ? fs.readdirSync(clipsDir).filter(f => f.endsWith('.json.jgz')).map(f => f.replace(/\.json\.jgz$/, ''))
  : []);

/* ---- archive mocap tree ---- */
const sha = subtreeSha(SRC_REPO, 'assets/mocap');
const tree = ghApi(`repos/${SRC_REPO}/git/trees/${sha}?recursive=1`);
if (tree.truncated) throw new Error('mocap tree truncated by GitHub API — refusing a partial manifest');
const blobs = tree.tree.filter(t => t.type === 'blob');

const refSets = [
  ['bulk_assets', new Set(bulkAssets.map(x => x.toLowerCase()))],
  ['bulk_combat', new Set(bulkCombat.map(x => x.toLowerCase()))],
  ['mocap_core', new Set(coreNames.map(x => (x + '.fbx').toLowerCase()))],
  ['cloned_moves', new Set(clonedRefs.map(x => x.toLowerCase()))],
  ['drive_manifest', new Set(driveManifest.map(x => x.toLowerCase()))],
  ['fbx_move_map', new Set(fbxMapNames.map(x => (x + '.fbx').toLowerCase()))],
];

const files = blobs.map(t => {
  const rel = 'assets/mocap/' + t.path;
  const base = path.basename(t.path);
  const refs = refSets.filter(([, s]) => s.has(base.toLowerCase())).map(([n]) => n);
  const k = keyOf(base);
  return {
    path: rel,
    bytes: t.size,
    git_blob_sha: t.sha,
    subtree: t.path.includes('/') ? t.path.split('/')[0] : '(root)',
    ext: (path.extname(base) || '').toLowerCase(),
    referenced_by: refs,
    baked_clip: /\.fbx$/i.test(base) && bakedStems.has(k) ? `assets/moves/clips/${k}.json.jgz` : null,
  };
}).sort((a, b) => a.path.localeCompare(b.path));

/* core sync set: the BANNON_MOCAP CORE clips (drive/) + the root locomotion
   FBX the bulk list names (walking/running have no baked version) */
const coreSync = [];
for (const n of coreNames) {
  const f = files.find(x => x.path === `assets/mocap/drive/${n}.fbx`);
  if (f) coreSync.push(f.path);
}
for (const extra of ['assets/mocap/walking.fbx', 'assets/mocap/running.fbx']) {
  if (files.some(x => x.path === extra) && !coreSync.includes(extra)) coreSync.push(extra);
}
const referenced = files.filter(f => f.referenced_by.some(r => r === 'bulk_assets' || r === 'bulk_combat'));
const bulkUnion = [...new Set([...bulkAssets, ...bulkCombat])];
const bulkHaveArchive = bulkUnion.filter(n => files.some(f => path.basename(f.path).toLowerCase() === n.toLowerCase()));

/* Local stripped skeleton FBX landed in THIS repo (assets/mocap/drive/):
   Mixamo re-downloads stripped to animation-only by
   tools/mocap/strip_fbx_skeleton.py (batch 1, 2026-12-15,
   docs/MIXAMO_BATCH1_BAKE_2026-12-15.md). The 43 MB With-Skin originals
   stay out of git; these ~0.3-0.5 MB files match the held skeleton-only
   byte class and re-bake byte-identical. They count as bulk-present. */
const crypto = require('crypto');
const localDir = path.join(ROOT, 'assets/mocap/drive');
const localFiles = (fs.existsSync(localDir) ? fs.readdirSync(localDir) : [])
  .filter(f => /\.fbx$/i.test(f)).sort()
  .map(f => {
    const p = path.join(localDir, f), buf = fs.readFileSync(p);
    const k = keyOf(f);
    return {
      path: 'assets/mocap/drive/' + f,
      bytes: buf.length,
      sha256: crypto.createHash('sha256').update(buf).digest('hex'),
      kind: 'local stripped skeleton FBX (animation-only)',
      baked_clip: bakedStems.has(k) ? `assets/moves/clips/${k}.json.jgz` : null,
    };
  });
const bulkHaveLocal = bulkUnion.filter(n =>
  !bulkHaveArchive.includes(n) &&
  localFiles.some(f => path.basename(f.path).toLowerCase() === n.toLowerCase()));
const bulkHave = [...bulkHaveArchive, ...bulkHaveLocal];

const counts = {
  archive_files: files.length,
  archive_bytes: files.reduce((s, f) => s + f.bytes, 0),
  fbx: files.filter(f => f.ext === '.fbx').length,
  drive_fbx: files.filter(f => f.subtree === 'drive' && f.ext === '.fbx').length,
  root_fbx: files.filter(f => f.subtree === '(root)' && f.ext === '.fbx').length,
  bulk_referenced_names: bulkUnion.length,
  bulk_referenced_present_in_archive: bulkHaveArchive.length,
  bulk_referenced_present_local_stripped: bulkHaveLocal.length,
  bulk_referenced_present_total: bulkHave.length,
  bulk_referenced_missing_everywhere: bulkUnion.length - bulkHave.length,
  local_stripped_fbx: localFiles.length,
  local_stripped_bytes: localFiles.reduce((s, f) => s + f.bytes, 0),
  referenced_files_in_archive: referenced.length,
  referenced_bytes: referenced.reduce((s, f) => s + f.bytes, 0),
  core_sync_files: coreSync.length,
  core_sync_bytes: files.filter(f => coreSync.includes(f.path)).reduce((s, f) => s + f.bytes, 0),
  fbx_with_baked_clip: files.filter(f => f.baked_clip).length,
  fbx_without_baked_clip: files.filter(f => f.ext === '.fbx' && !f.baked_clip).length,
  baked_clips_in_repo: bakedStems.size,
};

const manifest = {
  version: 1,
  generated: new Date().toISOString().slice(0, 10),
  system: 'mocap wiring (lane B, 2026-12-14)',
  source_repo: SRC_REPO,
  source_ref: SRC_REF,
  note: 'Every file in the archive repo assets/mocap tree (raw mocap FBX + crash_dummy.glb + JSON manifests), ' +
    'with which shipped tables reference it and whether a baked clip (assets/moves/clips/<KEY>.json.jgz, ' +
    'the format that actually plays) exists in this repo. Sync raw FBX beside the served game with: ' +
    'node scripts/sync_mocap.cjs --check | --core | --referenced | --all [--limit N]. ' +
    'local_files lists stripped animation-only skeleton FBX landed in this repo under assets/mocap/drive/ ' +
    '(Mixamo re-downloads; the With-Skin originals stay out of git), counted in bulk_referenced_present_total. ' +
    'Runtime playback is baked-first (loadClipFor / __clipJsonFetch); raw FBX parse is authoring-only ' +
    '(window.ALLOW_RUNTIME_FBX=true) except small local files with no baked version. ' +
    'Regenerate: node scripts/gen_mocap_manifest.cjs',
  counts,
  core_sync: coreSync,
  bulk_missing_names: bulkUnion.filter(n => !bulkHave.includes(n)).sort(),
  local_files: localFiles,
  files,
};

const outPath = path.join(ROOT, 'assets/mocap/mocap-manifest.json');
if (process.argv.includes('--check')) {
  const cur = JSON.parse(fs.readFileSync(outPath, 'utf8'));
  const same = JSON.stringify(cur.counts) === JSON.stringify(counts) &&
    cur.files.length === files.length &&
    cur.files.every((f, i) => f.path === files[i].path);
  console.log(same ? 'MOCAP MANIFEST UP TO DATE' : 'MOCAP MANIFEST STALE — rerun gen_mocap_manifest.cjs');
  process.exit(same ? 0 : 1);
}
fs.writeFileSync(outPath, JSON.stringify(manifest, null, 1) + '\n');
console.log(`wrote assets/mocap/mocap-manifest.json`);
console.log(JSON.stringify(counts, null, 1));
