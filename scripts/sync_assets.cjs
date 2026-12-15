#!/usr/bin/env node
/* Sync referenced model/character GLBs from their source repo into this repo folder.
   Delivery model: game repo stays lean; assets/asset-manifest.json lists every GLB the
   shipped code references, each with source_repo + source_ref + source_path + bytes +
   git_blob_sha (manifest v2, 2026-12-15). 156/806 already live in Bannon-game git
   (153 byte-exact + 3 intentional phone-sized/rescaled variants that sync must never
   overwrite without --force); the other 650 (5.05 GB) are materialized locally
   (device/APK/served folder cache) via authenticated gh, verified by byte size AND
   git blob sha before writing.
   Usage: node scripts/sync_assets.cjs --check | --pilot | --all
          [--only <path-substring>]... [--dest <dir>] [--limit N]
          [--verify-sha] [--force]
   --check   report present/missing only (exit 2 if anything missing)
   --dest    write/report under <dir> instead of the repo root (clean-room test)
   --only    restrict scope to paths containing the substring (repeatable)
   --verify-sha  in --check, also hash present files and compare git blob sha
   --force   allow overwriting in-repo variant files with archive originals */
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const { execFileSync } = require('child_process');
const ROOT = path.dirname(__dirname);
const man = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/asset-manifest.json'), 'utf8'));
const args = process.argv.slice(2);
const mode = args.includes('--all') ? 'all' : args.includes('--pilot') ? 'pilot' : 'check';
const force = args.includes('--force');
const verifySha = args.includes('--verify-sha');
const limI = args.indexOf('--limit');
const limit = limI >= 0 ? parseInt(args[limI + 1], 10) : Infinity;
const destI = args.indexOf('--dest');
const DEST = destI >= 0 ? path.resolve(args[destI + 1]) : ROOT;
const only = [];
for (let i = 0; i < args.length; i++) if (args[i] === '--only' && args[i + 1]) only.push(args[i + 1]);

let files = man.files;
if (mode === 'pilot') files = files.filter(f => man.pilot_in_repo.includes(f.path));
if (only.length) files = files.filter(f => only.some(s => f.path.includes(s)));

function blobSha(buf) {
  return crypto.createHash('sha1')
    .update(Buffer.from(`blob ${buf.length}\0`)).update(buf).digest('hex');
}
// state: exact | variant | missing | wrong-size
function stateOf(f) {
  const p = path.join(DEST, f.path);
  if (!fs.existsSync(p)) return 'missing';
  const size = fs.statSync(p).size;
  if (size === f.bytes) {
    if (verifySha && blobSha(fs.readFileSync(p)) !== f.git_blob_sha) return 'wrong-size';
    return 'exact';
  }
  if (f.delivery === 'in_bannon_game_git_variant' && size === f.in_repo_bytes) {
    if (verifySha && blobSha(fs.readFileSync(p)) !== f.in_repo_git_blob_sha) return 'wrong-size';
    return 'variant';
  }
  return 'wrong-size';
}

let exact = 0, variant = 0, missing = 0, missingBytes = 0;
const byTree = {};
for (const f of files) {
  const s = stateOf(f);
  byTree[f.tree] = byTree[f.tree] || { exact: 0, variant: 0, missing: 0, total: 0 };
  byTree[f.tree].total++;
  if (s === 'exact') { exact++; byTree[f.tree].exact++; }
  else if (s === 'variant') { variant++; byTree[f.tree].variant++; }
  else { missing++; missingBytes += f.bytes; byTree[f.tree].missing++; }
}
console.log(`manifest v${man.version}: ${man.counts.referenced_glb} referenced GLBs (${(man.counts.total_bytes / 1e9).toFixed(2)} GB), ` +
  `${man.counts.in_bannon_game_git} in Bannon-game git (${man.counts.in_bannon_game_git_byte_exact} byte-exact + ${man.counts.in_bannon_game_git_variant} variants), ` +
  `${man.counts.sync_from_source} sync-from-source (${(man.counts.sync_from_source_bytes / 1e9).toFixed(2)} GB)`);
console.log(`scope=${mode}${only.length ? ' only=' + only.join(',') : ''} dest=${DEST}: ` +
  `present ${exact + variant}/${files.length} (exact ${exact}, in-repo variant ${variant}), missing ${missing} (${(missingBytes / 1e9).toFixed(2)} GB)`);
for (const t of Object.keys(byTree).sort()) {
  const b = byTree[t];
  console.log(`  ${t}: present ${b.exact + b.variant}/${b.total} (exact ${b.exact}, variant ${b.variant}), missing ${b.missing}`);
}
if (mode === 'check') process.exit(missing ? 2 : 0);

let done = 0, keptVariant = 0;
const failures = [];
for (const f of files) {
  if (done >= limit) break;
  const s = stateOf(f);
  if (s === 'exact') continue;
  if (s === 'variant' && !force) { keptVariant++; continue; }
  const p = path.join(DEST, f.path);
  fs.mkdirSync(path.dirname(p), { recursive: true });
  const srcRepo = f.source_repo || man.source_repo;
  const srcRef = f.source_ref || man.source_ref;
  const srcPath = f.source_path || f.path;
  // Contents API stream-errors on many large GLBs; git blob API by sha is the
  // reliable route (measured 2026-12-14). Blob first, contents fallback, retry.
  let buf = null, lastErr = null;
  for (let attempt = 0; attempt < 3 && !buf; attempt++) {
    const routes = f.git_blob_sha
      ? [`repos/${srcRepo}/git/blobs/${f.git_blob_sha}`,
         `repos/${srcRepo}/contents/${srcPath}?ref=${srcRef}`]
      : [`repos/${srcRepo}/contents/${srcPath}?ref=${srcRef}`];
    for (const route of routes) {
      try {
        const b = execFileSync('gh', ['api', '-H', 'Accept: application/vnd.github.raw', route],
          { maxBuffer: 512 * 1024 * 1024 });
        if (b.length !== f.bytes) {
          lastErr = new Error(`size mismatch ${f.path}: got ${b.length} want ${f.bytes}`);
          continue;
        }
        if (f.git_blob_sha && blobSha(b) !== f.git_blob_sha) {
          lastErr = new Error(`blob sha mismatch ${f.path}: got ${blobSha(b)} want ${f.git_blob_sha}`);
          continue;
        }
        buf = b; break;
      } catch (e) { lastErr = e; }
    }
  }
  if (!buf) {
    failures.push(f.path + ': ' + (lastErr && lastErr.message));
    console.log('FAIL', f.path);
    continue;
  }
  const tmp = p + '.sync-tmp';
  fs.writeFileSync(tmp, buf);
  fs.renameSync(tmp, p);
  done++;
  console.log(`synced ${f.path} (${(f.bytes / 1e6).toFixed(1)} MB, blob sha verified)`);
}
console.log(`done: ${done} file(s) synced, ${keptVariant} in-repo variant(s) kept, ${failures.length} failed`);
if (failures.length) { failures.forEach(f => console.log('FAILED', f)); process.exit(1); }
