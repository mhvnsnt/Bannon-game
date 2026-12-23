#!/usr/bin/env node
/* bundle_apk_assets.cjs — PUT THE GAME'S ASSETS INSIDE THE GAME.
 *
 *   node scripts/bundle_apk_assets.cjs <stamped.html> <android/app/src/main/assets>
 *   node scripts/bundle_apk_assets.cjs --report        # what would be bundled, and what streams
 *
 * OWNER: "I'm still seeing the procedural three js models that aren't ever supposed to appear
 * unless selected."
 *
 * Not a bug in the procedural ban, and not a bug in the loader. THE MODELS ARE NOT ON THE PHONE.
 * The APK bundle step copied index.html, manifest.json, icons, assets/moves, assets/mocap and
 * assets/audio — and NOTHING ELSE. assets/models was never in the list. Every character GLB was a
 * multi-megabyte fetch from raw.githubusercontent.com, on mobile data, at the exact moment a match
 * starts. When that is slow or refused the loader falls back to the procedural body, which is
 * precisely what he keeps seeing. Bundling was never a size problem: the 59 WIRED models total
 * 36.6 MB. The 3.6 GB in assets/models is intermediates and backups, not what the game loads.
 *
 * assets/vendor was missing too, and that one is worse: it holds three.js, GLTFLoader, FBXLoader,
 * the post-processing chain and the meshopt decoder. They were vendored specifically so the engine
 * is not hostage to the network — and then the APK shipped without them, so every launch fell back
 * to the CDN tags to boot at all.
 *
 * WHAT GETS BUNDLED, and why each one:
 *   assets/vendor      the engine itself. Nothing works before these parse.
 *   assets/ring        ring textures — small, and visible in every single match.
 *   assets/js          game scripts (KayKit crowd/props) — 12 KB, and a literal <script src> the
 *                      offline build must resolve without the CDN (shipping gate #7).
 *   assets/models      only the GLBs whose filename actually appears in the shipped HTML. Wiring is
 *                      the test, not the directory listing, or the APK carries 3.6 GB of workbench.
 *   assets/moves/clips only the captures named by combat_clip_map.json — the ones a strike or a
 *                      grapple reaches on the hot path. 27 clips, 7.6 MB.
 *   assets/moves/2k26/clips-animit every decoded 2K26 clip (stock 97 + mod-pack 135),
 *                      gzipped like the captures below (207.5 MB raw -> ~19 MB) — the
 *                      clips brick resolves them by manifest, so the manifest ships too.
 * WHAT KEEPS STREAMING: the other ~950 clips (257 MB), the tag captures (77 MB — a tag match can
 * afford to wait), environments, props. Those are opt-in content, not the first ten seconds.
 * assets/characters also streams: 31 wired character folders, 69 GLBs, 1,300 MB (measured with
 * git ls-tree -r -l HEAD -- assets/characters/, 2026-11-20) — too big for GitHub Pages or an APK.
 * It is listed in the STREAMED set in scripts/verify_shipping.cjs gate 7 so the gate knows the
 * choice is deliberate. Compressing those 1,300 MB is a follow-up; it is NOT done here.
 */
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const ROOT = path.dirname(__dirname);
const REPORT = process.argv.includes('--report');
const HTML_IN = process.argv[2] || path.join(ROOT, 'BANNON_v150.html');
const DEST    = process.argv[3] || path.join(ROOT, 'android/app/src/main/assets');

const R = p => path.join(ROOT, p);
const key = n => String(n).toUpperCase().replace(/[^A-Z0-9]/g, '_');
const MB = b => (b / 1048576).toFixed(1) + ' MB';

const html = fs.readFileSync(fs.existsSync(HTML_IN) ? HTML_IN : R('BANNON_v150.html'), 'utf8');

function walkFiles(dir, out){
  out = out || [];
  if (!fs.existsSync(dir)) return out;
  for (const e of fs.readdirSync(dir, { withFileTypes:true })){
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walkFiles(p, out); else out.push(p);
  }
  return out;
}

