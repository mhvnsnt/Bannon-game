#!/usr/bin/env python3
"""PERF RANKED 1-4, part 2: GFX shim, crowd LOD, arena stem/materials/merge.
Run after apply_perf_ranked.py. Anchors asserted."""
import pathlib, re
ROOT = pathlib.Path(__file__).resolve().parents[2]
SRC = ROOT / 'BANNON_v150.src.html'
s = SRC.read_text()

def rep(old, new, n=1):
    global s
    c = s.count(old)
    assert c == n, f'anchor count {c} != {n}: {old[:110]!r}'
    s = s.replace(old, new)

# ---------------------------------------------------------------- (1) BANNON_GFX -> delegating shim
start = s.index("/* ============================================================================================\n   BANNON_GFX")
end = s.index("   BANNON_PREWARM")
# back up to the <script> opening the PREWARM block
end = s.rindex("<script>", start, end)
shim = """/* ============================================================================================
   BANNON_GFX — DELEGATING SHIM (PERF RANKED #1, 2026-12-17). This used to be a
   second quality system (LOW/MED/HIGH in localStorage) fighting BANNON_PERF
   (FULL..POTATO): it hid lights, folded ambient to its own cap, set pixel
   ratio and shadowMap.enabled on its own watch/buildArena wraps, and
   re-applied over the tier owner every 4 s. Measured at a POTATO pin it sat
   at MED: pr 1.0 (owner: 0.75), shadows on (owner: off), 6 costly lights
   visible (owner: 2). Two owners deciding quality is why the tier never held.
   Now BANNON_PERF is the single owner; this API only translates its old
   LOW/MED/HIGH names onto owner tiers and reports owner state. It writes
   no light, pixel-ratio, shadow or ambient value of its own.
   ============================================================================================ */
(function(){
  'use strict';
  var MAP = { LOW:3, MED:2, HIGH:0 };            // old name -> owner tier id
  var BACK = { FULL:'HIGH', HIGH:'HIGH', MEDIUM:'MED', LOW:'LOW', POTATO:'LOW' };
  function owner(){ return (window.BANNON_PERF && window.BANNON_PERF.setTier) ? window.BANNON_PERF : null; }
  function curName(){ var P = owner(); return P ? (BACK[P.tier()] || 'MED') : 'MED'; }
  function sceneOf(){ try{ return (typeof scene !== 'undefined' && scene) ? scene : null; }catch(e){ return null; } }
  function rendererOf(){ try{ return (typeof renderer !== 'undefined' && renderer) ? renderer : null; }catch(e){ return null; } }
  function set(t){
    t = String(t || '').toUpperCase();
    if (!(t in MAP)) return false;
    var P = owner(); if (!P) return false;
    P.setTier(MAP[t]);
    console.log('%c[BANNON_GFX] ' + t + ' -> owner tier ' + P.tier() + ' (single quality owner)','color:#7CFC00');
    return true;
  }
  window.BANNON_GFX = {
    TIERS: { LOW:{ ownerTier:'LOW' }, MED:{ ownerTier:'MEDIUM' }, HIGH:{ ownerTier:'FULL' } },
    get tier(){ return curName(); },
    set: set,
    apply: function(){ var P = owner(); if (!P) return false; P.setTier(P.tier()); return true; },
    auto: function(){ var P = owner(); if (!P) return false; P.setTier(P.openingTier()); return true; },
    detected: function(){ var P = owner(); return P ? (BACK[['FULL','HIGH','MEDIUM','LOW','POTATO'][P.openingTier()]] || 'MED') : 'MED'; },
    restore: function(){ var P = owner(); if (P) P.setTier(0); },
    stats: function(){
      var S = sceneOf(), all = 0, vis = 0, costly = 0, shadow = 0, dark = 0;
      if (S) S.traverse(function(n){
        if (!n.isLight) return;
        all++;
        if (!(n.intensity > 0)) dark++;
        if (n.visible){ vis++;
          if (n.type !== 'AmbientLight' && n.type !== 'HemisphereLight') costly++;
          if (n.castShadow) shadow++; }
      });
      var R = rendererOf(), Q = window.BANNON_QUALITY || {};
      return { tier: curName(), ownerTier: Q.tier || null, budget: (Q.maxLights != null ? Q.maxLights : null),
               lightsInScene: all, visible: vis, costlyVisible: costly, shadowCasters: shadow,
               folded: dark, pixelRatio: R ? R.getPixelRatio() : null,
               devicePixelRatio: window.devicePixelRatio || 1 };
    }
  };
  console.log('%c[BANNON_GFX] shim armed — quality owned by BANNON_PERF, tier ' + curName(),'color:#7CFC00');
})();
</script>

"""
s = s[:start] + shim + s[end:]
# PREWARM header referenced the old GFX behaviour
rep("   BANNON_GFX above cut per-pixel shader cost. But raw frame rate measured in this harness comes",
    "   The tier owner above cut per-pixel shader cost. But raw frame rate measured in this harness comes")

