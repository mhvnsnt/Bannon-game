/* =====================================================================================
 * BANNON_FACEPAINT — face-paint wear-off during a match (WWE 2K26 behaviour)
 * =====================================================================================
 * STATUS: UNTESTED. Design-only phase. Written 2026-11-21 against
 *   repo_BANNON_v150.src.html (web-upgrade as of 2026-11-21 ~15:18, 80,993 lines).
 *   v2.0.0 (2026-11-21 ~19:10): reworked to Mars's contact-driven ruling —
 *   wear now comes from discrete head/face contact events (see below).
 *   Integrate + test only after Mars gives the go-ahead. Do NOT ship untested.
 *
 * OWNER ORDER (Mars, 2026-11-21 ~17:05): face paint must wear off during a match
 * like WWE 2K26 does. Toxin (Sting, white/black paint) is the proof case; the
 * system must work for ALL characters with paint. Models stay as they are — this
 * changes paint WEAR at runtime, never the models.
 *
 * OWNER RULING (Mars, 2026-11-21 ~18:59 — v2.0.0 rework): "paint wears off
 * based on CONTACT TO THE FACE/HEAD — however it works in WWE 2K is how it
 * should work, then build on top." Wear is now CONTACT-DRIVEN: each head/face
 * hit adds a wear increment scaled by that hit's severity. A fighter who never
 * gets touched in the head keeps full paint no matter how long the match runs;
 * a fighter whose head gets worked loses paint fast. Fatigue/sweat + match
 * time stay as SMALL secondary contributors only (the "build on top" part) —
 * capped so they can never strip paint on their own. v1 (time-weighted formula)
 * is preserved as facepaint.v1-time-based.js.
 *
 * 2K BEHAVIOUR (see FACEPAINT_DESIGN.md §1 for sources): paint GRADUALLY fades
 * over a match — never a binary swap. The drivers, in 2K's own words and in
 * reviewers' observations: DAMAGE TAKEN is the primary driver — Visual Concepts'
 * Lynell Jinks describes "chipping away at the face paint ... as he takes
 * damage over the course of a match" (DualShockers, 2K24 preview); GamingBolt's
 * 2K26 review has paint "peeling off in the ring through sweat and having his
 * face pummeled"; the Smack Network 2K26 guide says Mr. Iguana's paint wears
 * off "as he takes damage... revealing his underlying facial features". Sweat/
 * fatigue and match length are secondary (SportsGamersOnline 2K24 review: CAS
 * paint "degrades over time based on several match factors like fatigue and
 * length"). It peels/smears PATCHILY, mostly gone by the end of a long match
 * (CGMag: Warrior's make-up "mostly smeared off by the end of a match"), and it
 * never recovers mid-match. 2K24 introduced it; 2K25 kept face-paint damage
 * (Great Muta, Warrior, Umaga); 2K26 Patch 1.14 gave Jeff Hardy an updated
 * face-paint damage system + a no-paint alt attire.
 *
 * HOW IT WORKS (one paragraph):
 *   Every fighter gets a wear value 0->1, monotonic within a match, from
 *   discrete HEAD/FACE CONTACT EVENTS: each head hit adds
 *   (hitBase + hitSev*severity) * zoneMul [* finisherMul], where severity
 *   comes from the move's power (fallback: raw damage). On top of that,
 *   fatigue exposure (sweat) and official match time add at most fatigueCap +
 *   timeCap combined — a smudge, never a strip. Wear maps to visuals through
 *   a per-fighter seeded noise mask: paint survives where the mask's
 *   keep-value beats the wear threshold, so loss is patchy — forehead and
 *   cheekbones go first, eye sockets / hairline / jawline hold out longest,
 *   and ~4% smudge always survives (2K never strips to a perfectly clean face
 *   mid-match). The visual is a canvas composite: BASE face (the head texture
 *   with paint-palette pixels replaced by sampled skin tone) underneath, PAINT
 *   layer on top, masked by the wear threshold, with a faint downward
 *   sweat-run smear. One CanvasTexture per painted fighter, redrawn at most
 *   every 250 ms and only when wear moved >= 0.01.
 *
 * TWO PATHS (the engine has two bodies):
 *   1. PROCEDURAL — dressFighter() gives facepaint looks (CHAR_FACEGEAR
 *      facepaint:1 — MAIME + alts) a head shell whose material is f._paintMat
 *      (a per-fighter clone) mapped with window.__maimePaintTex(), a SHARED
 *      cached canvas texture. We draw FROM that texture into a per-fighter
 *      canvas and swap f._paintMat.map to our worn CanvasTexture. We NEVER
 *      write into the shared texture.
 *   2. GLB (real models — Toxin/Sting) — the paint is BAKED into the head
 *      mesh's map. We discover the head mesh (name match, else nearest the
 *      head bone), clone its material (never mutate the shared original — the
 *      GLB parse cache banks a pristine clone and SkeletonUtils clones share
 *      materials), and swap the clone's map to our worn CanvasTexture. The
 *      bare face is recovered by palette separation: paint-like pixels
 *      (near-white / near-black, low saturation) inside the face zone are
 *      replaced with skin tone sampled from the texture's unpainted margins;
 *      eyes, brows, lips and shading are untouched. A registry + a
 *      registerPaintLayer() hook let the customization engine hand over a
 *      TRUE separate paint layer later (the 2K26 CAS way) — palette
 *      separation is the fallback for baked paint, not the end state.
 *
 * HOOKS (all verified in repo_BANNON_v150.src.html; line numbers in the design doc):
 *   - window.applyDamage wrap (brick-118 pattern, guard flag) — head damage.
 *   - Fighter.prototype.update wrap — per-frame time + fatigue accumulation.
 *   - window.startFight wrap — reset point (new match = fresh paint).
 *   - Lazy discovery on the update tick — GLB binds are async; discovery runs
 *     once per model bind and caches negative results per model.
 *
 * KILL SWITCH (LIFTPHYS pattern, line ~49280):
 *   window.BANNON_FACEPAINT.enabled = false   -> full paint restored, hooks idle.
 *   window.BANNON_FACEPAINT_OFF = true        -> set BEFORE load: module no-ops.
 *
 * PRESENTATION: visual only. No announce(), no DOM, no on-screen text.
 * PERF: no material.needsUpdate ever (brick-118 lesson: version bumps stall the
 * GPU driver); only texture.needsUpdate on redraw. No per-frame allocation in
 * the tick path. Non-painted fighters cost one flag check per tick.
 *
 * MODULE CONTRACT: new file src/modules/facepaint.js, listed in
 * src/modules/manifest.json AFTER editor.js (see MANIFEST_ENTRY.md). Inlined
 * RAW at <!--@BANNON_MODULES@-->; shares the engine's lexical scope, so
 * `fighters`, `clamp`, `gameState`, `THREE` are visible here. Every external
 * is still guarded — the module must never throw on a build that lacks one.
 * =================================================================================== */