// ── pick the files ────────────────────────────────────────────────────────────────────────────
const picks = [];      // {rel, bytes}
const seenRel = new Set();
const add = rel => { const abs = R(rel);
  if (seenRel.has(rel)) return;                      // a JSON can be both named and inside a copied dir
  if (fs.existsSync(abs) && fs.statSync(abs).isFile()){
    seenRel.add(rel); picks.push({ rel, bytes: fs.statSync(abs).size }); } };

// assets/models/props are the weapons and furniture a stipulation match spawns (chair, ladder,
// table); assets/models/mdickie_char are base attires. Both are small and both appear DURING a
// match, which is the worst possible moment to discover they are a CDN round trip away.
// assets/tron are the per-character entrance videos — baked silent and tron-sized, 0.38 MB for a
// 21-second clip. They play at the exact moment an entrance starts, which is the worst possible
// time to be waiting on a download.
// assets/models/arena_props (0.9 MB): the KayKit walls/pillars/torches assets/js/bannon_kaykit.js
// loads BY NAME at runtime ('wall' + '.gltf.glb'), so no filename is literal in the HTML and the
// wired-model scan above can never find them. Measured 2026-11-21 playing the bundled payload by
// touch (tools/harness/phone_play.cjs --site): 22 of them 404'd in every match. The KayKit CROWD
// (assets/models/crowd, 6 MB) is deliberately NOT bundled — it is opt-in now (see bannon_kaykit.js).
// assets/reference/modhunt/glb/rings (~0.4 MB): the six/eight-sided ring GLBs
// (sixsided_*.glb, eightsided_*.glb) load BY NAME at runtime
// (BANNON_RING_NSIDED: RING_DIR + file), so the wired-model scan above can never find them
// — same trap as the KayKit props. The 2K kit dirs
// (assets/reference/wwe2k26/glb/{audience,arena} +
// assets/reference/wwe2k19/{glb/arenas,textures}) had the same by-name problem;
// ported from main #355 (2026-11-22) + the phone-speed lane (j1b), the
// runtime-loaded folders are now in BOTH lists (WIRING_PLAN.md §6 gap closed).
// assets/props/2k26 (append-wire-all, 2026-11-23): the choosable catalogs
// brick names 19 prop GLBs (ring bell, chairs, tables, ladders, MITB case,
// bats, stairs, cone, shinai, sledgehammer) as picker entries. They are
// string literals in the brick, but the wired-model scan above only looks
// in assets/models/, so they would never be found. VM lane: measure the dir
// first (du -sh assets/props/2k26) — if it holds far more than the 19 named
// props, ship only the 19 named files instead of the whole dir.
for (const dir of ['assets/vendor', 'assets/ring', 'assets/js', 'assets/models/props',
                   'assets/models/mdickie_char', 'assets/mocap/open', 'assets/tron', 'assets/models/arena_props',
                   'assets/reference/modhunt/glb/rings',
                   // 2K kit (phone-speed lane j1b, 2026-11-22): the real 2K26 crowd
                   // (audience/ — LOD0 + lod1/lod2), the 2K26 ring kit (arena/), the
                   // 2K19 arena geometry + its external textures. All load BY NAME.
                   'assets/reference/wwe2k26/glb/audience',
                   'assets/reference/wwe2k26/glb/arena',
                   'assets/reference/wwe2k19/glb/arenas',
                   'assets/reference/wwe2k19/textures',
                   'assets/props/2k26',
                   // Front-end data for the shows / creation suite / God Within / match-type and mode
                   // screens (Muse's 2026-11-20/21 wave). All fetched at runtime, ~11 MB together;
                   // shipping gate #7 named every one of them when they landed without being bundled.
                   'assets/images', 'assets/portraits', 'assets/data/godwithin', 'assets/ui/themes',
                   'assets/creation', 'assets/matchtypes', 'assets/modes', 'assets/shows',
                   // Loaded BY NAME at runtime (no literal filename in the HTML): the real 2K26 ring kit,
                   // the 2K26 arena profiles, the decoded 2K26 clips BANNON_K26 plays, the 2K19 arenas +
                   // textures, the six-sided ring. Missing on the live VM build 2026-11-22 = procedural ring.
                   'assets/reference/wwe2k26/glb/arena', 'assets/reference/wwe2k26/arenas',
                   'assets/moves/2k26/clips-animit', 'assets/reference/wwe2k19/glb/arenas',
                   'assets/reference/wwe2k19/textures', 'assets/reference/defjam-vendetta-recomp/six-sided-ring',
                   // Real 2K26 arena GLBs (arena wiring lane, 2026-11-23):
                   // BANNON_ARENA_2K26 loads them BY NAME, like the 2K19 arenas above.
                   'assets/models/2k26/arena'])
  for (const f of walkFiles(R(dir))) add(path.relative(ROOT, f));

