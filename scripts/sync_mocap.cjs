#!/usr/bin/env node
/* Sync raw mocap FBX from the archive repo into this repo folder.
   Delivery model (same as scripts/sync_assets.cjs for models): game repo stays
   lean; assets/mocap/mocap-manifest.json lists every mocap file in the archive
   (path, bytes, git blob sha, what references it, whether a baked clip exists).
   This script materializes files locally (served folder / APK cache / authoring)
   via authenticated gh, verifying size. Synced FBX are a local cache — do not
   commit them (1.68 GB total); the manifest is the committed record.

   Playback does not need these files: baked clips in assets/moves/clips/*.jgz
   are what loadClipFor plays. Raw FBX here serve authoring/re-bake and the
   clips that have no baked version yet.

   Usage: node scripts/sync_mocap.cjs --check | --core | --referenced | --all [--limit N]
     --check       report present/missing for the whole manifest, download nothing
     --core        BANNON_MOCAP CORE set + root walking/running (manifest core_sync)
     --referenced  every archive file the shipped bulk loader names
     --all         the whole archive mocap tree (1.68 GB) */
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const ROOT = path.dirname(__dirname);
const man = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/mocap/mocap-manifest.json'), 'utf8'));
const args = process.argv.slice(2);
const mode = args.includes('--all') ? 'all'
  : args.includes('--referenced') ? 'referenced'
  : args.includes('--core') ? 'core' : 'check';
const limI = args.indexOf('--limit'); const limit = limI >= 0 ? parseInt(args[limI + 1], 10) : Infinity;

let files = man.files;
if (mode === 'core') files = man.files.filter(f => man.core_sync.includes(f.path));
if (mode === 'referenced') files = man.files.filter(f =>
  f.referenced_by.some(r => r === 'bulk_assets' || r === 'bulk_combat'));

let present = 0, missing = 0, missingBytes = 0;
for (const f of files) {
  const p = path.join(ROOT, f.path);
  if (fs.existsSync(p) && fs.statSync(p).size === f.bytes) present++;
  else { missing++; missingBytes += f.bytes; }
}
console.log(`mocap manifest ${man.counts.archive_files} archive files (${(man.counts.archive_bytes / 1e9).toFixed(2)} GB) from ${man.source_repo}@${man.source_ref}`);
console.log(`scope=${mode}: present ${present}/${files.length}, missing ${missing} (${(missingBytes / 1e6).toFixed(1)} MB)`);
if (mode === 'check') process.exit(missing ? 2 : 0);

let done = 0;
for (const f of files) {
  if (done >= limit) break;
  const p = path.join(ROOT, f.path);
  if (fs.existsSync(p) && fs.statSync(p).size === f.bytes) continue;
  fs.mkdirSync(path.dirname(p), { recursive: true });
  const enc = f.path.split('/').map(encodeURIComponent).join('/');
  const buf = execFileSync('gh', ['api', '-H', 'Accept: application/vnd.github.raw',
    `repos/${man.source_repo}/contents/${enc}?ref=${man.source_ref}`],
    { maxBuffer: 512 * 1024 * 1024 });
  if (buf.length !== f.bytes) throw new Error(`size mismatch ${f.path}: got ${buf.length} want ${f.bytes}`);
  fs.writeFileSync(p, buf); done++;
  console.log(`synced ${f.path} (${(f.bytes / 1e6).toFixed(1)} MB)`);
}
console.log(`done: ${done} file(s) synced`);