# ---------------------------------------------------------------- (1)+(3) crowd brick
rep("""var QUALITY = {
  low:    { cell: 1.20, cap: 1500 },
  medium: { cell: 0.70, cap: 3000 },
  high:   { cell: 0.45, cap: 9000 }
};""",
    """var QUALITY = {
  potato: { cell: 1.50, cap: 900 },
  low:    { cell: 1.20, cap: 1500 },
  medium: { cell: 0.70, cap: 3000 },
  high:   { cell: 0.45, cap: 9000 }
};
var QUALITY_RANK = { potato:0, low:1, medium:2, high:3 };""")
rep("""var REAL_QUALITY = { low: { cap: 800 }, medium: { cap: 1500 }, high: { cap: 3000 } };""",
    """var REAL_QUALITY = { potato: { cap: 550 }, low: { cap: 800 }, medium: { cap: 1500 }, high: { cap: 3000 } };""")
# initial quality: owner, not device test. Requested vs effective.
rep("""// Default quality follows the DEVICE: a touch phone gets 'low' (1,500 fans) — the frame budget on a
// phone GPU is ~150k triangles for the whole scene, and this crowd alone was 680k at 'medium'.
// Desktop keeps 'medium'. setQuality() still overrides either way.
var quality = (function(){
  try{ if (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) return 'low'; }catch(e){}
  try{ if ((navigator.maxTouchPoints || 0) > 0 && /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent || '')) return 'low'; }catch(e){}
  return 'medium';
})();""",
    """// PERF RANKED #1+#3 (2026-12-17): crowd quality is decided by the single
// tier owner (BANNON_PERF -> window.BANNON_QUALITY), not a device test here.
// This brick used to build 'medium' (1,500 fans / 235k tris measured) on any
// non-coarse-pointer UA even at a POTATO tier pin. requestedQuality is what
// content asked for (show defs, setQuality); effective `quality` is capped
// by the owner tier: FULL/HIGH cap high, MEDIUM medium (normal tier
// unchanged), LOW low, POTATO potato (550 real fans + LOD bias + slower
// update). setQuality() records a request; it cannot outvote the owner.
var requestedQuality = 'medium';
function ownerCrowdCap(){
  try{ var q = window.BANNON_QUALITY; if (q && QUALITY[q.crowdQuality]) return q.crowdQuality; }catch(e){}
  return 'medium';
}
function effectiveQuality(){
  var cap = ownerCrowdCap();
  return (QUALITY_RANK[requestedQuality] <= QUALITY_RANK[cap]) ? requestedQuality : cap;
}
var quality = effectiveQuality();
var lodBias = 0, updateEvery = 1;
function readOwnerCrowd(){
  try{ var q = window.BANNON_QUALITY;
    if (q){ lodBias = q.crowdLodBias || 0; updateEvery = Math.max(1, q.crowdUpdateEvery || 1); } }catch(e){}
}
readOwnerCrowd();""")
# LOD bias in tierForSeat
rep("""  var t = lodForDistance(d);""",
    """  var t = lodForDistance(d) + (lodBias || 0); // owner tier LOD bias (LOW/POTATO: one tier coarser)""")