// ── ESSENTIAL MATCH GLBs (lane L1, 2026-12-22) ─────────────────────────────────────────────
// START MATCH stuck + RING FAILED root cause: default rigs (assets/characters/*_2k26rig.glb)
// were in NO bundle list (characters "stream"), and arena GLBs were only copied if the
// checkout happened to contain them (add() silently skips missing files). A served subset
// missing desk_cone_standing/9383_chain_link_fence therefore 404'd with no fallback in the
// ring/desk loaders. These files are now named, copied, and a missing one FAILS the bundle
// loudly instead of shipping a game that cannot start a match. — Muse Cape (lane L1)
const ESSENTIAL_GLBS = [
  'assets/characters/bannon/bannon_2k26rig.glb',
  'assets/characters/viper/viper_2k26rig.glb',
  'assets/reference/wwe2k26/glb/arena/desk_cone_standing.glb',
  'assets/reference/wwe2k26/glb/arena/desk_booker_seated.glb',
  'assets/reference/wwe2k26/glb/arena/desk_wade_seated.glb',
  'assets/reference/wwe2k26/glb/arena/desk_cole_seated.glb',
  'assets/reference/wwe2k26/glb/arena/desk_graves_seated.glb',
  'assets/reference/wwe2k26/glb/arena/desk_cody_sober_seated.glb',
  'assets/reference/wwe2k26/glb/arena/desk_cody_stressed_seated.glb',
  'assets/reference/wwe2k26/glb/arena/desk_rome_standing.glb',
  'assets/reference/wwe2k26/glb/arena/9383_chain_link_fence.glb',
  'assets/reference/wwe2k26/glb/arena/ring_mat.glb',
  'assets/reference/wwe2k26/glb/arena/apron01.glb',
  'assets/reference/wwe2k26/glb/arena/corner_post.glb',
  'assets/reference/wwe2k26/glb/arena/turnbuckle.glb',
  'assets/reference/wwe2k26/glb/arena/rope.glb',
  // Lane Q2 (2026-12-23): CROWD/ARENA FAILED banners — the 32 crowd LOD0 bodies
  // and 7 unique 2K19 arena preset GLBs were copy-if-present only (walkFiles/add
  // silently skip a missing dir), so a subset bundle shipped and bannered at boot.
  // Named essential now: a bundle missing any of them FAILS loudly at build time.
  // Loaders also dual-repo retry (local -> Bannon-game -> Bannon). — Muse Cape (Q2)
  'assets/reference/wwe2k26/glb/audience/M_00_textured.glb',
  'assets/reference/wwe2k26/glb/audience/M_00_h1_textured.glb',
  'assets/reference/wwe2k26/glb/audience/M_00_h2_textured.glb',
  'assets/reference/wwe2k26/glb/audience/M_01_textured.glb',
  'assets/reference/wwe2k26/glb/audience/M_01_h1_textured.glb',
  'assets/reference/wwe2k26/glb/audience/M_01_h2_textured.glb',
  'assets/reference/wwe2k26/glb/audience/M_02_textured.glb',
  'assets/reference/wwe2k26/glb/audience/M_02_h1_textured.glb',
  'assets/reference/wwe2k26/glb/audience/M_02_h2_textured.glb',
  'assets/reference/wwe2k26/glb/audience/M_03_textured.glb',
  'assets/reference/wwe2k26/glb/audience/M_03_h1_textured.glb',
  'assets/reference/wwe2k26/glb/audience/M_03_h2_textured.glb',
  'assets/reference/wwe2k26/glb/audience/M_04_textured.glb',
  'assets/reference/wwe2k26/glb/audience/M_04_h1_textured.glb',
  'assets/reference/wwe2k26/glb/audience/M_04_h2_textured.glb',
  'assets/reference/wwe2k26/glb/audience/M_05_textured.glb',
  'assets/reference/wwe2k26/glb/audience/M_05_h1_textured.glb',
  'assets/reference/wwe2k26/glb/audience/M_05_h2_textured.glb',
  'assets/reference/wwe2k26/glb/audience/M_06_textured.glb',
  'assets/reference/wwe2k26/glb/audience/M_06_h1_textured.glb',
  'assets/reference/wwe2k26/glb/audience/M_06_h2_textured.glb',
  'assets/reference/wwe2k26/glb/audience/F_00_textured.glb',
  'assets/reference/wwe2k26/glb/audience/F_00_h1_textured.glb',
  'assets/reference/wwe2k26/glb/audience/F_01_textured.glb',
  'assets/reference/wwe2k26/glb/audience/F_01_h1_textured.glb',
  'assets/reference/wwe2k26/glb/audience/F_02_textured.glb',
  'assets/reference/wwe2k26/glb/audience/F_02_h1_textured.glb',
  'assets/reference/wwe2k26/glb/audience/F_03_textured.glb',
  'assets/reference/wwe2k26/glb/audience/F_03_h1_textured.glb',
  'assets/reference/wwe2k26/glb/audience/C_00_textured.glb',
  'assets/reference/wwe2k26/glb/audience/C_01_textured.glb',
  'assets/reference/wwe2k26/glb/audience/C_02_textured.glb',
  'assets/reference/wwe2k19/glb/arenas/arstadium00029.glb',
  'assets/reference/wwe2k19/glb/arenas/arfloor00062.glb',
  'assets/reference/wwe2k19/glb/arenas/arstadium00022.glb',
  'assets/reference/wwe2k19/glb/arenas/arstadium00011.glb',
  'assets/reference/wwe2k19/glb/arenas/arentrance00105.glb',
  'assets/reference/wwe2k19/glb/arenas/arceilinglight00007.glb',
  'assets/reference/wwe2k19/glb/arenas/arentrance00018.glb',
  // + default-preset 2K26 arena (NWC_2K boot banner, measured lane Q2):
  'assets/models/2k26/arena/arena2k26.glb',
  'assets/models/2k26/arena/arena2k26_lod.glb',
  'assets/models/2k26/arena/fleetcenter_new__bakedfile01.glb',
  'assets/models/2k26/arena/header__bakedfile01.glb',
  'assets/models/2k26/arena/curtain__bakedfile01.glb',
  'assets/models/2k26/arena/wall_l__bakedfile01.glb',
  'assets/models/2k26/arena/wall_r__bakedfile01.glb',
];
for (const rel of ESSENTIAL_GLBS){
  if (!fs.existsSync(R(rel))){ console.error('ESSENTIAL GLB MISSING FROM CHECKOUT: ' + rel); process.exit(1); }
  add(rel);
}

