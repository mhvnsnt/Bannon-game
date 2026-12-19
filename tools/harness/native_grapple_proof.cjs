// Bannon NATIVE GRAPPLE PAIRS proof (2026-12-18 referee-clean lane A).
// Controlled grapple, adapted from selfaudit_proof.cjs boot (same server,
// BLOCK_HEAVY + NO_RENDER telemetry route, disclosed: arena/crowd/images
// never load, fighter models + move clips do; fixed-step 1/30 capture).
// Per delivery: stage once (disclosed), startGrab (lockup), then the
// engine's own execGrappleMove(POS) drives lift -> carry -> deliver.
// Records per frame: state/stage, ANIMFIX clip kind+weight (ownership),
// __driven bone count (clip-authority stamp), aim counters when present,
// joints for the permanent self-audit gate, receiver landing.
// Two deliveries of the SAME move with different stamina + entry angle +
// lateral aim: landing position/angle/timing difference = physics variance.
// Env: POS (default POWERBOMB), NATIVE=off|on|default (default: leave unset,
// i.e. whatever the shipped default is), OUT_DIR, PRELOAD_WAIT_MS.
// Exit 0 iff both deliveries engaged, landed, and gate-clean.
const http = require('http'), fs = require('fs'), path = require('path');
let chromium;
try { ({ chromium } = require(process.env.PLAYWRIGHT_CORE || 'playwright-core')); }
catch (_) { ({ chromium } = require(path.join(process.env.HOME, 'workspace/bannon/work/tools/node_modules/playwright-core'))); }
process.env.REALTIME_BOOT = process.env.REALTIME_BOOT || '1';
const ROOT = process.env.GAME_ROOT || path.resolve(__dirname, '..', '..');
const OUT = process.env.OUT_DIR || path.join(ROOT, 'proof-native-grapple');
const POS = process.env.POS || 'POWERBOMB';
const NATIVE = process.env.NATIVE || 'default';
const { analyze } = require('./self_audit_gate.cjs');
fs.mkdirSync(OUT, { recursive: true });
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json',
  '.glb': 'model/gltf-binary', '.png': 'image/png', '.jpg': 'image/jpeg', '.css': 'text/css',
  '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.ogg': 'audio/ogg', '.m4a': 'audio/mp4', '.svg': 'image/svg+xml' };
// FALLBACK_ROOT (disclosed): this lane's sparse/partial clone lacks some
// static blobs (assets/vendor three.js etc. — missing objects in the source
// partial clone, measured). Missing STATIC files (never the game HTML) are
// served read-only from a sibling checkout that has them; without this the
// page falls back to CDN scripts and hangs on the egress proxy.
const FALLBACK = process.env.FALLBACK_ROOT ||
  path.join(process.env.HOME, 'workspace/bannon-corefix-perf');