# builtKey includes bias so a bias change rebuilds
rep("""  return [defId, quality, s, bowlSource, (typeof arenaIdx !== 'undefined' ? arenaIdx : '?'), crowdMode].join('|');""",
    """  return [defId, quality, 'bias' + (lodBias || 0), s, bowlSource, (typeof arenaIdx !== 'undefined' ? arenaIdx : '?'), crowdMode].join('|');""")
# update rate by tier
rep("""  lastFrameT = t;
  _frame++;""",
    """  lastFrameT = t;
  _frame++;
  // owner update rate: LOW every 2nd frame, POTATO every 3rd (bob/arm
  // sampling; wave/heat are time-based so the motion does not distort)
  if (updateEvery > 1 && (_frame % updateEvery) !== 0) return;""")
rep("""  if (manualHeat > 0) manualHeat = Math.max(0, manualHeat - 0.008);""",
    """  if (manualHeat > 0) manualHeat = Math.max(0, manualHeat - 0.008 * updateEvery);""")
# setQuality = request, capped; applyQualityTier for owner changes (debounced rebuild)
rep("""function setQuality(q){
  if (!QUALITY[q]) return quality;
  quality = q;
  if (active2K) build();
  return quality;
}""",
    """function setQuality(q){
  if (!QUALITY[q]) return quality;
  requestedQuality = q;
  readOwnerCrowd();
  var eff = effectiveQuality();
  if (eff !== quality){ quality = eff; if (active2K) build(); }
  return quality;
}
var _qualityRebuildTimer = null;
function applyQualityTier(){
  readOwnerCrowd();
  var eff = effectiveQuality();
  var changed = (eff !== quality) || (group && currentKey() !== builtKey);
  quality = eff;
  if (!changed || !active2K || !group) return quality;
  // Tier drops land mid-stall; coalesce the crowd rebuild 1.5 s out so a
  // burst of tier steps rebuilds once, not per step.
  if (_qualityRebuildTimer) clearTimeout(_qualityRebuildTimer);
  _qualityRebuildTimer = setTimeout(function(){
    _qualityRebuildTimer = null;
    try{ if (active2K) build(); }catch(e){}
  }, 1500);
  return quality;
}""")
# status fields
rep("""           quality: quality, fans: fans.length,""",
    """           quality: quality, requestedQuality: requestedQuality, lodBias: lodBias,
           updateEvery: updateEvery, fans: fans.length,""")
rep("""  setEnabled: setEnabled, setQuality: setQuality, setDef: setDef,""",
    """  setEnabled: setEnabled, setQuality: setQuality, applyQualityTier: applyQualityTier, setDef: setDef,""")

# ---------------------------------------------------------------- (1) arena LOD stem from owner
rep("""function arenaStem(){
  if (lod === 'high') return 'arena2k26';
  if (lod === 'phone') return 'arena2k26_lod';
  return isPhone() ? 'arena2k26_lod' : 'arena2k26';
}""",
    """function arenaStem(){
  // PERF RANKED #1: the tier owner decides the arena stem (MEDIUM+ raw
  // arena2k26 — normal tier not downgraded; LOW/POTATO the phone LOD shell,
  // same geometry/names, decimated). The old localStorage/device test no
  // longer decides; isPhone() is only a fallback if the owner never loaded.
  // The stem is read when preset entries are (re)built, so a mid-match tier
  // drop does not reload the arena GLB under the fighters.
  try{ var q = window.BANNON_QUALITY;
    if (q && q.arenaLod) return q.arenaLod === 'phone' ? 'arena2k26_lod' : 'arena2k26'; }catch(e){}
  if (lod === 'high') return 'arena2k26';
  if (lod === 'phone') return 'arena2k26_lod';
  return isPhone() ? 'arena2k26_lod' : 'arena2k26';
}""")

SRC.write_text(s)
print('GFX shim + crowd + arena stem ok')