// ── EVERY JSON MANIFEST THE GAME NAMES OUT LOUD ───────────────────────────────────────────────
// Found by running the bundle OFFLINE with the internet blocked and reading the 404s: the models
// loaded fine and the game still asked for fbx_move_map.json, bannon_move_library.json,
// mdickie_weapons.json, procedural_clips.json, bannon_dialogue.json and venues.json. Those are
// MANIFESTS — the small files that tell the game what exists — and several live inside directories
// that are deliberately streamed for their bulk (assets/models/env is 200 MB of GLB and one small
// venues.json). Streaming the bulk is right; streaming the index of the bulk is not, because the
// system that reads it goes quiet with no error at all.
// Only paths written LITERALLY in the shipped HTML: 24 files, 4.1 MB. Names built at runtime
// (clips/<MOVE>.json) stay streamed — that is the 250 MB we are deliberately not shipping.
for (const m of html.matchAll(/assets\/[A-Za-z0-9_.\/-]+\.json/g)) add(m[0]);

// models: WIRED ONLY. A filename that never appears in the shipped HTML is not part of the game.
let modelBytes = 0, modelCount = 0;
if (fs.existsSync(R('assets/models'))){
  for (const f of fs.readdirSync(R('assets/models'))){
    if (!f.endsWith('.glb') || !html.includes(f)) continue;
    add('assets/models/' + f); modelCount++;
    modelBytes += fs.statSync(R('assets/models/' + f)).size;
  }
}

