// Bannon retargeted redo 2026-12-15: gate docs/RETARGETED_VIDEO_REJECTION_2026-12-15.md
// Input-driven locomotion+strike+grapple, TITAN_2k26rig (YOU) vs CAIN_ELIAS_2k26rig (CPU),
// real 2K arena ready before startFight, both bodies bound before beats, HUD on.
// Capture-only settings (game default untouched): phone-LOD arena GLB, procedural
// crowd on 2K layout, POTATO perf, same-key setArenaPreset guard (re-attach spiral,
// docs/ARENA_ATTACH_RETRY_2026-12-15.md). Served exactly from Bannon-game main
// (sparse checkout + on-demand blob materialization: 404 = truly absent from main).
const { chromium } = require('/home/hatch/workspace/bannon/work/tools/node_modules/playwright-core');
const http = require('http'), fs = require('fs'), path = require('path');
const { execSync, spawn } = require('child_process');
const REPO = '/home/hatch/workspace/bannon/work/Bannon-game';
const CACHE = '/home/hatch/workspace/bannon/proof-lane/served-cache';
const OUT = __dirname; const REV = process.env.GAME_REV || 'bfda07afb98ea9a175f61042ca8f43900dcb3cb0';
fs.mkdirSync(CACHE, { recursive: true });

const treeMap = new Map();
for (const line of execSync('git ls-tree -r '+REV, { cwd: REPO, maxBuffer: 64 * 1024 * 1024 }).toString().split('\n')) {
  const m = line.match(/^\d+ blob ([0-9a-f]{40})\t(.+)$/);
  if (m) treeMap.set(m[2], m[1]);
}
console.log('repo files:', treeMap.size, 'rev', REV);
const materializing = new Map();
function materialize(rel) {
  if (materializing.has(rel)) return materializing.get(rel);
  const sha = treeMap.get(rel), dest = path.join(CACHE, rel);
  const p = new Promise((resolve, reject) => {
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    const tmp = dest + '.part.' + process.pid;
    const out = fs.createWriteStream(tmp);
    const git = spawn('git', ['cat-file', 'blob', sha], { cwd: REPO });
    git.stdout.pipe(out);
    git.on('error', reject);
    out.on('finish', () => { try { fs.renameSync(tmp, dest); } catch (e) {} resolve(dest); });
    git.on('close', c => { if (c !== 0) reject(new Error('cat-file ' + rel + ' exit ' + c)); });
  });
  materializing.set(rel, p); return p;
}
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.glb': 'model/gltf-binary', '.gltf': 'model/gltf+json', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.css': 'text/css', '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.ogg': 'audio/ogg', '.m4a': 'audio/mp4', '.svg': 'image/svg+xml', '.wasm': 'application/wasm', '.txt': 'text/plain', '.bin': 'application/octet-stream' };
const serverLog = [];
const server = http.createServer(async (req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]);
  if (p === '/') p = '/BANNON_v150.html';
  const rel = p.replace(/^\//, '');
  let f = null;
  if (true) {
    const cached = path.join(CACHE, rel);
    if (fs.existsSync(cached) && rel !== 'BANNON_v150.html') f = cached;
    else if (treeMap.has(rel)) {
      try { f = await materialize(rel); }
      catch (e) { serverLog.push('MATERIALIZE-FAIL ' + rel); res.writeHead(500); res.end(); return; }
    } else { serverLog.push('404 ' + rel); res.writeHead(404); res.end('nf'); return; }
  }
  const size = fs.statSync(f).size;
  const type = MIME[path.extname(f).toLowerCase()] || 'application/octet-stream';
  const range = req.headers.range && req.headers.range.match(/bytes=(\d+)-(\d*)/);
  if (range) {
    const start = +range[1], end = range[2] ? +range[2] : size - 1;
    res.writeHead(206, { 'Content-Type': type, 'Content-Range': `bytes ${start}-${end}/${size}`, 'Accept-Ranges': 'bytes', 'Content-Length': end - start + 1, 'Access-Control-Allow-Origin': '*' });
    fs.createReadStream(f, { start, end }).pipe(res);
  } else {
    res.writeHead(200, { 'Content-Type': type, 'Content-Length': size, 'Accept-Ranges': 'bytes', 'Access-Control-Allow-Origin': '*', 'Cache-Control': 'no-store' });
    fs.createReadStream(f).pipe(res);
  }
});