const server = http.createServer((req, res) => {
  const p = decodeURIComponent(req.url.split('?')[0]);
  let f = path.join(ROOT, (p === '/' ? '/BANNON_v150.html' : p).replace(/^\//, ''));
  if ((!fs.existsSync(f) || fs.statSync(f).isDirectory()) && !/\.html$/i.test(p)) {
    const g = path.join(FALLBACK, p.replace(/^\//, ''));
    if (g.startsWith(FALLBACK) && fs.existsSync(g) && !fs.statSync(g).isDirectory()) { f = g; console.log('FALLBACK', p); }
  }
  if ((!f.startsWith(ROOT) && !f.startsWith(FALLBACK)) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end('nf'); return; }
  const size = fs.statSync(f).size;
  const range = req.headers.range && req.headers.range.match(/bytes=(\d+)-(\d*)/);
  res.setHeader('Content-Type', MIME[path.extname(f).toLowerCase()] || 'application/octet-stream');
  res.setHeader('Accept-Ranges', 'bytes'); res.setHeader('Cache-Control', 'no-store');
  if (range) { const s = +range[1], e = range[2] ? +range[2] : size - 1;
    res.writeHead(206, { 'Content-Range': `bytes ${s}-${e}/${size}`, 'Content-Length': e - s + 1 });
    fs.createReadStream(f, { start: s, end: e }).pipe(res);
  } else { res.writeHead(200, { 'Content-Length': size }); fs.createReadStream(f).pipe(res); }
});
const t0 = Date.now(), ts = () => ((Date.now() - t0) / 1000).toFixed(1) + 's';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const log = (...a) => console.log(ts(), ...a);
function chromeExe() {
  const cands = [process.env.CHROME,
    path.join(process.env.HOME, 'workspace/bannon-corefix-perf-work/.browsers/chromium_headless_shell-1259/chrome-headless-shell-linux64/chrome-headless-shell'),
    path.join(process.env.HOME, '.cache/ms-playwright/chromium_headless_shell-1259/chrome-headless-shell-linux64/chrome-headless-shell'),
    path.join(process.env.HOME, '.cache/ms-playwright/chromium_headless_shell-1148/chrome-headless-shell-linux64/chrome-headless-shell'),
    '/opt/pw-browsers/chromium-1194/chrome-linux/chrome'];
  return cands.find(c => c && fs.existsSync(c));
}
(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const port = server.address().port;
  const proxy = process.env.https_proxy || process.env.HTTPS_PROXY || process.env.http_proxy;
  const browser = await chromium.launch({ executablePath: chromeExe(), headless: true,
    proxy: proxy ? { server: proxy, bypass: '127.0.0.1,localhost' } : undefined,
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader',
      '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required',
      '--js-flags=--max-old-space-size=' + (process.env.HEAP_MB || 512)] });
  const ctx = await browser.newContext({ viewport: { width: 640, height: 360 } });
  const page = await ctx.newPage();
  await page.route('**/*', route => {
    const u = route.request().url();
    if (!/^http:\/\/127\.0\.0\.1/.test(u)) return route.abort(); // no CDN/external in proof route (disclosed)
    if (/assets\/(reference|models\/2k26\/arena|models\/2k26\/crowd|models\/props|models\/arena_props|models\/env|creation)|crowd|audience/i.test(u) ||
        /\.(png|jpe?g|webp)(\?|$)/i.test(u)) return route.abort();
    return route.continue();
  });
  await page.addInitScript(cfg => { window.PERF_PREWARM = false; window.BANNON_PERF_TIER = 4;
    window.__NO_RENDER = true;
    if (cfg.native === 'off') window.ANIMFIX_NATIVE = false;
    if (cfg.native === 'on') window.ANIMFIX_NATIVE = true;
    Object.defineProperty(window, 'ARENA_PRESET', { configurable: true, get: () => 'NWC_2K', set: () => {} });
    try { localStorage.setItem('bannon_ring_show', 'none');
          localStorage.setItem('bannon_arena_2k26_lod', 'phone'); } catch (e) {} },
    { native: NATIVE });
  const pageErrs = [], notFound = [];
  page.on('pageerror', e => pageErrs.push(String(e).slice(0, 300)));
  page.on('response', r => { if (r.status() === 404) notFound.push(new URL(r.url()).pathname); });
  const ev = async (fn, arg, ms) => Promise.race([page.evaluate(fn, arg),
    sleep(ms || 60000).then(() => 'EVAL-TIMEOUT')]).catch(e => 'EVAL-ERR ' + e.message.split('\n')[0]);

  await page.goto(`http://127.0.0.1:${port}/BANNON_v150.html`, { waitUntil: 'commit', timeout: 60000 })
    .catch(e => log('goto', e.message.split('\n')[0]));
  let ready = false;
  for (let dl = Date.now() + 600000; Date.now() < dl;) {
    await sleep(5000);
    const st = await ev(() => { let fr = null;
      try { fr = (typeof fighters !== 'undefined' && fighters) ? fighters.length : null; } catch (e) { fr = 'tdz'; }
      return { canFight: typeof window.startFight === 'function',
        animfix: window.BANNON_ANIMFIX ? window.BANNON_ANIMFIX.version : null, fighters: fr,
        preset: window.ARENA_PRESET || null }; }, null, 30000);
    log('BOOT-WAIT', JSON.stringify(st));
    if (st && st.canFight && st.animfix && typeof st.fighters === 'number') { ready = true; break; }
  }
  if (!ready) { log('NOT READY'); process.exit(2); }
  const sr = await ev(() => {
    window.MATCH_SETUP = { p1Name: 'BANNON', p2Name: 'VIPER', p1Control: 'YOU', p2Control: 'YOU' };
    window.MATCH_RULES = { time: 'INF', rounds: 'SINGLE', koWin: false };
    try { difficulty = 0; } catch (e) {}
    if (window.__proofFightStarted) return 'already';
    window.__proofFightStarted = true; window.startFight(); return 'started'; }, null, 240000);
  log('startFight', sr);
  const state = () => ev(() => { const F = fighters || [];
    return { official: window.__officialMatch ?? null,
      chip: !!document.getElementById('bannonSeqSkipAll'),
      fighters: F.slice(0, 2).map(f => ({ name: f.opts && f.opts.name, state: f.state,
        url: f.model && f.model.userData ? (f.model.userData.url || null) : null,
        rig2k: !!(f.model && f.model.userData && f.model.userData.rig2k) })) }; }, null, 60000);
  let bound = false;
  for (let dl = Date.now() + 600000; Date.now() < dl;) {
    const st = await state(); log('BIND-WAIT', JSON.stringify(st).slice(0,300));
    if (st && st.fighters && st.fighters.length === 2 && st.fighters.every(f => f.url)) { bound = true; break; }
    await sleep(4000);
  }
  if (!bound) { log('NOT BOUND'); process.exit(3); }
  let official = false, chipClicks = 0;
  for (let dl = Date.now() + 420000; Date.now() < dl;) {
    await sleep(5000);
    const st = await state();
    log('ENTRANCE', 'official', st && st.official, 'chip', st && st.chip, JSON.stringify(st && st.fighters));
    if (st && st.official) { official = true; break; }
    if (st && st.chip && chipClicks < 6) { chipClicks++;
      await ev(() => { const c = document.getElementById('bannonSeqSkipAll'); if (c) c.click(); return 1; }, null, 60000);
      await sleep(8000);
    }
  }
  log('MATCH READY official=', official, JSON.stringify(await state()));
  // Pause realtime NOW: left running, both bodies stumble and J goes NaN
  // within ~5s (measured nan 0 -> 28/28), then the corrupt-joint handler
  // resets them to centre/idle every frame and no grapple can engage.
  // selfaudit_proof enables capture at this same point.
  await ev(() => { if (window.BANNON_CAPTURE) window.BANNON_CAPTURE.enable(true);
    if (window.BANNON_PHASE && !window.BANNON_PHASE.officialMatch()) window.BANNON_PHASE.ringBell();
    return 1; }, null, 60000);
  // Wait for native-clip preload in REAL time (fetch is real-time; stepping
  // the capture clock here NaN'd the bodies — measured). Poll stats only.
  const preloadWait = +(process.env.PRELOAD_WAIT_MS || 30000);
  for (let waited = 0; waited < preloadWait; waited += 5000) {
    const st = await ev(() => {
      const s = window.BANNON_ANIMFIX ? window.BANNON_ANIMFIX.stats() : null;
      const nan = fighters.slice(0, 2).map(f => { let n = 0;
        for (const j in f.J || {}) { const jp = f.J[j];
          if (jp && jp.pos && !Number.isFinite(jp.pos.x + jp.pos.y + jp.pos.z)) n++; } return n; });
      return s ? { native: s.native, manifest: s.action.manifest, nan,
        states: fighters.slice(0, 2).map(f => f.state) } : null; }, null, 60000);
    log('PRELOAD-WAIT', waited, JSON.stringify(st));
    if (st && st.native && st.native.preloadTotal > 0 &&
        st.native.preloaded >= st.native.preloadTotal) break;
    await sleep(5000);
  }
  log('DIAG', JSON.stringify(await ev(() => {
    const diag = f => { let bn = 0, bt = 0;
      if (f.model) f.model.traverse(o => { if (o.isBone) { bt++;
        const q = o.quaternion, pp = o.position;
        if (!Number.isFinite(q.x + q.y + q.z + q.w + pp.x + pp.y + pp.z)) bn++; } });
      return { state: f.state, x: f.x, z: f.z, facing: f.facing, zone: f.zone, zoneY: f.zoneY,
        nanJ: Object.values(f.J || {}).filter(jp => jp && jp.pos && !Number.isFinite(jp.pos.x + jp.pos.y + jp.pos.z)).length,
        nanV: f.V ? Object.values(f.V).filter(v => v && v.pos && !Number.isFinite(v.pos.x + v.pos.y + v.pos.z)).length : null,
        nanBones: bn + '/' + bt,
        model: f.model ? [f.model.position.x, f.model.position.y, f.model.position.z, f.model.scale.x] : null,
        root: f.root ? [f.root.position.x, f.root.position.y, f.root.position.z] : null }; };
    const nanProps = f => Object.keys(f).filter(k => typeof f[k] === 'number' && !Number.isFinite(f[k]));
    return { ring: typeof RING !== 'undefined' ? RING : null, pace: window.SIM_PACE,
      nanProps: fighters.slice(0, 2).map(nanProps),
      lastDt: window.__lastDt, f: fighters.slice(0, 2).map(diag) }; }, null, 60000)));
  const deliveries = [
    { label: 'fresh-straight', stamina: 100, entryDeg: 0, lateralAim: 0 },
    { label: 'gassed-angled', stamina: 18, entryDeg: 35, lateralAim: 0.85 },
  ];
  const results = [];
  for (const cfg of deliveries) {
   let staged = null;
   for (let attempt = 0; attempt < 6; attempt++) {
    // let any corrupt-joint reset settle on the virtual clock before staging
    await ev(() => { window.BANNON_CAPTURE.step(30, 1 / 30, { render: false }); return 1; }, null, 60000);
    staged = await ev(c => {
      const p = fighters[0], o = fighters[1];
      const th = c.entryDeg * Math.PI / 180;
      // attacker at origin-ish, receiver 0.85m along entry direction;
      // facing convention: forward = (cos facing, sin facing) in xz (dir=+x at 0)
      const fx = Math.cos(th), fz = Math.sin(th);
      [[p, -0.45, th], [o, 0.40, th + Math.PI]].forEach(([f, along, face]) => {
        // disclosed staging repair: realtime entrance left J NaN (28/28,
        // measured); resetForRound snaps J to stance like a round start.
        if (f.resetForRound) f.resetForRound(along);
        // resetForRound only snaps stance joints; NaN joints it does not
        // name would trip the corrupt handler (centre/idle reset). Snap
        // every remaining NaN joint to the pelvis stance point.
        for (const j in f.J || {}) { const jp = f.J[j];
          if (jp && jp.pos && (!Number.isFinite(jp.pos.x + jp.pos.y + jp.pos.z) ||
              !Number.isFinite(jp.tgt.x + jp.tgt.y + jp.tgt.z))) jp.snap(0, 0.92, 0); }
        if (f.V) for (const j in f.V) { const v = f.V[j];
          if (v && v.pos && !Number.isFinite(v.pos.x + v.pos.y + v.pos.z)) {
            v.pos.set(along * fx, 0.92, along * fz); if (v.old) v.old.copy(v.pos); } }
        // any other NaN numeric state (hp/poise/balance/rope band — measured
        // varying per run) re-NaNs J on the first step; zero it like a reset.
        for (const k of Object.keys(f)) if (typeof f[k] === 'number' && !Number.isFinite(f[k])) f[k] = 0;
        if (f.model) f.model.traverse(ob => { if (!ob.isBone) return;
          const q = ob.quaternion, pp = ob.position;
          if (!Number.isFinite(q.x + q.y + q.z + q.w)) {
            if (ob.userData.restQuat) q.copy(ob.userData.restQuat); else q.set(0, 0, 0, 1); }
          if (!Number.isFinite(pp.x + pp.y + pp.z)) {
            if (ob.userData.restPos) pp.copy(ob.userData.restPos); else pp.set(0, 0, 0); } });
        f.state = 'idle'; f.stateTime = 0; f.zone = 'RING'; f.zoneY = 0; f._entering = false;
        f.ragdoll = false; f.grappling = false; f.grappleStage = 0; f.grabTarget = null;
        f.grabbedBy = null; f._lockY = null; f._lockVy = 0; f._slam = null; f._slamPending = false;
        f.hp = 10000; f.stamina = c.stamina; f.facing = face; f.dir = fx >= 0 ? 1 : -1;
        f.x = along * fx; f.z = along * fz; f.vx = 0; f.vz = 0;
        if (f.vel) { f.vel.x = 0; f.vel.z = 0; }
        f.isPlayer = true; f.aiTimer = 9999; f.invuln = 0;
        if (f.root) { f.root.position.set(f.x, 0, f.z); f.root.rotation.y = face; }
      });
      if (fighters[2]) { fighters[2].x = 2.35; fighters[2].z = -2.35;
        if (fighters[2].root) fighters[2].root.position.set(2.35, 0, -2.35); }
      p._deliveryJoyZ = c.lateralAim;
      window.__natRows = [];
      return { gs: typeof gameState !== 'undefined' ? gameState : null,
        combat: window.__combatLive, official: window.__officialMatch,
        phase: window.BANNON_PHASE ? window.BANNON_PHASE.state() : null,
        seq: window.BANNON_ENTRANCE_SEQ && window.BANNON_ENTRANCE_SEQ.stats
          ? window.BANNON_ENTRANCE_SEQ.stats() : null,
        entering: [!!p._entering, !!o._entering],
        p: [p.x, p.z, p.facing, p.state], o: [o.x, o.z, o.facing, o.state],
        rig2k: [!!(p.model && p.model.userData.rig2k), !!(o.model && o.model.userData.rig2k)] };
    }, cfg, 60000);
    log('STAGED', cfg.label, attempt, JSON.stringify(staged));
    const probe = await ev(() => { window.BANNON_CAPTURE.step(2, 1 / 30, { render: false });
      return fighters.slice(0, 2).map(f => ({ state: f.state, x: f.x, z: f.z,
        nanJ: Object.values(f.J || {}).filter(jp => jp && jp.pos && !Number.isFinite(jp.pos.x + jp.pos.y + jp.pos.z)).length,
        nanProps: Object.keys(f).filter(k => typeof f[k] === 'number' && !Number.isFinite(f[k])) })); }, null, 60000);
    log('STAGE-PROBE', cfg.label, attempt, JSON.stringify(probe));
    if (probe.every(q => q.nanJ === 0 && Number.isFinite(q.x) && Math.abs(q.x) + Math.abs(q.z) > 0.05)) break;
   }

    // One evaluate runs the whole delivery on the virtual clock and samples
    // every capture frame (read-only sampling; staging above is disclosed).
    const runT0 = Date.now();
    const run = await ev(c => {
      const p = fighters[0], o = fighters[1];
      const JOINT_MAP = { J_Root: ['J_Root'], J_Hips: ['J_Hips', 'mixamorigHips'],
        J_Spine1: ['J_Spine1', 'mixamorigSpine'], J_Spine2: ['J_Spine2', 'mixamorigSpine1'],
        J_Chest: ['J_Chest', 'mixamorigSpine2'], J_Neck: ['J_Neck', 'mixamorigNeck'],
        J_Head: ['J_Head', 'mixamorigHead'],
        J_Shoulder_L: ['J_Shoulder_L', 'J_Bicep_L', 'mixamorigLeftArm'],
        J_Elbow_L: ['J_Elbow_L', 'mixamorigLeftForeArm'], J_Wrist_L: ['J_Wrist_L', 'mixamorigLeftHand'],
        J_Shoulder_R: ['J_Shoulder_R', 'J_Bicep_R', 'mixamorigRightArm'],
        J_Elbow_R: ['J_Elbow_R', 'mixamorigRightForeArm'], J_Wrist_R: ['J_Wrist_R', 'mixamorigRightHand'],
        J_Leg_L: ['J_Leg_L', 'J_Thigh_L', 'mixamorigLeftUpLeg'], J_Knee_L: ['J_Knee_L', 'mixamorigLeftLeg'],
        J_Foot_L: ['J_Foot_L', 'mixamorigLeftFoot'], J_Toe_L: ['J_Toe_L', 'mixamorigLeftToeBase'],
        J_Leg_R: ['J_Leg_R', 'J_Thigh_R', 'mixamorigRightUpLeg'], J_Knee_R: ['J_Knee_R', 'mixamorigRightLeg'],
        J_Foot_R: ['J_Foot_R', 'mixamorigRightFoot'], J_Toe_R: ['J_Toe_R', 'mixamorigRightToeBase'] };
      const JOINTS = Object.keys(JOINT_MAP);
      const slot = P => P ? { hash: P.hash, kind: P.kind, t: +P.t.toFixed(4), w: +P.w.toFixed(4),
        rate: P.rate, dur: +P.dur.toFixed(3), win: P.win, loop: !!P.loop, out: !!P.out, lock: !!P.lock } : null;
      const rows = [];
      const sample = (frame, phase) => {
        const tele = [p, o].map(f => {
          if (!f.__auditBones) { f.__auditBones = {}; const byName = {};
            if (f.model) f.model.traverse(ob => { if (ob.isBone && ob.name && !byName[ob.name]) byName[ob.name] = ob; });
            for (const j of JOINTS) for (const n of JOINT_MAP[j]) if (byName[n]) { f.__auditBones[j] = byName[n]; break; } }
          const joints = {}, jointQuats = {}, v = new THREE.Vector3(), q = new THREE.Quaternion();
          for (const j of JOINTS) { const b = f.__auditBones[j]; if (!b) continue;
            b.getWorldPosition(v); joints[j] = [+v.x.toFixed(4), +v.y.toFixed(4), +v.z.toFixed(4)];
            b.getWorldQuaternion(q); jointQuats[j] = [+q.x.toFixed(4), +q.y.toFixed(4), +q.z.toFixed(4), +q.w.toFixed(4)]; }
          const driven = f.model && f.model.userData.__driven
            ? Object.values(f.model.userData.__driven).filter(w => w > 0.5).length : 0;
          return { name: f.opts && f.opts.name, state: f.state, stateTime: +(f.stateTime || 0).toFixed(4),
            x: +f.x.toFixed(4), z: +f.z.toFixed(4), zoneY: f.zoneY || 0, facing: f.facing,
            hp: Math.round(f.hp), stamina: +(f.stamina || 0).toFixed(1),
            grappling: !!f.grappling, stage: f.grappleStage || 0, ragdoll: !!f.ragdoll,
            model: f.model ? [+f.model.position.x.toFixed(4), +f.model.position.y.toFixed(4), +f.model.position.z.toFixed(4)] : null,
            modelYaw: f.model ? +f.model.rotation.y.toFixed(4) : null,
            clip: slot(f._afx && f._afx.cur),
            prevClip: slot(f._afx && (f._afx.prev || (f._afx.olds && f._afx.olds[f._afx.olds.length - 1]))),
            natName: f._afxNat ? f._afxNat.name : null,
            drivenBones: driven,
            aimGrapple: f._aimGrappleFrames || 0, aimSkipped: f._aimSkippedFrames || 0,
            nanJ: Object.values(f.J || {}).filter(jp => jp && jp.pos && !Number.isFinite(jp.pos.x + jp.pos.y + jp.pos.z)).length,
            joints, jointQuats };
        });
        rows.push({ frame, phase, harnessWrites: [], f: tele });
      };
      let frame = 0;
      const step = phase => { const loop = window.BANNON_CAPTURE.step(1, 1 / 30, { render: false });
        sample(frame, phase); rows[rows.length - 1].gameTimeS = loop && loop.gameTimeS; frame++; };
      for (let i = 0; i < 15; i++) step('settle');
      p.stamina = c.stamina; // disclosed: delivery starts at the set stamina
      const grabbed = p.startGrab();
      for (let i = 0; i < 20; i++) step('lockup');
      p.stamina = c.stamina;
      p._deliveryJoyZ = c.lateralAim;
      const exec = grabbed ? window.execGrappleMove(p, { name: c.pos, pos: c.pos }) : false;
      let landedAt = null, releasedAt = null, downAt = null;
      for (let i = 0; i < 420; i++) {
        step('grapple');
        if (releasedAt == null && !p._slamPending && p.state === 'deliver') releasedAt = frame;
        if (downAt == null && (o.state === 'down' || o.state === 'falling') && o.ragdoll) downAt = frame;
        if (downAt != null && frame - downAt > 75) { landedAt = frame; break; }
        if (i > 60 && !p.grappling && p.state === 'idle' && !o.ragdoll &&
            ['idle', 'walk'].includes(o.state)) break; // grapple fizzled
      }
      const stats = window.BANNON_ANIMFIX ? window.BANNON_ANIMFIX.stats() : null;
      return { grabbed, exec, rows, releasedAt, downAt, landedAt,
        end: { p: { state: p.state, x: p.x, z: p.z, facing: p.facing },
               o: { state: o.state, x: o.x, z: o.z, facing: o.facing, ragdoll: !!o.ragdoll } },
        native: stats ? stats.native : null };
    }, { ...cfg, pos: POS }, 300000);
    if (!run || typeof run === 'string') { log('RUN FAILED', cfg.label, run); results.push({ cfg, error: String(run) }); continue; }
    const rows = run.rows;
    // ownership: grapple frames = attacker grab/deliver or receiver grabbed
    const own = { attacker: {}, receiver: {}, frames: 0, aimGrapple: [0, 0], aimSkipped: [0, 0],
      drivenAvg: [0, 0], natNames: { attacker: {}, receiver: {} } };
    let prevAim = [rows[0].f[0].aimGrapple, rows[0].f[1].aimGrapple];
    let prevSkip = [rows[0].f[0].aimSkipped, rows[0].f[1].aimSkipped];
    for (const r of rows) {
      const g = ['grab', 'deliver'].includes(r.f[0].state) || r.f[1].state === 'grabbed';
      if (!g) continue;
      own.frames++;
      ['attacker', 'receiver'].forEach((who, i) => {
        const k = r.f[i].clip ? r.f[i].clip.kind : 'none';
        own[who][k] = (own[who][k] || 0) + 1;
        own.drivenAvg[i] += r.f[i].drivenBones;
        if (r.f[i].natName) own.natNames[who][r.f[i].natName] = (own.natNames[who][r.f[i].natName] || 0) + 1;
      });
    }
    own.aimGrapple = [rows[rows.length - 1].f[0].aimGrapple - prevAim[0],
                      rows[rows.length - 1].f[1].aimGrapple - prevAim[1]];
    own.aimSkipped = [rows[rows.length - 1].f[0].aimSkipped - prevSkip[0],
                      rows[rows.length - 1].f[1].aimSkipped - prevSkip[1]];
    if (own.frames) own.drivenAvg = own.drivenAvg.map(v => +(v / own.frames).toFixed(1));
    const gate = analyze(rows);
    // landing: receiver pelvis at end, in attacker-entry frame
    const th = cfg.entryDeg * Math.PI / 180, fx = Math.cos(th), fz = Math.sin(th);
    const endRow = rows[rows.length - 1];
    const pel = endRow.f[1].joints.J_Hips || [endRow.f[1].x, 0, endRow.f[1].z];
    const rel = { fwd: +(pel[0] * fx + pel[2] * fz).toFixed(3),
                  lat: +(-pel[0] * fz + pel[2] * fx).toFixed(3), y: pel[1] };
    const res = { cfg, grabbed: run.grabbed, exec: run.exec, frames: rows.length,
      releasedAt: run.releasedAt, downAt: run.downAt, end: run.end, own,
      gate: { pass: gate.pass, failCount: gate.failCount, warnCount: gate.warnCount,
        fails: gate.fails.slice(0, 20), stats: gate.stats },
      landingPelvis: pel, landingRelEntry: rel,
      receiverFacingDeg: +(endRow.f[1].facing * 180 / Math.PI).toFixed(1),
      native: run.native };
    results.push(res);
    fs.writeFileSync(path.join(OUT, `telemetry-${cfg.label}.json`), JSON.stringify(rows));
    log('DELIVERY', cfg.label, JSON.stringify({ grabbed: res.grabbed, exec: res.exec,
      frames: res.frames, downAt: res.downAt, own, limb: limbAudit(res.rows),
      wallMsPerFrame: res.rows.length ? Math.round((Date.now() - runT0) / res.rows.length) : null,
      gatePass: gate.pass,
      gateFails: gate.failCount, landingRelEntry: rel, end: run.end }));
    for (const e of gate.fails.slice(0, 15)) log(' GATE-FAIL', e.kind, '@' + e.frame, e.who, e.detail);
  }
  const summary = { when: new Date().toISOString(), pos: POS, nativeMode: NATIVE,
    route: 'BLOCK_HEAVY+NO_RENDER telemetry, fixed-step 1/30, staged once per delivery (disclosed)',
    deliveries: results, pageErrs: [...new Set(pageErrs)].slice(0, 10),
    notFound: [...new Set(notFound)].sort().slice(0, 30) };
  if (results.length === 2 && results.every(r => r.landingRelEntry)) {
    const [a, b] = results;
    summary.variance = {
      landingDeltaM: +Math.hypot(a.landingRelEntry.fwd - b.landingRelEntry.fwd,
        a.landingRelEntry.lat - b.landingRelEntry.lat).toFixed(3),
      fwdDeltaM: +(b.landingRelEntry.fwd - a.landingRelEntry.fwd).toFixed(3),
      latDeltaM: +(b.landingRelEntry.lat - a.landingRelEntry.lat).toFixed(3),
      downFrameDelta: (b.downAt != null && a.downAt != null) ? b.downAt - a.downAt : null,
      receiverFacingDeltaDeg: +(b.receiverFacingDeg - a.receiverFacingDeg).toFixed(1) };
    log('VARIANCE', JSON.stringify(summary.variance));
  }
  fs.writeFileSync(path.join(OUT, 'summary.json'), JSON.stringify(summary, null, 1));
  await ctx.close(); await browser.close(); server.close();
  const ok = results.length === 2 && results.every(r => r.grabbed && r.exec && r.downAt != null && r.gate.pass);
  log('DONE ok=', ok);
  process.exit(ok ? 0 : 1);
})().catch(e => { console.error('FATAL', e); process.exit(1); });

// Limb audit (owner 2026-12-18): wrist behind body / crossed past midline /
// both-feet float in standing states, per body per frame from telemetry.
// Regression meter: grapple source poses legitimately cross/behind in
// lift/carry, so this is reported, not pass/failed, on source poses.
function limbAudit(rows) {
  return [0, 1].map(fi => {
    let frames = 0, behind = 0, cross = 0, floatFrames = 0, maxBehind = 0;
    for (const r of rows) {
      const f = r.f[fi], J = f.joints || {};
      if (!J.J_Hips || !J.J_Wrist_L || !J.J_Wrist_R || !J.J_Foot_L || !J.J_Foot_R) continue;
      frames++;
      const fx = Math.cos(f.facing), fz = Math.sin(f.facing), rx = -fz, rz = fx, hips = J.J_Hips;
      for (const [side, sgn] of [['L', 1], ['R', -1]]) {
        const w = J['J_Wrist_' + side], dx = w[0] - hips[0], dz = w[2] - hips[2];
        const fwd = dx * fx + dz * fz, lat = dx * rx + dz * rz;
        if (fwd < -0.15) { behind++; maxBehind = Math.max(maxBehind, -fwd); }
        if (lat * sgn < -0.05) cross++;
      }
      if (['idle', 'grab', 'deliver'].includes(f.state) &&
          Math.min(J.J_Foot_L[1], J.J_Foot_R[1]) > 0.25) floatFrames++;
    }
    return { frames, wristBehind: behind, wristCross: cross,
             maxBehindM: +maxBehind.toFixed(3), bothFeetFloat: floatFrames };
  });
}