// ── EVERY CAPTURE, GZIPPED ────────────────────────────────────────────────────────────────────
// Owner, repeatedly: "none of the hundreds of animations are showing or legible or happening".
// Bundling only the 27 hot ones left 946 captures a CDN round trip away, fired at the instant a
// move plays — and a move lasts a fraction of a second while the fetch does not, so the body
// played nothing and the move looked procedural. MEASURED: 257.2 MB of keyframe JSON gzips to
// 8-9%, about 22 MB, which fits. Nothing is rounded or re-encoded; these are the exact baked bytes,
// just compressed. The game inflates them with fflate, which is already vendored for FBXLoader.
let gzCount = 0, gzRaw = 0, gzOut = 0;
if (!REPORT){
  const dir = R('assets/moves/clips');
  if (fs.existsSync(dir)){
    const outDir = path.join(DEST, 'assets/moves/clips');
    fs.mkdirSync(outDir, { recursive:true });
    // A handful of clip files are named LITERALLY in the HTML (core.json, index.json, and the two
    // owner captures) and are fetched directly rather than through the clip helper, so they are
    // already being copied uncompressed. Do not also write a .jgz for those: one basename, one
    // file, and aapt cannot possibly consider them duplicates however it treats the extension.
    const literal = new Set(picks.filter(x => x.rel.startsWith('assets/moves/clips/'))
                                 .map(x => path.basename(x.rel)));
    for (const f of fs.readdirSync(dir)){
      if (!f.endsWith('.json') || literal.has(f)) continue;
      const raw = fs.readFileSync(path.join(dir, f));
      const gz = zlib.gzipSync(raw, { level: 9 });
      // ── NOT ".gz". ANDROID'S ASSET MERGER TREATS IT AS A COMPRESSION MARKER ─────────────
      // Measured, build 199 failed on it: aapt strips the .gz and then sees X.json and X.json.gz
      // as the SAME asset — "Resource and asset merger: Duplicate resources", one error per clip.
      // .jgz is not a compression extension anybody special-cases, so the bytes ship untouched.
      fs.writeFileSync(path.join(outDir, f + '.jgz'), gz);
      gzCount++; gzRaw += raw.length; gzOut += gz.length;
    }
  }
} else {
  const dir = R('assets/moves/clips');
  if (fs.existsSync(dir)) for (const f of fs.readdirSync(dir)){
    if (!f.endsWith('.json')) continue;
    const raw = fs.readFileSync(path.join(dir, f));
    gzCount++; gzRaw += raw.length; gzOut += zlib.gzipSync(raw, { level: 9 }).length;
  }
}