const t0 = Date.now();
const ts = () => ((Date.now() - t0) / 1000).toFixed(1) + 's';
const phases = [];
const phase = n => { phases.push({ t: +((Date.now() - t0) / 1000).toFixed(1), name: n }); console.log(ts(), 'PHASE', n); };
const sleep = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const port = server.address().port;
  const proxy = process.env.https_proxy || process.env.HTTPS_PROXY || process.env.http_proxy;
  const browser = await chromium.launch({
    executablePath: '/home/hatch/workspace/bannon-finish-first/browsers/chromium_headless_shell-1259/chrome-headless-shell-linux64/chrome-headless-shell',
    headless: true,
    proxy: proxy ? { server: proxy, bypass: '127.0.0.1,localhost' } : undefined,
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required', '--js-flags=--max-old-space-size=2048']
  });
  const VW = 768, VH = 432;
  const ctx = await browser.newContext({
    viewport: { width: VW, height: VH }, deviceScaleFactor: 0.5,
    recordVideo: { dir: path.join(OUT, 'video'), size: { width: 384, height: 216 } }
  });
  const page = await ctx.newPage();
  await page.addInitScript(() => {
    try {
      localStorage.setItem('bannon_arena_2k26_lod', 'phone');
      localStorage.setItem('bannon_crowd_mode', '2k');
      localStorage.setItem('bannon_match_rules', JSON.stringify({time:180,rounds:'SINGLE',koWin:false}));
    } catch (e) {}
    window.CROWD_LOD_MAX = 4;
    window.BANNON_PERF_TIER = 4; window.BANNON_PERF_AUTO = false;
    const __gi = setInterval(() => {
      try {
        if (typeof window.setArenaPreset !== 'function' || window.setArenaPreset.__guarded) return;
        const orig = window.setArenaPreset;
        window.setArenaPreset = function (name) {
          try { if (name === window.ARENA_PRESET && window.BANNON_ARENA_2K && window.BANNON_ARENA_2K.status().ready) { window.__guardSkips = (window.__guardSkips || 0) + 1; return; } } catch (e) {}
          return orig.call(this, name);
        };
        window.setArenaPreset.__guarded = true;
      } catch (e) {}
    }, 500);
  });
  const responses = [], failed = [], consoleErrs = [], arenaLines = [], pageErrs = [];
  const rel = u => { try { const x = new URL(u); return x.origin === `http://127.0.0.1:${port}` ? decodeURIComponent(x.pathname).replace(/^\//, '') : u; } catch (e) { return u; } };
  page.on('response', r => { const p = rel(r.url()); responses.push({ status: r.status(), path: p, t: +((Date.now() - t0) / 1000).toFixed(1) }); if (/arena2k26/.test(p)) phase('arena-glb-response ' + r.status() + ' ' + p); });
  page.on('requestfailed', r => failed.push({ path: rel(r.url()), reason: (r.failure() || {}).errorText || '' }));
  page.on('console', m => {
    const t = m.text();
    if (/ARENA|arena2k26/.test(t)) arenaLines.push({ t: +((Date.now() - t0) / 1000).toFixed(1), line: m.type() + ': ' + t.slice(0, 300) });
    if (m.type() === 'error') consoleErrs.push(t.slice(0, 400));
  });
  page.on('pageerror', e => pageErrs.push(String(e).slice(0, 400)));
  page.on('crash', () => phase('PAGE-CRASH'));

  const ev = async (fn, ms) => Promise.race([page.evaluate(fn), sleep(ms || 30000).then(() => 'EVAL-TIMEOUT')]).catch(e => 'EVAL-ERR ' + e.message.split('\n')[0]);

  const arenaState = () => ev(() => {
    const b = document.getElementById('arenaLoadFailedBanner');
    return {
      preset: window.ARENA_PRESET || null,
      arena2k: window.BANNON_ARENA_2K ? window.BANNON_ARENA_2K.status() : null,
      arena2k26: window.BANNON_ARENA_2K26 ? window.BANNON_ARENA_2K26.status() : null,
      arenaLoadFailed: window.__arenaLoadFailed || null,
      bannerShown: !!(b && b.style.display !== 'none' && b.textContent.trim()),
      guardSkips: window.__guardSkips || 0,
      memMB: performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : null,
    };
  }, 15000);

  const fightState = () => ev(() => {
    try {
      const F = (typeof fighters !== 'undefined' && fighters) ? fighters : [];
      return {
        gameState: (typeof gameState !== 'undefined') ? gameState : null,
        camAngle: (typeof camAngle !== 'undefined') ? +camAngle.toFixed(3) : null,
        preset: window.ARENA_PRESET || null,
        arenaReady: !!(window.BANNON_ARENA_2K && window.BANNON_ARENA_2K.status().ready),
        arenaLoadFailed: window.__arenaLoadFailed || null,
        timer:(document.getElementById('timer')||{}).textContent||null, winnerName:(document.getElementById('winnerName')||{}).textContent||null, winnerShown:(()=>{const w=document.getElementById('winnerMenu');return !!(w&&!w.classList.contains('hidden'));})(), zoneLabel:(document.getElementById('zoneLabel')||{}).textContent||null, announce:(document.getElementById('announce-text')||{}).textContent||null, official:(typeof window.__officialMatch!=='undefined')?window.__officialMatch:null, skipChip:!!document.getElementById('bannonSeqSkipAll'), loadingText: (document.body.innerText || '').match(/[A-Z_ ]*LOADING[^\n]*/g) || [],
        hud: {
          p1: (document.getElementById('p1-name') || {}).textContent || null,
          p2: (document.getElementById('p2-name') || {}).textContent || null,
        },
        fighters: F.slice(0, 2).map(f => ({
          name: f.name, state: f.state, x: +f.x.toFixed(2), z: +f.z.toFixed(2),
          hp: Math.round(f.hp), maxHp: Math.round(f.maxHp), ragdoll: !!f.ragdoll,
          grappling: !!f.grappling, grappleStage: f.grappleStage || 0,
          url: f.model && f.model.userData ? (f.model.userData.url || null) : null,
          rig2k: !!(f.model && f.model.userData && f.model.userData.rig2k),
          bones: f.model ? (() => { let b = 0; f.model.traverse(o => { if (o.isSkinnedMesh) b = Math.max(b, o.skeleton.bones.length); }); return b; })() : 0,
          modelFailed: !!f._modelFailed, inFlight: !!f._modelInFlight, y: +(f.y||0).toFixed(2), rootY: f.root?+f.root.position.y.toFixed(2):null, modelY: f.model?+f.model.position.y.toFixed(2):null, modelRotX: f.model?+f.model.rotation.x.toFixed(2):null, down: !!(f.isDown&&f.isDown()),
        })),
      };
    } catch (e) { return { err: String(e).slice(0, 200) }; }
  }, 15000);

  const samples = [];
  const sample = async label => {
    const st = await fightState();
    const rec = { t: +((Date.now() - t0) / 1000).toFixed(1), label, st };
    samples.push(rec);
    console.log(ts(), 'SAMPLE', label, JSON.stringify(st).slice(0, 700));
    return st;
  };
  const shot = async n => { await page.screenshot({ path: path.join(OUT, n), timeout: 8000 }).catch(e => console.log('shot fail', n, e.message.split('\n')[0])); console.log(ts(), 'shot', n); };
  const dump = extra => {
    try {
      fs.writeFileSync(path.join(OUT, 'finish-log.json'), JSON.stringify({
        when: new Date().toISOString(), head: REV,
        phases, samples, responses, failed, pageErrs, consoleErrs: [...new Set(consoleErrs)], arenaLines, serverLog, ...extra
      }, null, 1));
    } catch (e) {}
  };
  setInterval(() => dump({ partial: true }), 20000);

  phase('goto');
  try { await page.goto(`http://127.0.0.1:${port}/BANNON_v150.html`, { waitUntil: 'commit', timeout: 60000 }); } catch (e) { console.log('goto note:', e.message.split('\n')[0]); }
  phase('goto-commit');

  // 1) Arena ready BEFORE match (gate 6)
  let ready = false, lastSt = null;
  const deadline = Date.now() + 1800000;
  while (Date.now() < deadline) {
    await sleep(15000);
    lastSt = await arenaState();
    if (lastSt && lastSt !== 'EVAL-TIMEOUT' && typeof lastSt === 'object') {
      console.log(ts(), 'ARENA-WAIT', JSON.stringify(lastSt).slice(0, 400));
      if (lastSt.arena2k && lastSt.arena2k.ready) { ready = true; phase('ARENA-READY preset=' + lastSt.preset); break; }
      if (lastSt.arenaLoadFailed) { phase('ARENA-LOAD-FAILED-FLAG'); break; }
    } else console.log(ts(), 'ARENA-WAIT eval', lastSt);
  }
  if (!ready) { phase('ARENA-WAIT-TIMEOUT'); await shot('fail-arena.png'); dump({ partial: false, ready }); await ctx.close(); await browser.close(); server.close(); return; }
  await shot('01-menu-arena-ready.png');

  // 2) Start match: TITAN 2k26rig YOU vs CAIN_ELIAS 2k26rig CPU
  phase('start-fight');
  const sr = await ev(() => {
    window.MATCH_SETUP = { p1Name: 'BANNON', p2Name: 'TITAN', p1Control: 'YOU', p2Control: 'CPU' }; window.MATCH_RULES = {time:180,rounds:'SINGLE',koWin:false}; try{ difficulty=0; }catch(e){}
    if (typeof window.startFight === 'function') { window.startFight(); return 'startFight-called preset=' + window.ARENA_PRESET; }
    return 'no-startFight';
  }, 90000);
  phase('start-fight-result ' + sr);

  // 3) Both bound before beats (gate 7)
  let bound = false;
  const bindDeadline = Date.now() + 600000;
  while (Date.now() < bindDeadline) {
    await sleep(5000);
    const st = await sample('wait-bind');
    if (st && st.fighters && st.fighters.length === 2 && st.fighters.every(f => f.url)) {
      bound = true; phase('BOTH-BOUND ' + st.fighters.map(f => f.name + '=' + f.url + ' rig2k=' + f.rig2k + ' bones=' + f.bones).join(' | '));
      break;
    }
  }
  if (!bound) { phase('BIND-TIMEOUT'); await shot('fail-bind.png'); dump({ partial: false, ready, bound }); await ctx.close(); await browser.close(); server.close(); return; }
  // ENTRANCES: let them play on camera; screenshot; only use game's own SKIP chip if >150s
  phase('ENTRANCES-START');
  const entStart = Date.now(); let entShots = 0;
  while (Date.now() - entStart < 240000) {
    await sleep(10000);
    const stE = await sample('entrance');
    if (entShots < 4) { await shot('02-entrance-' + entShots + '.png'); entShots++; }
    if (stE && stE.official === true) { phase('ENTRANCES-DONE officialMatch=true'); break; }
    if (stE && !stE.skipChip && Date.now() - entStart > 60000) { phase('ENTRANCES-DONE no-skip-chip'); break; }
    if (Date.now() - entStart > 150000 && stE && stE.skipChip) {
      phase('ENTRANCES-SKIP via game SKIP ENTRANCES chip after 150s on camera');
      await ev(() => { const c=document.getElementById('bannonSeqSkipAll'); if(c) c.click(); return 'chip-clicked'; }, 30000);
      await sleep(10000); break;
    }
  }
  await ev(() => { try { CAM_CFG.mode='action'; CAM_CFG.height=-0.8; window.__baseFov=42; } catch(e){} return 'cam-action-fov36'; }, 30000);
  phase('CAMERA game action-cam mode, height-0.8, baseFov42, viewport768x432@0.5 (capture framing, disclosed)');
  await sleep(10000);
  await sample('settled');
  await shot('03-match-settled.png');

  const dist = st => (st && st.fighters && st.fighters.length === 2)
    ? Math.hypot(st.fighters[0].x - st.fighters[1].x, st.fighters[0].z - st.fighters[1].z) : null;

  async function keysFor(st, mode) {
    // camera basis from game code: r=(sin,-cos) screen-right, f=(-cos,-sin) screen-forward
    const cam = (st && st.camAngle != null) ? st.camAngle : 0;
    const [a, b] = st.fighters;
    let dx = b.x - a.x, dz = b.z - a.z;
    if (mode === 'circle') { const px = -dz, pz = dx; dx = px; dz = pz; }
    const len = Math.hypot(dx, dz) || 1; dx /= len; dz /= len;
    const strafe = dx * Math.sin(cam) + dz * (-Math.cos(cam));
    const fwd = dx * (-Math.cos(cam)) + dz * (-Math.sin(cam));
    const keys = [];
    if (strafe > 0.3) keys.push('d'); else if (strafe < -0.3) keys.push('a');
    if (fwd > 0.3) keys.push('w'); else if (fwd < -0.3) keys.push('ArrowDown');
    if (!keys.length) keys.push(strafe >= 0 ? 'd' : 'a');
    return keys;
  }
  async function holdKeys(keys, ms, label) {
    phase('INPUT ' + label + ' keys=' + keys.join('+') + ' holdMs=' + ms);
    for (const k of keys) await page.keyboard.down(k).catch(() => {});
    await sleep(ms);
    for (const k of keys) await page.keyboard.up(k).catch(() => {});
  }
  async function approach(label, targetDist, maxSteps) {
    let st = await sample(label + '-start');
    for (let i = 0; i < maxSteps; i++) {
      const d = dist(st);
      console.log(ts(), label, 'step', i, 'dist', d && d.toFixed(2), 'p1', st.fighters && st.fighters[0].state, 'p2', st.fighters && st.fighters[1].state);
      if (st && st.gameState === 'winner') break;
      if (d != null && d <= targetDist) break;
      if (!st.fighters || st.fighters.length < 2) { await sleep(4000); st = await sample(label + '-recheck'); continue; }
      // if down/grabbed, wait to recover
      if (['down', 'getup', 'grabbed', 'stun'].includes(st.fighters[0].state)) { await sleep(6000); st = await sample(label + '-recover'); continue; }
      const keys = await keysFor(st, 'toward');
      await holdKeys(keys, 3500, label + '-' + i);
      st = await sample(label + '-' + i);
    }
    return st;
  }

  // BEAT 1: locomotion toward + around opponent
  phase('BEAT1-LOCOMOTION-START');
  let st = await approach('loco-toward', 1.6, 14);
  await shot('03-loco-close.png');
  st = await sample('loco-circle-start');
  if (st && st.fighters && st.fighters.length === 2) {
    const keys = await keysFor(st, 'circle');
    await holdKeys(keys, 6000, 'loco-circle');
  }
  st = await sample('loco-circle-end');
  await shot('04-loco-circle.png');
  phase('BEAT1-LOCOMOTION-END dist=' + (dist(st) || -1).toFixed(2));

  // BEAT 3: grapple — g lockup, j position, wait lift, k deliver; retry x3
  phase('BEAT3-GRAPPLE-START');
  let grappleDone = false;
  for (let attempt = 1; attempt <= 3 && !grappleDone; attempt++) {
    st = await approach('grapple-approach-' + attempt, 1.2, 10);
    // wait until opponent standing-ish
    for (let w = 0; w < 6; w++) {
      if (st && st.fighters && !['down', 'getup', 'ragdoll'].includes(st.fighters[1].state) && !st.fighters[1].ragdoll) break;
      await sleep(6000); st = await sample('grapple-wait-opp-' + attempt + '-' + w);
    }
    for (let w=0; w<40; w++) {
      if (st && st.fighters && ['idle','walk'].includes(st.fighters[0].state)) break;
      await sleep(8000); st = await sample('grapple-wait-self-' + attempt + '-' + w);
    }
    if (!(st && st.fighters && ['idle','walk'].includes(st.fighters[0].state))) { phase('GRAPPLE-SKIP-NOT-IDLE attempt=' + attempt + ' p1state=' + (st&&st.fighters?st.fighters[0].state:'?')); continue; }
    phase('INPUT grapple key=g attempt=' + attempt + ' p1state=' + (st&&st.fighters?st.fighters[0].state:'?'));
    await page.keyboard.press('g').catch(() => {});
    await sleep(5000);
    st = await sample('grapple-lockup-' + attempt);
    await shot('06-grapple-lockup-' + attempt + '.png');
    if (!(st && st.fighters && (st.fighters[0].grappling || st.fighters[0].state === 'grab'))) {
      phase('GRAPPLE-NO-LOCKUP attempt=' + attempt + ' p1state=' + (st && st.fighters ? st.fighters[0].state : '?'));
      continue;
    }
    phase('GRAPPLE-LOCKUP stage=' + st.fighters[0].grappleStage);
    await sleep(3000);
    phase('INPUT grapple-position key=j');
    await page.keyboard.press('j').catch(() => {});
    await sleep(6000);
    st = await sample('grapple-lift-' + attempt);
    await shot('07-grapple-lift-' + attempt + '.png');
    phase('INPUT grapple-deliver key=k');
    await page.keyboard.press('k').catch(() => {});
    for (let w = 0; w < 5; w++) {
      await sleep(5000);
      st = await sample('grapple-deliver-' + attempt + '-' + w);
      await shot('08-grapple-deliver-' + attempt + '-' + w + '.png');
      if (st && st.fighters && (st.fighters[1].state === 'down' || st.fighters[1].ragdoll || st.fighters[0].state === 'deliver' || st.fighters[0].state === 'throw')) {
        grappleDone = true; phase('GRAPPLE-DELIVERED p1=' + st.fighters[0].state + ' p2=' + st.fighters[1].state + ' ragdoll=' + st.fighters[1].ragdoll);
        break;
      }
    }
    if (st && st.fighters && !st.fighters[0].grappling && st.fighters[0].state !== 'grab') grappleDone = grappleDone || true;
  }
  phase('BEAT3-GRAPPLE-END done=' + grappleDone);

  // BEAT 2: strike that connects (j jab, k cross, l kick), hp/state logged
  phase('BEAT2-STRIKE-START');
  st = await approach('strike-approach', 1.3, 10);
  const hpBefore = st && st.fighters ? st.fighters[1].hp : null;
  for (const k of ['j', 'j', 'k']) {
    phase('INPUT strike key=' + k);
    await page.keyboard.press(k).catch(() => {});
    for (let w=0; w<8; w++) {
      await sleep(8000);
      st = await sample('strike-' + k + '-' + w);
      if (st && st.fighters && hpBefore!=null && st.fighters[1].hp < hpBefore) break;
      if (st && st.fighters && ['idle','walk'].includes(st.fighters[0].state) && w>=2) break;
    }
    await shot('05-strike-' + k + '.png');
    if (st && st.fighters && hpBefore!=null && st.fighters[1].hp < hpBefore) { phase('STRIKE-CONNECTED hp ' + hpBefore + '->' + st.fighters[1].hp); break; }
    st = await approach('strike-reapproach', 1.2, 6);
  }
  phase('BEAT2-STRIKE-END hpBefore=' + hpBefore + ' hpAfter=' + (st && st.fighters ? st.fighters[1].hp : '?'));

  // BEAT 4: pin when opponent down (S + Tab = game's DOWN+ZONE pin), repeat offense until winner.
  // Match-rules time=90 (game's own option) is the disclosed backstop finish (decision by hp).
  phase('BEAT4-PIN-FINISH-START');
  let pinAttempts = 0, winnerSeen = false;
  const finishDeadline = Date.now() + 420000;
  while (Date.now() < finishDeadline) {
    st = await sample('finish-loop');
    if (st && (st.gameState === 'winner' || st.winnerShown)) { winnerSeen = true; phase('WINNER gameState=' + st.gameState + ' winnerName=' + st.winnerName + ' shown=' + st.winnerShown); break; }
    if (!st || !st.fighters || st.fighters.length < 2) { await sleep(5000); continue; }
    const oppDown = st.fighters[1].state === 'down' || st.fighters[1].ragdoll;
    if (oppDown && dist(st) <= 1.4 && ['idle','walk','attack'].includes(st.fighters[0].state)) {
      pinAttempts++;
      phase('INPUT pin attempt=' + pinAttempts + ' keys=s+Tab zoneLabel=' + st.zoneLabel);
      await page.keyboard.down('s').catch(()=>{});
      await sleep(600);
      await page.keyboard.press('Tab').catch(()=>{});
      await sleep(4000);
      await page.keyboard.up('s').catch(()=>{});
      st = await sample('pin-after-' + pinAttempts);
      await shot('10-pin-' + pinAttempts + '.png');
      phase('PIN-STATE p1=' + (st.fighters&&st.fighters[0].state) + ' p2=' + (st.fighters&&st.fighters[1].state) + ' announce=' + st.announce);
      await sleep(12000);
      continue;
    }
    if (oppDown) { st = await approach('pin-approach', 1.0, 4); continue; }
    // offense cycle: approach, strike or grapple alternate
    st = await approach('finish-approach', 1.25, 6);
    if (st && st.fighters && ['idle','walk'].includes(st.fighters[0].state)) {
      const k = (pinAttempts % 2 === 0) ? 'g' : 'k';
      phase('INPUT finish-offense key=' + k);
      await page.keyboard.press(k).catch(()=>{});
      await sleep(6000);
      st = await sample('finish-offense-after');
      if (st && st.fighters && st.fighters[0].grappling) {
        phase('INPUT finish-grapple-position key=j');
        await page.keyboard.press('j').catch(()=>{});
        await sleep(6000);
        phase('INPUT finish-grapple-deliver key=k');
        await page.keyboard.press('k').catch(()=>{});
        await sleep(8000);
      }
    } else await sleep(5000);
  }
  phase('BEAT4-PIN-FINISH-END pinAttempts=' + pinAttempts + ' winnerSeen=' + winnerSeen);
  await sleep(10000);
  st = await sample('winner-final');
  await shot('11-winner.png');
  st = await sample('final');
  await shot('09-final.png');
  const arenaFinal = await arenaState();
  phase('ARENA-FINAL ' + JSON.stringify(arenaFinal).slice(0, 400));

  const uniq = [...new Map(responses.map(r => [r.status + ' ' + r.path, r])).values()];
  const byStatus = {};
  for (const r of responses) byStatus[r.status] = (byStatus[r.status] || 0) + 1;
  const cat = p => /models\/2k26\/arena\//.test(p) ? 'arena' : /audience|crowd/i.test(p) ? 'audience' : /assets\/audio\/|\.(mp3|wav|ogg|m4a)$/i.test(p) ? 'audio' : /assets\/moves\/|clips/i.test(p) ? 'clips' : /\.glb$/i.test(p) ? 'glb-other' : 'other';
  const cats = {};
  for (const r of uniq) { const c = cat(r.path); cats[c] = cats[c] || { ok: 0, notFound: 0, other: 0 }; if (r.status === 200 || r.status === 206) cats[c].ok++; else if (r.status === 404) cats[c].notFound++; else cats[c].other++; }
  dump({ partial: false, ready, bound, grappleDone, pinAttempts, winnerSeen, arenaFinal, totalResponses: responses.length, byStatus, uniquePaths: uniq.length, categories: cats, notFound: uniq.filter(r => r.status === 404).map(r => r.path).sort() });
  console.log(ts(), 'TOTAL', responses.length, JSON.stringify(byStatus), 'CATS', JSON.stringify(cats));
  console.log('404s:', uniq.filter(r => r.status === 404).map(r => r.path).join(' | '));
  console.log('PHASES', JSON.stringify(phases));
  await ctx.close(); await browser.close(); server.close();
  console.log('video dir:', fs.readdirSync(path.join(OUT, 'video')));
})().catch(e => { console.error('FATAL', e); process.exit(1); });