(function(){
'use strict';
if (typeof window === 'undefined') return;
if (window.BANNON_FACEPAINT) return;                       // idempotent — never double-install

/* ---- hard off (BANNON_SELECT_OPT_OFF pattern): set before load, module no-ops ---- */
if (window.BANNON_FACEPAINT_OFF === true){
  window.BANNON_FACEPAINT = { enabled:false, off:true, version:'2.0.0',
    wearOf:function(){ return 0; }, setWear:function(){}, resetFighter:function(){},
    restore:function(){}, registerPainted:function(){}, registerPaintLayer:function(){},
    stateOf:function(){ return null; } };
  return;
}

/* ============================== tuning (live-tunable) ============================== */
var TUNE = {
  /* --- contact driver (PRIMARY — Mars's ruling: contact to the face/head) --- */
  hitBase: 0.03,        // base wear added by ANY head/face contact (a jab chips a little)
  hitSev: 0.05,         // extra wear at full severity (a heavy head shot chips up to hitBase+hitSev)
  sevPowerRef: 100,     // move.power that counts as full severity (sev = clamp(power/100, 0, 1))
  sevDmgRef: 200,       // fallback severity ref when move.power is missing (sev = clamp(rawDmg/200, 0, 1))
  highMul: 1.0,         // standing HIGH head shots (the default head contact)
  groundHeadMul: 0.8,   // GROUND/HEAD-zone hits count slightly less than standing head shots
  headbuttMul: 1.1,     // HEADBUTT-limb hits: direct face-to-face contact, chips a touch more
  finisherMul: 1.5,     // finisher moves (via BANNON_GAMEFEEL.isFinisherMove, guarded) hit the face hardest
  /* --- secondary drivers (SMALL, CAPPED — the "build on top" part) ---
   * Sweat + time can NEVER strip paint on their own: combined they max out at
   * fatigueCap + timeCap = 0.15 wear — just past the 0.08 deadband, i.e. a faint
   * sweat smudge after a very long, gassed match, nothing more. A fighter who
   * never gets touched in the head keeps (visually) full paint. */
  fatigueCap: 0.10,     // max wear contribution from fatigue/sweat, ever
  fatigueFull: 240,     // fatigue-exposure seconds (1.0 = a full minute spent fully gassed) for the cap
  timeCap: 0.05,        // max wear contribution from match time alone, ever
  timeFull: 900,        // official match seconds (15 min) for the cap
  deadband: 0.08,       // wear below this shows NO visual change (no pop from the first jab)
  smudgeKeep: 0.04,     // fraction of paint that always survives (deepest crevice values)
  groundHeadMul: 0.8,   // GROUND/HEAD-zone hits count slightly less than standing head shots
  redrawMs: 250,        // min ms between canvas redraws per fighter
  redrawDw: 0.01,       // min wear delta that triggers a redraw
  paintFracMin: 0.15,   // face-zone fraction of paint-like pixels to call a GLB head "painted"
  maskW: 128, maskH: 64,// wear-mask resolution (8,192 px threshold loop per redraw — trivial)
  texCap: 512,          // max canvas width for worn textures (GLB maps can be 1024+; cap for mobile upload cost)
  smearPx: 2,           // sweat-run smear offset (px, at canvas scale) — paint streaks downward as it wears
  smearAlpha: 0.10      // smear pass alpha at full wear
};

/* ============================== small utilities ============================== */
function _clamp(v, lo, hi){ return v < lo ? lo : (v > hi ? hi : v); }
function _smooth(a, b, x){ var t = _clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
function _mulberry32(seed){ var a = seed >>> 0; return function(){ a |= 0; a = (a + 0x6D2B79F5) | 0;
  var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function _hashStr(s){ var h = 2166136261; for (var i = 0; i < s.length; i++){ h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
function _now(){ return (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now(); }

/* ============================== public registry ============================== */
/* Characters KNOWN to wear paint (verified in-engine; auto-detect covers the rest).
 * TOXIN = Sting (white/black paint, baked into the GLB head texture).
 * MAIME + alts = procedural facepaint via CHAR_FACEGEAR. Do NOT add roster keys
 * here without verifying them against the roster — unknown keys are harmless
 * (auto-detect still runs) but a wrong key forces palette separation on a bare
 * face. The customization engine owns the full paint registry long-term. */
var PAINTED = { TOXIN:1, MAIME:1, MAIME_JACKET:1, MAIME_CASUAL:1, MAIME_TATTERED:1 };
/* True separate paint layers, keyed by look key: { paint:<canvas|image>, base:<canvas|image> }.
 * The customization engine (2K26 CAS paint layer) registers these; when present
 * they REPLACE palette separation for that character. */
var PAINT_LAYERS = {};

function _lookKey(f){
  try{
    if (f._lookKey) return String(f._lookKey).toUpperCase();
    if (f.opts && f.opts.name) return String(f.opts.name).toUpperCase();
  }catch(e){}
  return '';
}

/* ============================== per-fighter state ============================== */
/* WeakMap keyed by fighter: startFight() builds FRESH Fighter objects every
 * match, so state dies with the old fighters — no leak, no stale wear. A mirror
 * on f._facepaint exists for console debugging only. */
var STATES = (typeof WeakMap !== 'undefined') ? new WeakMap() : null;
var STATE_FALLBACK = [];   // only if WeakMap is missing (never in practice)
function _state(f, create){
  if (!f) return null;
  var st = null;
  if (STATES){ st = STATES.get(f) || null; }
  else { for (var i = 0; i < STATE_FALLBACK.length; i++){ if (STATE_FALLBACK[i].f === f){ st = STATE_FALLBACK[i].s; break; } } }
  if (!st && create){
    st = { wear:0, contactWear:0, headHits:0, cumHeadDmg:0, fatigueExposure:0, matchT:0,
      discovered:false, hasPaint:false, kind:null, modelRef:null, procRef:null,
      headMesh:null, wornMat:null, origMat:null, origMap:null,
      paintCanvas:null, baseCanvas:null, wornCanvas:null, wornCtx:null, wornTexture:null,
      mask:null, maskCanvas:null, maskCtx:null, maskImg:null,
      skin:[202,162,126], paintFrac:0, lastWearDrawn:-1, lastRedrawAt:0,
      discoverAt:0, debugHold:false, debugWear:null, restored:true };
    if (STATES) STATES.set(f, st); else STATE_FALLBACK.push({ f:f, s:st });
    try{ f._facepaint = st; }catch(e){}
  }
  return st;
}
function _dropState(f){
  if (!f) return;
  try{ if (STATES) STATES.delete(f); }catch(e){}
  try{ if (f._facepaint) delete f._facepaint; }catch(e){}
}

/* ============================== wear mask ============================== */
/* Per-fighter seeded value noise + a zone bias. keep in [0,1]: paint survives
 * where keep > threshold(wear). Forehead/cheekbones (high-friction, most sweat)
 * wear FIRST (low keep); eye sockets, hairline and jawline edges hold out
 * (high keep) — that is the 2K read: paint goes patchy in the middle of the
 * face and hangs on in the crevices. Canvas coords follow the Maime mapping:
 * face centre u=0.5, forehead y/H ~0.24-0.34, eyes ~0.40-0.50, lips ~0.62. */
function _buildMask(seed){
  var W = TUNE.maskW, H = TUNE.maskH, data = new Uint8ClampedArray(W * H);
  var rnd = _mulberry32(seed || 1);
  /* coarse value-noise grid 16x8, bilinear-upsampled, + fine grain */
  var gw = 16, gh = 8, grid = [];
  for (var gy = 0; gy <= gh; gy++){ grid.push([]); for (var gx = 0; gx <= gw; gx++) grid[gy].push(rnd()); }
  for (var y = 0; y < H; y++){
    var v = y / (H - 1);                       // 0 = crown, 1 = chin/neck
    var fy = v * gh, y0 = Math.min(gh - 1, Math.floor(fy)), ty = fy - y0;
    for (var x = 0; x < W; x++){
      var u = x / (W - 1);                     // 0..1 across the face, 0.5 = centre
      var fx = u * gw, x0 = Math.min(gw - 1, Math.floor(fx)), tx = fx - x0;
      var n00 = grid[y0][x0], n10 = grid[y0][x0+1], n01 = grid[y0+1][x0], n11 = grid[y0+1][x0+1];
      var noise = (n00*(1-tx)+n10*tx)*(1-ty) + (n01*(1-tx)+n11*tx)*ty;
      noise = _clamp(noise * 0.82 + rnd() * 0.18, 0, 1);   // grain breaks up the blobs
      /* zone bias: centre-face wears first; edges / eye band / hairline last */
      var edge = _clamp((Math.abs(u - 0.5) - 0.10) / 0.22, 0, 1);   // 0 centre -> 1 at face-zone edge
      var eyeBand = Math.exp(-Math.pow((v - 0.45) / 0.09, 2));       // paint pools in the sockets
      var hairline = _smooth(0.22, 0.08, v);                          // crown/hairline holds paint
      var jaw = _smooth(0.78, 0.95, v);                               // jawline edge holds paint
      var zone = _clamp(0.12 + 0.45*edge + 0.38*eyeBand + 0.30*hairline + 0.22*jaw, 0, 1);
      var keep = _clamp(noise * 0.72 + zone * 0.28, 0, 1);
      data[y * W + x] = Math.round(keep * 255);
    }
  }
  return { w:W, h:H, data:data };
}
/* Threshold the mask at the current wear into an alpha image (soft ragged edge). */
function _thresholdMask(st, threshold){
  var m = st.mask, W = m.w, H = m.h, img = st.maskImg;
  if (!img){ img = st.maskImg = st.maskCtx.createImageData(W, H); }
  var d = img.data, src = m.data, soft = 0.06;
  for (var i = 0; i < W * H; i++){
    var keep = src[i] / 255;
    var a = _smooth(threshold - soft, threshold + soft, keep);   // 1 = paint stays, 0 = gone
    var o = i * 4;
    d[o] = 255; d[o+1] = 255; d[o+2] = 255; d[o+3] = Math.round(a * 255);
  }
  st.maskCtx.putImageData(img, 0, 0);
}

/* ============================== paint detection + base recovery ============================== */
/* Face zone in UV space (same convention as __maimePaintTex: painted zone =
 * front of the head, u 0.28-0.72). Detection + base recovery only run inside
 * this zone; the rest of the texture (neck, ears, back of head) is the skin
 * sample source and is never touched. */
var FACE_U0 = 0.28, FACE_U1 = 0.72, FACE_V0 = 0.12, FACE_V1 = 0.88;

function _isPaintPixel(r, g, b){
  var mx = Math.max(r, g, b), mn = Math.min(r, g, b), sat = mx - mn;
  if (sat < 42 && mn > 185) return true;    // white paint (Sting white; warm whites included)
  if (sat < 32 && mx < 64)  return true;    // black paint (Sting black around eyes/mouth)
  return false;
}
/* Sample skin tone from the texture's unpainted margins (neck / sides / back of
 * head). Median-of-samples so a stray hair or shadow pixel can't skew it. */
function _sampleSkin(img, w, h){
  var rs = [], gs = [], bs = [], d = img.data;
  var n = 0;
  for (var i = 0; i < 240; i++){
    var u = (i % 2 === 0) ? (0.02 + 0.08 * ((i * 37 % 100) / 100)) : (0.90 + 0.08 * ((i * 53 % 100) / 100));
    var v = 0.30 + 0.50 * ((i * 29 % 100) / 100);
    var x = Math.floor(u * w), y = Math.floor(v * h), o = (y * w + x) * 4;
    var r = d[o], g = d[o+1], b = d[o+2];
    if (r < 40 && g < 40 && b < 40) continue;                    // skip near-black (hair/shadow)
    if (d[o+3] < 200) continue;                                  // skip transparent texels
    rs.push(r); gs.push(g); bs.push(b); n++;
  }
  if (!n) return [202, 162, 126];
  function med(a){ a.sort(function(x, y){ return x - y; }); return a[Math.floor(a.length / 2)]; }
  return [med(rs), med(gs), med(bs)];
}
function _paintFraction(img, w, h){
  var d = img.data, x0 = Math.floor(FACE_U0 * w), x1 = Math.floor(FACE_U1 * w);
  var y0 = Math.floor(FACE_V0 * h), y1 = Math.floor(FACE_V1 * h);
  var paint = 0, total = 0;
  for (var y = y0; y < y1; y += 2){ for (var x = x0; x < x1; x += 2){
    var o = (y * w + x) * 4; total++;
    if (_isPaintPixel(d[o], d[o+1], d[o+2])) paint++;
  } }
  return total ? paint / total : 0;
}
/* Build the BASE (bare face): copy of the paint texture with paint-like pixels
 * inside the face zone replaced by sampled skin + slight variation, so the
 * revealed skin reads as skin, not flat colour. Everything else — eyes, brows,
 * lips, shading, ears, neck — is copied untouched. */
function _buildBase(paintImg, w, h, skin){
  var d = paintImg.data, base = new Uint8ClampedArray(d);
  var x0 = Math.floor(FACE_U0 * w), x1 = Math.floor(FACE_U1 * w);
  var y0 = Math.floor(FACE_V0 * h), y1 = Math.floor(FACE_V1 * h);
  var rnd = _mulberry32(1234);
  for (var y = y0; y < y1; y++){ for (var x = x0; x < x1; x++){
    var o = (y * w + x) * 4;
    if (_isPaintPixel(d[o], d[o+1], d[o+2])){
      var v = (rnd() - 0.5) * 14;   // +/-7 per channel: skin is not flat
      base[o]   = _clamp(skin[0] + v, 0, 255);
      base[o+1] = _clamp(skin[1] + v, 0, 255);
      base[o+2] = _clamp(skin[2] + v, 0, 255);
    }
  } }
  return base;
}

/* ============================== canvas setup ============================== */
/* Draw any image/canvas source into a fresh canvas, capped at texCap wide.
 * Returns { canvas, ctx, w, h, img } or null. A tainted source (CORS failure)
 * throws on getImageData — the caller treats that as "cannot wear this head". */
function _toCanvas(src){
  if (!src) return null;
  var sw = src.width || src.videoWidth || 0, sh = src.height || src.videoHeight || 0;
  if (!sw || !sh) return null;
  var scale = Math.min(1, TUNE.texCap / sw);
  var w = Math.max(2, Math.round(sw * scale)), h = Math.max(2, Math.round(sh * scale));
  var c = document.createElement('canvas'); c.width = w; c.height = h;
  var x = c.getContext('2d');
  x.drawImage(src, 0, 0, w, h);
  var img = x.getImageData(0, 0, w, h);   // throws if the source is tainted
  return { canvas:c, ctx:x, w:w, h:h, img:img };
}
function _canvasFromImageData(data, w, h){
  var c = document.createElement('canvas'); c.width = w; c.height = h;
  var x = c.getContext('2d');
  var img = x.createImageData(w, h); img.data.set(data); x.putImageData(img, 0, 0);
  return { canvas:c, ctx:x };
}

/* Set up the worn-texture pipeline for one fighter from a source image (the
 * head texture). origMap is the material's current map (for encoding/flipY).
 * Returns true if this head carries paint and the pipeline is live. */
function _setupFromImage(f, st, srcImg, origMap){
  var key = _lookKey(f);
  var layer = PAINT_LAYERS[key] || null;
  var pc;
  try{ pc = _toCanvas(srcImg); }catch(e){ return false; }   // tainted source: cannot read pixels
  if (!pc) return false;
  var frac = _paintFraction(pc.img, pc.w, pc.h);
  var forced = !!PAINTED[key];
  if (!layer && frac < TUNE.paintFracMin && !forced) return false;   // bare face: not our business
  var baseData, skin = _sampleSkin(pc.img, pc.w, pc.h);
  if (layer && layer.base){
    /* True separate paint layer (customization engine): base comes from the layer. */
    try{
      var bc = _toCanvas(layer.base);
      if (bc && bc.w === pc.w && bc.h === pc.h) baseData = bc.img.data;
    }catch(e){ baseData = null; }
    if (layer.paint){ try{ var lc = _toCanvas(layer.paint); if (lc && lc.w === pc.w && lc.h === pc.h) pc = lc; }catch(e){} }
  }
  if (!baseData) baseData = _buildBase(pc.img, pc.w, pc.h, skin);
  var bc2 = _canvasFromImageData(baseData, pc.w, pc.h);
  st.paintCanvas = pc.canvas; st.baseCanvas = bc2.canvas;
  st.skin = skin; st.paintFrac = frac;
  st.wornCanvas = document.createElement('canvas');
  st.wornCanvas.width = pc.w; st.wornCanvas.height = pc.h;
  st.wornCtx = st.wornCanvas.getContext('2d');
  st._scratch = null; st._scratchCtx = null;   // rebuilt lazily at the new size on first redraw
  st.mask = _buildMask(_hashStr(key || 'FIGHTER') ^ 0x9e3779b9);
  st.maskCanvas = document.createElement('canvas');
  st.maskCanvas.width = st.mask.w; st.maskCanvas.height = st.mask.h;
  st.maskCtx = st.maskCanvas.getContext('2d');
  st.maskImg = null;
  /* The worn texture MUST match the original map's sampling or the face flips /
   * shifts: glTF textures ship flipY=false, CanvasTexture defaults flipY=true. */
  var tex = new THREE.CanvasTexture(st.wornCanvas);
  if (origMap){
    try{
      tex.flipY = origMap.flipY;
      tex.encoding = origMap.encoding;
      tex.wrapS = origMap.wrapS; tex.wrapT = origMap.wrapT;
      tex.anisotropy = Math.min(origMap.anisotropy || 1, 4);
      if (origMap.minFilter) tex.minFilter = origMap.minFilter;
      if (origMap.magFilter) tex.magFilter = origMap.magFilter;
    }catch(e){}
  }
  st.wornTexture = tex;
  st.hasPaint = true; st.restored = false; st.lastWearDrawn = -1;
  _redraw(f, st, true);
  return true;
}

/* ============================== the composite ============================== */
/* worn = BASE + PAINT masked by the wear threshold + faint downward smear.
 * Threshold is remapped so the top smudgeKeep of mask values ALWAYS survives:
 * at full wear the face is bare except paint traces in the deepest crevices. */
function _redraw(f, st, force){
  if (!st || !st.hasPaint || !st.wornCtx) return;
  var now = _now();
  if (!force && (now - st.lastRedrawAt < TUNE.redrawMs)) return;
  if (!force && Math.abs(st.wear - st.lastWearDrawn) < TUNE.redrawDw) return;
  var vWear = _clamp((st.wear - TUNE.deadband) / (1 - TUNE.deadband), 0, 1);
  var threshold = vWear * (1 - TUNE.smudgeKeep);
  _thresholdMask(st, threshold);
  var x = st.wornCtx, w = st.wornCanvas.width, h = st.wornCanvas.height;
  x.globalCompositeOperation = 'source-over';
  x.globalAlpha = 1;
  x.drawImage(st.baseCanvas, 0, 0);
  /* Paint through the thresholded mask: draw paint to a scratch canvas, punch
   * the mask into its alpha with destination-in, then lay it over the base. */
  if (!st._scratch){
    st._scratch = document.createElement('canvas');
    st._scratch.width = w; st._scratch.height = h;
    st._scratchCtx = st._scratch.getContext('2d');
  }
  var sx = st._scratchCtx;
  sx.globalCompositeOperation = 'source-over'; sx.globalAlpha = 1;
  sx.clearRect(0, 0, w, h);
  sx.drawImage(st.paintCanvas, 0, 0);
  sx.globalCompositeOperation = 'destination-in';
  sx.drawImage(st.maskCanvas, 0, 0, w, h);
  x.drawImage(st._scratch, 0, 0);
  /* Sweat-run smear: the surviving paint streaks downward as it wears. */
  if (vWear > 0.05){
    x.globalAlpha = TUNE.smearAlpha * vWear;
    x.drawImage(st._scratch, 0, TUNE.smearPx);
    x.globalAlpha = 1;
  }
  if (st.wornTexture) st.wornTexture.needsUpdate = true;   // texture upload only — never material.needsUpdate
  st.lastWearDrawn = st.wear; st.lastRedrawAt = now;
}

/* Restore full paint (kill switch / match reset): redraw at wear 0, or swap
 * the ORIGINAL material/map back in when tearing the pipeline down. */
function _restoreFull(f, st){
  if (!st || !st.hasPaint) return;
  st.wear = 0; st.lastWearDrawn = -1;
  _redraw(f, st, true);
  st.restored = true;
}
function _teardown(f, st){
  if (!st) return;
  try{
    if (st.kind === 'glb' && st.headMesh && st.origMat && st.headMesh.material === st.wornMat){
      st.headMesh.material = st.origMat;
    }
    if (st.kind === 'procedural' && f._paintMat && st.origMap && f._paintMat.map === st.wornTexture){
      f._paintMat.map = st.origMap;
    }
    if (st.wornMat && st.wornMat.dispose) st.wornMat.dispose();
    if (st.wornTexture && st.wornTexture.dispose) st.wornTexture.dispose();
  }catch(e){}
  st.hasPaint = false; st.kind = null; st.headMesh = null;
  st.wornMat = null; st.origMat = null; st.origMap = null; st.wornTexture = null;
  st._scratch = null; st._scratchCtx = null;   // rebuilt at the next setup (sizes may differ)
  st.discovered = false; st.restored = true;
}

/* ============================== discovery ============================== */
/* Runs lazily on the update tick: GLB binds are async and dressFighter runs at
 * startFight, both after this module installs. Discovery runs ONCE per model
 * bind (modelRef) and caches negative results, so a bare-faced fighter costs
 * one flag check per tick afterwards. Throttled to one attempt per 500 ms
 * while a model is still loading. */
function _discover(f, st){
  if (!f || !st) return;
  var now = _now();
  if (now - st.discoverAt < 500) return;
  st.discoverAt = now;
  var model = f.model || null;
  var procRef = (f.seg && f.seg.head && f._paintMat) ? f._paintMat : null;
  /* --- GLB path first when a model is bound: the procedural body is HIDDEN
   * under a bound GLB (setProcVisible(false) on bind), so the GLB head is the
   * one the player sees. Wearing the hidden shell's paint instead would be
   * invisible work. --- */
  if (model){
    if (st.modelRef === model && st.discovered) return;
    if (st.hasPaint) _teardown(f, st);   // switching paths (or re-doing this one)
    st.modelRef = model; st.procRef = null;
    try{
      var headMesh = _findHeadMesh(f, model);
      if (!headMesh){ st.discovered = true; st.hasPaint = false; return; }   // no isolable head — see design doc
      var mat = headMesh.material;
      if (!mat || Array.isArray(mat) || !mat.map || !mat.map.image){
        st.discovered = true; st.hasPaint = false; return;
      }
      st.origMat = mat; st.origMap = mat.map;
      if (_setupFromImage(f, st, mat.map.image, mat.map)){
        /* Clone the material; NEVER mutate the shared original (parse-cache +
         * SkeletonUtils clones share materials — mutating would poison every
         * future bind of this model). The clone keeps every other property. */
        var worn = mat.clone();
        worn.map = st.wornTexture;
        st.wornMat = worn; st.headMesh = headMesh; st.kind = 'glb';
        headMesh.material = worn;
        st.discovered = true;
        if (window.BANNON_FACEPAINT && window.BANNON_FACEPAINT.debug)
          console.log('[facepaint] GLB paint live for ' + _lookKey(f) + ' on mesh "' + (headMesh.name || '?') + '" (paint frac ' + st.paintFrac.toFixed(2) + ')');
        return;
      }
      st.discovered = true; st.hasPaint = false;   // bare face (or tainted texture) — leave alone
    }catch(e){ st.discovered = true; st.hasPaint = false; }
    return;
  }
  /* --- PROCEDURAL path: no model bound, so the proc body is visible and
   * dressFighter's paint shell (if any) is the face the player sees. --- */
  if (procRef && procRef.map && procRef.map.image){
    if (st.procRef === procRef && st.discovered) return;
    if (st.hasPaint && st.kind !== 'procedural') _teardown(f, st);
    st.procRef = procRef; st.modelRef = null;
    try{
      st.origMap = procRef.map;
      if (_setupFromImage(f, st, procRef.map.image, procRef.map)){
        st.kind = 'procedural';
        procRef.map = st.wornTexture;   // _paintMat is ALREADY a per-fighter clone — safe to retarget
        st.discovered = true;
        if (window.BANNON_FACEPAINT && window.BANNON_FACEPAINT.debug)
          console.log('[facepaint] procedural paint live for ' + _lookKey(f) + ' (paint frac ' + st.paintFrac.toFixed(2) + ')');
        return;
      }
    }catch(e){}
    st.discovered = true; st.hasPaint = false;   // paint shell present but unreadable — leave alone
    return;
  }
  st.discovered = false;   // nothing to discover yet (model still loading, no proc paint) — retry later
}

/* Find the head mesh of a bound GLB model. Scoring, best wins:
 *   +10  name matches head|face|skull (and not hair/hat/mask/eye/brow/mouth)
 *   +5..0 proximity of the mesh centre to the head bone's world position
 *   +2   highest textured mesh centre (heads are on top)
 * A mesh needs score >= 8 to qualify — a lone whole-body mesh (no separate
 * head) must NOT qualify, or wear would smear the entire body texture.
 * Requires the mesh to carry its own map; untextured head meshes can't wear. */
function _findHeadMesh(f, model){
  var headPos = null;
  try{
    var bones = (model.userData && model.userData.boneByName) || null;
    if (bones){
      var hb = null;
      for (var k in bones){
        var lk = String(k).toLowerCase();
        if (lk === 'head' || lk === 'mixamorighead' || lk === 'rig_head' || lk.indexOf('head') !== -1){
          if (!/forehead|headgear/.test(lk)){ hb = bones[k]; break; }
        }
      }
      if (hb && hb.getWorldPosition){
        headPos = hb.getWorldPosition(new THREE.Vector3());
      }
    }
  }catch(e){ headPos = null; }
  var best = null, bestScore = 0;
  var tmpV = new THREE.Vector3();
  try{
    model.traverse(function(o){
      if (!o.isMesh || !o.geometry) return;
      var m = o.material;
      if (!m || Array.isArray(m) || !m.map || !m.map.image) return;
      var name = String(o.name || '');
      var lname = name.toLowerCase();
      if (/hair|hat|mask|eye|brow|mouth|teeth|tongue|earring|glasses/.test(lname)) return;
      var score = 0;
      if (/head|face|skull/.test(lname)) score += 10;
      try{
        if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
        var c = o.geometry.boundingBox.getCenter(new THREE.Vector3());
        o.localToWorld(c);
        if (headPos){
          var d = c.distanceTo(headPos);
          score += _clamp(5 - d * 8, 0, 5);   // within ~0.6 m of the head bone scores
        }
        tmpV.copy(c);   // highest-mesh bonus is relative; approximate via world Y vs model height
        if (model.userData && model.userData.minY != null){
          var relY = (c.y - (model.position.y || 0)) / 1.78;
          if (relY > 0.78) score += 2;
        }
      }catch(e2){}
      if (score > bestScore){ bestScore = score; best = o; }
    });
  }catch(e){ return null; }
  return (bestScore >= 8) ? best : null;
}

/* ============================== wear model ============================== */
/* CONTACT-DRIVEN (v2.0.0, Mars's ruling 2026-11-21 ~18:59): wear comes from
 * discrete head/face contact events, each adding an increment scaled by the
 * hit's severity. Fatigue/sweat + match time are SMALL CAPPED secondaries.
 *
 *   wear = contactWear + fatigueCap * (fatigueExposure / fatigueFull)
 *                       + timeCap    * (matchT / timeFull), clamped 0..1,
 *   monotonic within a match (paint never regrows — 2K never restores it
 *   mid-match either; the no-paint look is a separate attire).
 *
 *   contactWear = SUM over head hits of (hitBase + hitSev * severity) * zoneMul [* finisherMul]
 *     severity = clamp(move.power / sevPowerRef, 0, 1), falling back to
 *                clamp(rawDmg / sevDmgRef, 0, 1) when the move has no power.
 *                move.power is the severity signal because it is the move's
 *                intrinsic stat — it does not move when the player retunes
 *                DMG_SCALE or FIGHT_LEN, while raw dmg does.
 *     zoneMul  = highMul (standing HIGH), groundHeadMul (GROUND/HEAD-zone),
 *                headbuttMul (HEADBUTT-limb).
 *
 * Pacing (defaults; retune TUNE.* if live play disagrees):
 *   a normal head strike (power ~55) adds ~0.03 + 0.05*0.55 ≈ 0.058 wear.
 *   The first chips show after the 2nd head shot (deadband 0.08); ~10 clean
 *   head shots ≈ 0.58; a sustained head beating strips most of it by late
 *   match, as in 2K ("mostly smeared off by the end of a match"). A finisher
 *   to the head (power 100+, x1.5) adds ~0.12 in one shot.
 *   A fighter who never gets touched in the head tops out at 0.15 wear
 *   (fatigueCap + timeCap) — a faint sweat smudge, never a strip.
 *
 * cumHeadDmg is KEPT as a calibration record only (it no longer drives wear).
 * NOTE on the v1 normalizer: v1's headDmgFull=150 was miscalibrated — the wrap
 * sees RAW damage (pre-FIGHT_LEN division), and one clean head strike is
 * ~160-230 raw at DMG_SCALE 8, so 150 raw was ONE head shot, not 8-12. The
 * per-hit model has no such trap: it counts CONTACTS, not damage points. */
/* Wear increment for one head/face contact. dmg = raw damage as the wrap sees
 * it (pre-FIGHT_LEN); mv = the move object (may be {}); zoneMul from the hit
 * zone. Returns a wear increment in [0, ~0.12] at default tuning. */
function _contactIncrement(dmg, mv, zoneMul){
  var sev;
  if (mv && typeof mv.power === 'number' && mv.power > 0)
    sev = _clamp(mv.power / TUNE.sevPowerRef, 0, 1);
  else
    sev = _clamp((+dmg || 0) / TUNE.sevDmgRef, 0, 1);
  var inc = (TUNE.hitBase + TUNE.hitSev * sev) * zoneMul;
  /* Finisher moves hit the face hardest (2K: finishers are the big
   * paint-strippers). isFinisherMove is a real engine API (BANNON_GAMEFEEL,
   * defined ~line 67672 of the src); guarded — absent means no bonus. */
  try{
    if (mv && window.BANNON_GAMEFEEL && typeof window.BANNON_GAMEFEEL.isFinisherMove === 'function'
        && window.BANNON_GAMEFEEL.isFinisherMove(mv)) inc *= TUNE.finisherMul;
  }catch(e){}
  return inc;
}
/* Apply one head/face contact to a fighter's state: accumulate the increment,
 * count the hit, recompute wear, redraw (throttled). Called by the
 * applyDamage wrap AND by the simulateHit debug API — one code path. */
function _applyContact(f, st, dmg, mv, zoneMul){
  if (!st) return 0;
  var inc = _contactIncrement(dmg, mv, zoneMul);
  st.contactWear = _clamp(st.contactWear + inc, 0, 1);
  st.headHits += 1;
  st.cumHeadDmg += (+dmg || 0) * zoneMul;   // calibration record only
  var w = _computeWear(st);
  if (w !== st.wear){
    st.wear = w; st.restored = false;
    if (st.hasPaint) _redraw(f, st, false);
  }
  if (window.BANNON_FACEPAINT && window.BANNON_FACEPAINT.debug)
    console.log('[facepaint] head contact on ' + _lookKey(f) + ': +' + inc.toFixed(3) + ' wear (hits ' + st.headHits + ', wear ' + st.wear.toFixed(3) + ')');
  return inc;
}
function _computeWear(st){
  var fat = _clamp(st.fatigueExposure / TUNE.fatigueFull, 0, 1) * TUNE.fatigueCap;
  var tim = _clamp(st.matchT / TUNE.timeFull, 0, 1) * TUNE.timeCap;
  var w = st.contactWear + fat + tim;
  return _clamp(Math.max(w, st.wear), 0, 1);   // monotonic: paint never regrows mid-match
}
function _matchLive(){
  try{
    if (typeof gameState !== 'undefined' && gameState !== 'fight') return false;
    if (window.__officialMatch === false) return false;   // bell-gated: entrances / ramp brawls don't count
    return true;
  }catch(e){ return false; }
}
function _tick(f, dt){
  if (!f || !dt || dt <= 0) return;
  var api = window.BANNON_FACEPAINT;
  var st = _state(f, true);
  if (!st) return;
  /* Discovery (cheap after the first pass: one flag check per tick). */
  if (!st.discovered || st.modelRef !== (f.model || null)) _discover(f, st);
  /* Kill switch: restore full paint once, then idle. While disabled NOTHING
   * accumulates (the damage wrap skips contact too) — re-enabling mid-match
   * resumes from the wear at the moment it was switched off. */
  if (api && api.enabled === false){
    if (st.hasPaint && !st.restored) _restoreFull(f, st);
    return;
  }
  if (st.debugHold && st.debugWear != null){
    if (st.wear !== st.debugWear){ st.wear = st.debugWear; _redraw(f, st, true); }
    return;
  }
  if (!_matchLive()) return;
  /* SECONDARY drivers (capped — they can never strip paint on their own):
   * official match time + fatigue exposure (sweat). The PRIMARY driver is
   * head contact, applied in the applyDamage wrap via _applyContact. */
  st.matchT += dt;
  /* Fatigue driver: exposure = time spent gassed. Stamina regenerates, so the
   * INSTANT value flickers — the exposure integral is what sweat remembers.
   * NOTE: uses maxStamina, not the /100 hardcode the sweat code uses. */
  try{
    var maxS = f.maxStamina || 100;
    var s01 = _clamp((f.stamina != null ? f.stamina : maxS) / maxS, 0, 1);
    st.fatigueExposure += dt * (1 - s01);
  }catch(e){}
  var w = _computeWear(st);
  if (w !== st.wear){
    st.wear = w; st.restored = false;
    if (st.hasPaint) _redraw(f, st, false);
  }
  /* Re-assert our maps: dressFighter re-runs on attire changes and resets
   * _paintMat.map to the shared texture; rebinds swap materials. Cheap ref
   * checks, no work when nothing changed. */
  try{
    if (st.kind === 'procedural' && st.hasPaint && f._paintMat && f._paintMat.map !== st.wornTexture){
      f._paintMat.map = st.wornTexture;
      if (st.wornTexture) st.wornTexture.needsUpdate = true;
    }
    if (st.kind === 'glb' && st.hasPaint && st.headMesh && st.headMesh.material !== st.wornMat){
      if (st.headMesh.material === st.origMat) st.headMesh.material = st.wornMat;
      else _discover(f, st);   // something else replaced the material — re-discover
    }
  }catch(e){}
}

/* ============================== hooks ============================== */
/* applyDamage wrap (brick-118 pattern): CONTACT-DRIVEN wear. Each head/face
 * hit adds a per-hit increment via _applyContact — scaled by the hit's
 * severity (move.power) and the hit zone. Verified signature (engine line
 * 12420): applyDamage(opp, dmg, attacker, move, forceDown); the wrap sees RAW
 * dmg (the core divides by FIGHT_LEN inside). move.height is HIGH/MID/LOW/
 * GROUND; GROUND hits carry move._groundZone ('HEAD'/'FEET'/chest); headbutts
 * arrive as move.limb === 'HEADBUTT' with NO height at all (engine line
 * 55357) — that is why the limb check matters.
 *   Head contact = HIGH height, OR GROUND with _groundZone 'HEAD', OR a limb
 *   containing 'HEAD' (headbutts, headlocks — direct face contact).
 *   Body damage contributes NOTHING: a fighter worked over in the ribs keeps
 *   full paint, as in 2K (the driver is the face being pummeled, not HP lost).
 * Two guards, both mirroring the core:
 *   - the core early-returns on invulnerability (line ~12428: opp.invuln > 0
 *     and not down and not forced down) — a hit the core ignores never landed,
 *     so it chips no paint. We mirror that check so the wrap can't count
 *     phantom contacts.
 *   - contact only counts in the fight state (gameState 'fight'): entrances
 *     can't chip paint. (Deliberately NOT bell-gated on __officialMatch — a
 *     head shot that lands in the ring is contact, bell or no bell; the
 *     time/fatigue secondaries keep the full bell gate in _tick.) */
function _installDamageHook(){
  try{
    if (typeof window.applyDamage !== 'function') return false;
    if (window.applyDamage._facepaint) return true;
    var orig = window.applyDamage;
    var wrapped = function(opp, dmg, attacker, move, forceDown){
      try{
        if (opp && dmg > 0){
          var mv = move || {};
          var zoneMul = 0;
          if (mv.height === 'HIGH') zoneMul = TUNE.highMul;
          else if (mv.height === 'GROUND' && mv._groundZone === 'HEAD') zoneMul = TUNE.groundHeadMul;
          else if (mv.limb && String(mv.limb).indexOf('HEAD') !== -1)
            zoneMul = (String(mv.limb) === 'HEADBUTT') ? TUNE.headbuttMul : TUNE.highMul;
          if (zoneMul > 0){
            /* Mirror the core's invulnerability early-return (engine ~12428):
             * a hit the core ignores never landed. */
            var blocked = false;
            try{
              if ((opp.invuln || 0) > 0 && !forceDown){
                var down = (typeof opp.isDown === 'function') ? opp.isDown() : false;
                if (!down) blocked = true;
              }
            }catch(e2){}
            var inFight = true;
            try{ if (typeof gameState !== 'undefined' && gameState !== 'fight') inFight = false; }catch(e3){}
            if (!blocked && inFight){
              var api = window.BANNON_FACEPAINT;
              if (!api || api.enabled !== false){   // kill switch: hooks idle, no accumulation
                var st = _state(opp, true);
                if (st) _applyContact(opp, st, dmg, mv, zoneMul);
              }
            }
          }
        }
      }catch(e){}
      return orig.apply(this, arguments);
    };
    wrapped._facepaint = true;
    window.applyDamage = wrapped;
    return true;
  }catch(e){ return false; }
}
/* Fighter.prototype.update wrap (same pattern as the bricks at ~22302/~24420):
 * dt per fighter per frame — the time + fatigue drivers live here. */
function _installUpdateHook(){
  try{
    if (typeof Fighter === 'undefined' || !Fighter.prototype.update) return false;
    if (Fighter.prototype.update._facepaint) return true;
    var orig = Fighter.prototype.update;
    var wrapped = function(dt){
      var r = orig.apply(this, arguments);
      try{ _tick(this, dt); }catch(e){}
      return r;
    };
    wrapped._facepaint = true;
    Fighter.prototype.update = wrapped;
    return true;
  }catch(e){ return false; }
}
/* startFight wrap (same pattern as the bricks at ~49591/~49763): the reset
 * point. New matches build fresh Fighter objects, so state resets itself —
 * this wrap restores original materials on the outgoing fighters (so no worn
 * clone outlives its match) and drops their state. */
function _installStartHook(){
  try{
    if (typeof window.startFight !== 'function') return false;
    if (window.startFight._facepaint) return true;
    var orig = window.startFight;
    var wrapped = function(){
      try{
        if (typeof fighters !== 'undefined' && fighters){
          for (var i = 0; i < fighters.length; i++){
            var f = fighters[i]; if (!f) continue;
            var st = _state(f, false);
            if (st) _teardown(f, st);
            _dropState(f);
          }
        }
      }catch(e){}
      return orig.apply(this, arguments);
    };
    wrapped._facepaint = true;
    window.startFight = wrapped;
    return true;
  }catch(e){ return false; }
}

/* ============================== public API ============================== */
window.BANNON_FACEPAINT = {
  enabled: true,
  version: '2.0.0',
  debug: false,
  tune: TUNE,
  painted: PAINTED,
  /* Current wear 0..1 for a fighter (0 = full paint). */
  wearOf: function(f){ var st = f ? _state(f, false) : null; return st ? st.wear : 0; },
  /* Debug/verification: pin a fighter's wear (0..1) for posed renders.
   * setWear(f, null) releases the hold. Hold survives ticks until released. */
  setWear: function(f, v){
    var st = f ? _state(f, true) : null; if (!st) return;
    if (v == null){ st.debugHold = false; st.debugWear = null; return; }
    st.debugHold = true; st.debugWear = _clamp(+v || 0, 0, 1);
    st.wear = st.debugWear; st.restored = false;
    if (!st.discovered) _discover(f, st);
    if (st.hasPaint) _redraw(f, st, true);
  },
  resetFighter: function(f){
    var st = f ? _state(f, false) : null; if (!st) return;
    st.wear = 0; st.contactWear = 0; st.headHits = 0; st.cumHeadDmg = 0;
    st.fatigueExposure = 0; st.matchT = 0;
    st.debugHold = false; st.debugWear = null;
    _restoreFull(f, st);
  },
  restore: function(f){
    var st = f ? _state(f, false) : null; if (!st) return;
    _teardown(f, st);
  },
  registerPainted: function(key){ if (key) PAINTED[String(key).toUpperCase()] = 1; },
  /* True separate paint layer for one look key (customization engine):
   * registerPaintLayer('TOXIN', paintCanvasOrImage, baseCanvasOrImage). */
  registerPaintLayer: function(key, paint, base){
    if (!key || !paint || !base) return;
    PAINT_LAYERS[String(key).toUpperCase()] = { paint:paint, base:base };
  },
  /* Debug/calibration: simulate ONE head/face contact on a fighter WITHOUT
   * going through applyDamage (no hp loss, no combo, no announcements).
   * simulateHit(f, 180, { power:55, height:'HIGH' }) — same increment math as
   * a real hit. dmg = raw damage (used only for severity fallback when the
   * move has no power); move = { power, height, limb, _groundZone }.
   * Returns the wear increment added. */
  simulateHit: function(f, dmg, move){
    var st = f ? _state(f, true) : null; if (!st) return 0;
    var mv = move || {};
    var zoneMul = 0;
    if (mv.height === 'HIGH') zoneMul = TUNE.highMul;
    else if (mv.height === 'GROUND' && mv._groundZone === 'HEAD') zoneMul = TUNE.groundHeadMul;
    else if (mv.limb && String(mv.limb).indexOf('HEAD') !== -1)
      zoneMul = (String(mv.limb) === 'HEADBUTT') ? TUNE.headbuttMul : TUNE.highMul;
    else zoneMul = TUNE.highMul;   // simulateHit defaults to a standing head shot
    if (!st.discovered) _discover(f, st);
    return _applyContact(f, st, dmg || 0, mv, zoneMul);
  },
  stateOf: function(f){ return f ? _state(f, false) : null; },
  /* Force re-discovery (e.g. after a mid-match attire/model swap). */
  rediscover: function(f){
    var st = f ? _state(f, false) : null; if (!st) return;
    _teardown(f, st); st.discovered = false; st.modelRef = null; st.procRef = null; st.discoverAt = 0;
    _discover(f, st);
  }
};

_installDamageHook();
_installUpdateHook();
_installStartHook();
try{ console.log('%c[BANNON · FACEPAINT v2] contact-driven paint wear online — kill switch: BANNON_FACEPAINT.enabled=false', 'color:#ff88cc;font-weight:bold;background:#14060f;padding:3px 8px'); }catch(e){}
})();
