// render_routes.cjs — probe which render/capture routes are ACTUALLY held
// and usable on this machine, ranked fastest-verified first.
// Owner direction 2026-12-19 21:07: stop slow browser contention as sole
// proof; use top in-engine/open routes (Godot/GDevelop/Kaggle/ffmpeg/node),
// fastest verified route, no fake claims.
//
// Usage: node tools/harness/render_routes.cjs [--bench] [--json]
//   default: presence + --version probes only (cheap, seconds).
//   --bench: adds 90-frame ffmpeg encode + telemetry.jsonl parse timing.
// A route is VERIFIED only if its binary exists AND --version exits 0.
// Anything else prints NOT HELD with the exact install/wire step.
// This script never installs, downloads, logs in, or reads credential
// contents (existence check only for ~/.kaggle/kaggle.json).
'use strict';
const fs = require('fs'), os = require('os'), path = require('path');
const { spawnSync } = require('child_process');
const HOME = os.homedir();
const ROOT = process.env.GAME_ROOT || path.resolve(__dirname, '..', '..');
const BENCH = process.argv.includes('--bench');
const JSON_OUT = process.argv.includes('--json');

function which(cmd) {
  for (const d of (process.env.PATH || '').split(':')) {
    const p = path.join(d, cmd);
    try { fs.accessSync(p, fs.constants.X_OK); return p; } catch (_) {}
  }
  return null;
}
function firstExisting(cands) {
  for (const c of cands) { try { fs.accessSync(c, fs.constants.X_OK); return c; } catch (_) {} }
  return null;
}
function glob1(dir, re) { // one-level glob, returns sorted full paths
  try { return fs.readdirSync(dir).filter(n => re.test(n)).sort().map(n => path.join(dir, n)); }
  catch (_) { return []; }
}
function version(bin, args, timeoutMs = 30000) {
  if (!bin) return null;
  const t0 = Date.now();
  const r = spawnSync(bin, args, { encoding: 'utf8', timeout: timeoutMs });
  const wallS = +((Date.now() - t0) / 1000).toFixed(2);
  if (r.error || r.status !== 0) return { ok: false, wallS, err: String(r.error || ('exit ' + r.status)) };
  return { ok: true, wallS, text: ((r.stdout || '') + (r.stderr || '')).trim().split('\n')[0] };
}
function contention() {
  const load1 = parseFloat(fs.readFileSync('/proc/loadavg', 'utf8').split(' ')[0]);
  const mem = fs.readFileSync('/proc/meminfo', 'utf8');
  const availMb = Math.round(+((mem.match(/MemAvailable:\s+(\d+) kB/) || [])[1] || 0) / 1024);
  return { load1, availMb, cpus: os.cpus().length,
           quiet: load1 <= 8 && availMb >= 2000 }; // gate6 quiet-window bar
}

// --- discover held binaries (PATH first, then known held locations) ---
const godotBin = which('godot') || which('godot4') || firstExisting(
  glob1(path.join(HOME, 'workspace/tools/godot'), /^Godot_.*linux.*$/));
const blenderBin = which('blender') || firstExisting(
  glob1(path.join(HOME, 'workspace/tools'), /^blender-.*-linux-x64$/)
    .map(d => path.join(d, 'blender')));
const pwCache = path.join(HOME, '.cache/ms-playwright');
const headlessShell = firstExisting(
  glob1(pwCache, /^chromium_headless_shell-/)
    .map(d => path.join(d, 'chrome-linux/headless_shell')));
const fullChrome = firstExisting(
  glob1(pwCache, /^chromium-\d+$/).map(d => path.join(d, 'chrome-linux/chrome')));
const ffmpegBin = which('ffmpeg'), nodeBin = which('node') || process.execPath;
const gdevelopBin = which('gdevelop') || which('GDevelop') || which('gdexport');
const kaggleBin = which('kaggle');
const kaggleCreds = fs.existsSync(path.join(HOME, '.kaggle/kaggle.json')); // existence only
const godotProject = fs.existsSync(path.join(ROOT, 'project.godot'));
const gpu = fs.existsSync('/dev/dri') || !!which('nvidia-smi');

const routes = [];
function add(rank, name, bin, verArgs, use, notHeldStep, extra) {
  const v = bin ? version(bin, verArgs) : null;
  routes.push({ rank, name, status: v && v.ok ? 'VERIFIED' : 'NOT HELD',
    bin: bin || null, version: v && v.ok ? v.text : null,
    versionWallS: v ? v.wallS : null, use,
    ...(v && v.ok ? {} : { installWireStep: notHeldStep }), ...(extra || {}) });
  return v && v.ok;
}

// Rank = order to reach for on THIS VM under contention (cheapest proof first).
add(1, 'node NO_RENDER gate eval (telemetry.jsonl)', nodeBin, ['--version'],
  'Gate math on streamed telemetry, zero rendering. Always run first; ' +
  'a browser render is never the sole proof of a logic gate.',
  'node is required for every harness route; install Node 20+ LTS.');
add(2, 'ffmpeg libx264 encode (frames -> mp4)', ffmpegBin, ['-version'],
  'Assemble captured frames / contact sheets. -threads 2 -preset veryfast ' +
  'at 512x288; encode is never the bottleneck, frame capture is.',
  'apt install ffmpeg (libx264 required).');