// ── EVERY 2K26 DECODED CLIP (clips-animit), GZIPPED ──────────────────────────────────────────
// Same treatment as the captures above: the clips brick (BANNON_CLIPS2K26) resolves clips by
// manifest + hash, so the whole dir ships gzipped (.jgz) and the manifest ships plain.
// 232 files, 207.5 MB raw -> ~19 MB. The .jgz rule from above applies: never ".gz".
add('assets/moves/2k26/clips-animit/clips-manifest.json');
let gz2Count = 0, gz2Raw = 0, gz2Out = 0;
{
  const dir2 = R('assets/moves/2k26/clips-animit');
  if (fs.existsSync(dir2)){
    if (!REPORT){
      const outDir2 = path.join(DEST, 'assets/moves/2k26/clips-animit');
      fs.mkdirSync(outDir2, { recursive:true });
      for (const f of fs.readdirSync(dir2)){
        if (!f.endsWith('.json') || f === 'clips-manifest.json') continue;
        const raw = fs.readFileSync(path.join(dir2, f));
        const gz = zlib.gzipSync(raw, { level: 9 });
        fs.writeFileSync(path.join(outDir2, f + '.jgz'), gz);
        gz2Count++; gz2Raw += raw.length; gz2Out += gz.length;
      }
    } else {
      for (const f of fs.readdirSync(dir2)){
        if (!f.endsWith('.json') || f === 'clips-manifest.json') continue;
        const raw = fs.readFileSync(path.join(dir2, f));
        gz2Count++; gz2Raw += raw.length; gz2Out += zlib.gzipSync(raw, { level: 9 }).length;
      }
    }
  }
}

// The hot combat set used to ALSO be shipped uncompressed, to spare the first strike of a match an
// inflate. That is what collided with the gzipped copy in Android's asset merger, and it was never
// worth much: gunzipSync on a clip this size is about a millisecond. ONE file per clip, compressed.
let clipCount = 0, clipBytes = 0;

const total = picks.reduce((n, p) => n + p.bytes, 0);

if (REPORT){
  console.log('\n===== APK ASSET BUNDLE =====');
  console.log('  vendor + ring   ' + picks.filter(p=>/^assets\/(vendor|ring)/.test(p.rel)).length + ' files');
  console.log('  models          ' + modelCount + ' wired GLBs        ' + MB(modelBytes));
  console.log('  ---------------------------------------------');
  console.log('  all captures    ' + gzCount + ' gzipped          ' + MB(gzRaw) + ' -> ' + MB(gzOut) +
              '  (' + (100*gzOut/Math.max(1,gzRaw)).toFixed(0) + '%)');
  console.log('  2k26 clips      ' + gz2Count + ' gzipped          ' + MB(gz2Raw) + ' -> ' + MB(gz2Out) +
              '  (' + (100*gz2Out/Math.max(1,gz2Raw)).toFixed(0) + '%');
  console.log('  ---------------------------------------------');
  console.log('  TOTAL           ' + (picks.length + gzCount + gz2Count) + ' files            ' + MB(total + gzOut + gz2Out));
  console.log('\n  still streamed from the CDN: environments (200 MB), raw mocap FBX (1.2 GB),');
  console.log('  reference art, characters (1,300 MB / 69 GLBs — too big to bundle).');
  console.log('  Every ANIMATION now ships in the package.');
  process.exit(0);
}

// ── copy ──────────────────────────────────────────────────────────────────────────────────────
let copied = 0;
for (const p of picks){
  const dst = path.join(DEST, p.rel);
  fs.mkdirSync(path.dirname(dst), { recursive:true });
  fs.copyFileSync(R(p.rel), dst);
  copied++;
}
console.log('bundled ' + (copied + gzCount + gz2Count) + ' asset files into the APK (' + MB(total + gzOut + gz2Out) + '): ' +
            modelCount + ' wired models, ' + gzCount + ' captures gzipped ' + MB(gzRaw) + ' -> ' + MB(gzOut) +
            ', ' + gz2Count + ' 2K26 clips gzipped ' + MB(gz2Raw) + ' -> ' + MB(gz2Out) +
            ', engine vendor + ring art');
