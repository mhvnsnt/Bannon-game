#!/usr/bin/env python3
"""PERF RANKED #1 follow-through: the owner tier must HOLD after rebuilds.
First after-run census (POTATO): pr/composer/crowd/arena-merge correct, but
16/16 lights lit — buildArena rebuilds lights at full intensity and the
old re-apply only fired on mesh-count growth, max 3x, 45 s apart (GFX's
4 s watch used to mask this). Now: re-apply triggers on lit-light count
over budget too, arena attach + crowd bake notify the owner, and
BANNON_PERF.reapply() is public. Execution triggers only; the tier table
still decides everything."""
import pathlib
ROOT = pathlib.Path(__file__).resolve().parents[2]
SRC = ROOT / 'BANNON_v150.src.html'
s = SRC.read_text()
def rep(old, new, n=1):
    global s
    c = s.count(old)
    assert c == n, f'anchor count {c} != {n}: {old[:110]!r}'
    s = s.replace(old, new)

rep("""    try {
      var s = scene_(); if (!s) return;
      var meshes = 0;
      s.traverse(function(n){ if (n.isMesh) meshes++; });
      if (ST._tierMeshCount == null){ ST._tierMeshCount = meshes; return; }
      if (meshes > ST._tierMeshCount * 1.1 + 20 &&
          (ST.reapplies || 0) < 3 &&
          performance.now() - (ST._lastReapply || 0) > 45000){""",
    """    try {
      var s = scene_(); if (!s) return;
      var meshes = 0, lit = 0;
      s.traverse(function(n){
        if (n.isMesh) meshes++;
        if (n.isLight && n.visible && (n.intensity || 0) > 0 &&
            !n.isAmbientLight && !n.isHemisphereLight) lit++;
      });
      if (ST._tierMeshCount == null){ ST._tierMeshCount = meshes; return; }
      // PERF RANKED #1: buildArena rebuilds lights at full intensity and
      // preset cycling keeps mesh count flat, so growth alone missed it
      // (measured 16/16 lit at POTATO). Lit-over-budget is a trigger too.
      var T = TIERS[ST.tier] || TIERS[2];
      var overLights = lit > T.maxLights;
      if ((meshes > ST._tierMeshCount * 1.1 + 20 || overLights) &&
          performance.now() - (ST._lastReapply || 0) > 5000){""")
rep("""    quality: function(){ return window.BANNON_QUALITY || null; },""",
    """    quality: function(){ return window.BANNON_QUALITY || null; },
    reapply: function(){ if (ST.tier != null) applyTier(ST.tier); },""")
# arena attach notifies owner (lights/materials of the new set get tiered)
rep("""      setFogFar(true);
      try{ console.log('%c[BANNON_ARENA_2K] ' + key + ' attached — ' + PRESETS[key].glbs.join(' + '), 'color:#ff7a1a'); }catch(e){}""",
    """      setFogFar(true);
      try{ if (window.BANNON_PERF && window.BANNON_PERF.reapply) window.BANNON_PERF.reapply(); }catch(e){}
      try{ console.log('%c[BANNON_ARENA_2K] ' + key + ' attached — ' + PRESETS[key].glbs.join(' + '), 'color:#ff7a1a'); }catch(e){}""")
# crowd bake notifies owner (new instanced meshes get cheap-material tier)
rep("""  log('baked ' + fans.length + ' REAL fans (' + JSON.stringify(mix) + ') in ' + ims.length + ' instanced meshes, ' + totTris.toLocaleString() + ' tris, LOD mix ' + JSON.stringify(tierMix) + ' — def ' + defId + ' / ' + quality + ' / bowl ' + (CROWD_DEFS[defId]||{}).bowl + ' @' + matrixScale(bowlMatrix).toFixed(2) + ' (' + bowlSource + ') — ' + presentBodies().length + ' head variants in the mix (' + presentBaseCount() + ' of 14 base bodies)');
  return true;""",
    """  log('baked ' + fans.length + ' REAL fans (' + JSON.stringify(mix) + ') in ' + ims.length + ' instanced meshes, ' + totTris.toLocaleString() + ' tris, LOD mix ' + JSON.stringify(tierMix) + ' — def ' + defId + ' / ' + quality + ' / bowl ' + (CROWD_DEFS[defId]||{}).bowl + ' @' + matrixScale(bowlMatrix).toFixed(2) + ' (' + bowlSource + ') — ' + presentBodies().length + ' head variants in the mix (' + presentBaseCount() + ' of 14 base bodies)');
  try{ if (window.BANNON_PERF && window.BANNON_PERF.reapply) window.BANNON_PERF.reapply(); }catch(e){}
  return true;""")
SRC.write_text(s)
print('owner reapply triggers ok')