add(3, 'Godot headless --write-movie (in-engine render)', godotBin, ['--version'],
  'Deterministic fixed-fps movie render IF a Godot project exists. ' +
  (godotProject ? 'project.godot present in repo root.'
                : 'NO project.godot in this repo: Bannon is a web build, so ' +
                  'this route needs a Godot port/scene before it can render Bannon.'),
  'Download Godot 4.x linux x86_64 from godotengine.org into ' +
  '~/workspace/tools/godot/ and re-run this probe.',
  { godotProjectInRepo: godotProject });
add(4, 'Playwright headless_shell (segmented capture)', headlessShell, ['--version'],
  'Current Bannon proof route: tools/harness/capture_segments.cjs, one ' +
  'segment per process, contention-gated (MAX_LOAD1=12, MIN_AVAIL_MB=2500). ' +
  'SwiftShader software GL: no GPU on this VM, so render cost is CPU cost.',
  'npx playwright install chromium-headless-shell (populates ~/.cache/ms-playwright).',
  { fullChrome: fullChrome || null });
add(5, 'Blender background render (Eevee/Cycles CPU)', blenderBin, ['--version'],
  'Offline stills/turntables of held models: blender -b file.blend -o out ' +
  '-f 1. CPU-only here; use for model proof, not match capture.',
  'Download Blender linux-x64 tarball into ~/workspace/tools/ and re-run probe.');
add(6, 'GDevelop CLI export (--run-command EXPORT_HTML5_EXTERNAL)', gdevelopBin, ['--version'],
  'Exports a GDevelop game.json to HTML5 headlessly; the export then runs ' +
  'in headless_shell like any web build. No GDevelop project in this repo.',
  'NOT HELD: install GDevelop Linux build (gdevelop.io / GitHub 4ian/GDevelop ' +
  'releases) so `gdevelop` is on PATH, or npm i -g gdexporter for the ' +
  'community exporter; then re-run this probe. Needs a game.json project to export.');
add(7, 'Kaggle kernels (free GPU/CPU offload)', kaggleBin, ['--version'],
  'Offload heavy renders off this VM to a free Kaggle kernel. Account ' +
  'exists per owner (2026-12-09) but that is not a wired route until the ' +
  'CLI + token are on this machine and a kernel push/pull round-trip is proven.',
  'NOT WIRED: pip install kaggle; place the account API token at ' +
  '~/.kaggle/kaggle.json (chmod 600, from kaggle.com/settings -> Create New ' +
  'Token; never commit it); verify with `kaggle kernels list --mine`, then ' +
  'prove one push/run/pull round-trip before ranking it as a render route.',
  { credsFilePresent: kaggleCreds });

const bench = {};
if (BENCH) {
  if (ffmpegBin) {
    const out = path.join(os.tmpdir(), 'render-routes-bench.mp4');
    const t0 = Date.now();
    const r = spawnSync(ffmpegBin, ['-hide_banner', '-loglevel', 'error', '-f', 'lavfi',
      '-i', 'testsrc2=size=512x288:rate=30:duration=3', '-c:v', 'libx264',
      '-preset', 'veryfast', '-threads', '2', '-pix_fmt', 'yuv420p', '-y', out],
      { timeout: 180000 });
    const wallS = (Date.now() - t0) / 1000;
    bench.ffmpeg512x288veryfast90f = { rc: r.status, wallS: +wallS.toFixed(2),
      fps: +(90 / wallS).toFixed(1) };
  }
  const tele = [];
  for (const base of ['proof-deepaudit-segments', 'proof-segments']) {
    for (const seg of glob1(path.join(ROOT, base), /.*/)) {
      const f = path.join(seg, 'telemetry.jsonl');
      if (fs.existsSync(f)) tele.push(f);
    }
  }
  if (tele.length) {
    const t0 = Date.now(); let frames = 0, bytes = 0;
    for (const f of tele) {
      const s = fs.readFileSync(f, 'utf8'); bytes += s.length;
      for (const line of s.split('\n')) if (line) { JSON.parse(line); frames++; }
    }
    bench.telemetryParse = { files: tele.length, frames, bytes,
      wallS: +(((Date.now() - t0) / 1000)).toFixed(2) };
  }
}

const report = { when: new Date().toISOString(), contention: contention(),
  gpuPresent: gpu, routes, ...(BENCH ? { bench } : {}) };
if (JSON_OUT) { console.log(JSON.stringify(report, null, 1)); process.exit(0); }
console.log(`render routes probe ${report.when}`);
console.log(`contention: load1=${report.contention.load1} availMb=${report.contention.availMb} ` +
  `cpus=${report.contention.cpus} quiet=${report.contention.quiet} gpu=${gpu}`);
for (const r of routes) {
  console.log(`\n#${r.rank} [${r.status}] ${r.name}`);
  if (r.bin) console.log(`   bin: ${r.bin}`);
  if (r.version) console.log(`   version: ${r.version} (probe ${r.versionWallS}s)`);
  console.log(`   use: ${r.use}`);
  if (r.installWireStep) console.log(`   wire step: ${r.installWireStep}`);
}
if (BENCH) console.log('\nbench:', JSON.stringify(bench, null, 1));
