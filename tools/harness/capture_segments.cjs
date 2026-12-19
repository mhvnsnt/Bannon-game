// Bannon segmented capture runner (2026-12-19 capture-route v2).
// Why: full-route capture in one browser process OOM/starved 13x under VM
// contention (load 20-61, 7.8GB RAM). Each segment now runs in its OWN
// node+browser process (peak memory = one short route), boot is
// ?capture=loadpause (no SwiftShader render during load/entrance, real
// timers), telemetry streams to disk per frame, and this runner gates on
// contention before every launch instead of launching into a saturated VM
// and dying mid-route.
//
// Usage: node tools/harness/capture_segments.cjs [segment ...]
//   default segments: idle-walk strafe-run punch grapple throw-pin
// Env: OUT_ROOT (default proof-segments), VIEW_W/VIEW_H (640x360),
//   WAIT_MIN (contention wait budget per segment, default 20),
//   MAX_LOAD1 (default 12), MIN_AVAIL_MB (default 2500), FORCE=1 skips the
//   contention gate (disclosed in summary), SEGMENT_TIMEOUT_MIN (default 35).
// Exit: 0 all segments gate-PASS+engaged, 1 any segment failed/aborted,
//   5 contention gate refused a launch. Partial/broken segments are NEVER
//   stitched or presented as proof; summary.json names every result.
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const { spawn } = require('child_process');
const ROOT = process.env.GAME_ROOT || path.resolve(__dirname, '..', '..');
const OUT_ROOT = process.env.OUT_ROOT || path.join(ROOT, 'proof-segments');
const ALL = ['idle-walk', 'strafe-run', 'punch', 'grapple', 'throw-pin'];
const segments = process.argv.slice(2).length ? process.argv.slice(2) : ALL;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const sha = f => fs.existsSync(f) ? crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex') : null;

function contention() {
  const load1 = parseFloat(fs.readFileSync('/proc/loadavg', 'utf8').split(' ')[0]);
  const mem = fs.readFileSync('/proc/meminfo', 'utf8');
  const availMb = Math.round(+((mem.match(/MemAvailable:\s+(\d+) kB/) || [])[1] || 0) / 1024);
  return { load1, availMb, ok: load1 <= +(process.env.MAX_LOAD1 || 12) && availMb >= +(process.env.MIN_AVAIL_MB || 2500) };
}
async function waitContention(seg) {
  const deadline = Date.now() + +(process.env.WAIT_MIN || 20) * 60000;
  for (;;) {
    const c = contention();
    console.log(`[contention] ${seg} load1=${c.load1} availMb=${c.availMb} ok=${c.ok}`);
    if (c.ok || process.env.FORCE) return { ...c, forced: !!process.env.FORCE && !c.ok };
    if (Date.now() > deadline) return null;
    await sleep(60000);
  }
}
function runSegment(seg, outDir) {
  return new Promise(resolve => {
    const env = { ...process.env, SEGMENT: seg, OUT_DIR: outDir,
      BOOT_MODE: process.env.BOOT_MODE || 'loadpause',
      VIEW_W: process.env.VIEW_W || '640', VIEW_H: process.env.VIEW_H || '360',
      SKIP_REALTIME: process.env.SKIP_REALTIME || '1',
      // CROWD=1 runs the real-crowd route (fcc5872 dressing) instead of
      // the disclosed lean tier; summary records which route ran.
      BLOCK_CROWD: process.env.CROWD === '1' ? '' : (process.env.BLOCK_CROWD || '1') } // disclosed tier: arena+ring+fighters load, crowd/textures blocked; // realtime FPS is a separate measurement, not per-segment
    const child = spawn(process.execPath, [path.join(__dirname, 'selfaudit_proof.cjs')],
      { cwd: ROOT, env, stdio: ['ignore', 'pipe', 'pipe'] });
    const log = fs.createWriteStream(path.join(outDir, 'capture.log'));
    child.stdout.pipe(log); child.stdout.pipe(process.stdout);
    child.stderr.pipe(log); child.stderr.pipe(process.stderr);
    const killer = setTimeout(() => { console.error(`[timeout] ${seg} killed after ${process.env.SEGMENT_TIMEOUT_MIN || 35}min`);
      child.kill('SIGKILL'); }, +(process.env.SEGMENT_TIMEOUT_MIN || 35) * 60000);
    child.on('exit', (code, signal) => { clearTimeout(killer); log.end(); resolve({ code, signal }); });
  });
}
(async () => {
  fs.mkdirSync(OUT_ROOT, { recursive: true });
  const summary = { when: new Date().toISOString(), seed: +(process.env.SEED || 20261219), bootMode: process.env.BOOT_MODE || 'loadpause',
    crowdRoute: process.env.CROWD === '1' ? 'real-crowd' : 'lean-block-crowd (disclosed)',
    viewport: [+(process.env.VIEW_W || 640), +(process.env.VIEW_H || 360)], segments: {} };
  let allPass = true;
  for (const seg of segments) {
    const outDir = path.join(OUT_ROOT, seg);
    fs.mkdirSync(path.join(outDir, 'frames'), { recursive: true });
    const gate = await waitContention(seg);
    if (!gate) { summary.segments[seg] = { launched: false, reason: 'contention gate: load/MemAvailable never cleared within WAIT_MIN', contention: contention() };
      allPass = false; console.error(`[refused] ${seg}: contention gate`); continue; }
    const t0 = Date.now();
    const { code, signal } = await runSegment(seg, outDir);
    const proof = (() => { try { return JSON.parse(fs.readFileSync(path.join(outDir, 'proof.json'), 'utf8')); } catch (_) { return null; } })();
    const frames = fs.readdirSync(path.join(outDir, 'frames')).filter(f => f.endsWith('.jpg')).length;
    summary.segments[seg] = { launched: true, contentionAtLaunch: gate, exitCode: code, signal,
      wallS: Math.round((Date.now() - t0) / 1000), frames,
      gatePass: !!(proof && proof.gate && proof.gate.pass), engaged: !!(proof && proof.engaged),
      gateFails: proof && proof.gate ? proof.gate.failCount : null,
      gateWarns: proof && proof.gate ? proof.gate.warnCount : null,
      noProceduralPass: !!(proof && proof.noProceduralGate && proof.noProceduralGate.pass),
      phases: proof && proof.capture ? proof.capture.phases : null,
      telemetrySha256: sha(path.join(outDir, 'telemetry.json')),
      mp4Sha256: sha(path.join(outDir, 'bannon-selfaudit-proof.mp4')) };
    const pass = code === 0 && summary.segments[seg].gatePass && summary.segments[seg].engaged;
    summary.segments[seg].pass = pass; if (!pass) allPass = false;
    console.log(`[segment] ${seg} exit=${code} frames=${frames} gate=${summary.segments[seg].gatePass} engaged=${summary.segments[seg].engaged} pass=${pass}`);
    fs.writeFileSync(path.join(OUT_ROOT, 'summary.json'), JSON.stringify(summary, null, 1));
    await sleep(15000); // cooldown: let the VM reclaim the browser before the next segment
  }
  summary.allPass = allPass;
  fs.writeFileSync(path.join(OUT_ROOT, 'summary.json'), JSON.stringify(summary, null, 1));
  console.log('SUMMARY', JSON.stringify(summary.segments, null, 1));
  process.exit(allPass ? 0 : 1);
})().catch(e => { console.error('FATAL', e); process.exit(1); });
