#!/usr/bin/env python3
"""PERF RANKED 1-4 (2026-12-17): reproducible patch over main 3e40404.
(1) BANNON_PERF is the single quality-tier owner; BANNON_GFX becomes a
    delegating shim, perf_match stops stepping tiers, crowd/arena read the
    owner's published BANNON_QUALITY instead of device tests.
(2) Composer bypass on LOW/POTATO (direct render; MEDIUM+ keeps composer).
(3) Crowd LOD by tier: cap + LOD bias + update rate.
(4) Arena material sharing + static merge by shared material.
Each replacement asserts its anchor count so a drifted tree fails loudly.
"""
import pathlib, sys
ROOT = pathlib.Path(__file__).resolve().parents[2]
SRC = ROOT / 'BANNON_v150.src.html'
s = SRC.read_text()

def rep(old, new, n=1):
    global s
    c = s.count(old)
    assert c == n, f'anchor count {c} != {n}: {old[:110]!r}'
    s = s.replace(old, new)

# ---------------------------------------------------------------- (2) render wrap
rep("""      if(window.__composer && window.__bloomEnabled && !_busy && s===scene && c===camera){""",
    """      if(window.__composer && window.__bloomEnabled && !window.__composerBypass && !_busy && s===scene && c===camera){""")
rep("""    status:()=>({ bloom:!!window.__composer && window.__bloomEnabled, exposure:renderer.toneMappingExposure, baseFov:window.__baseFov })""",
    """    status:()=>({ bloom:!!window.__composer && window.__bloomEnabled && !window.__composerBypass, composerBypass:!!window.__composerBypass, exposure:renderer.toneMappingExposure, baseFov:window.__baseFov })""")

# ---------------------------------------------------------------- (1) PERF tier table + owner fields
rep("""    { id:0, name:'FULL',   maxLights:99, shadowLights:99, casters:'all',      pr:2.0,  cheapMaterials:false, bloom:true  },
    { id:1, name:'HIGH',   maxLights:8,  shadowLights:2,  casters:'fighters', pr:1.75, cheapMaterials:false, bloom:true  },
    { id:2, name:'MEDIUM', maxLights:5,  shadowLights:1,  casters:'fighters', pr:1.5,  cheapMaterials:false, bloom:false },
    { id:3, name:'LOW',    maxLights:3,  shadowLights:1,  casters:'fighters', pr:1.25, cheapMaterials:true,  bloom:false },
    { id:4, name:'POTATO', maxLights:2,  shadowLights:0,  casters:'none',     pr:0.75,  cheapMaterials:true,  bloom:false } // pr 0.75: 44% fewer pixels than 1.0 (phone fill-rate)""",
    """    // PERF RANKED 1-4 (2026-12-17): this table is the SINGLE quality owner.
    // Every quality lever reads it via window.BANNON_QUALITY (published in
    // applyTier + at eval for the opening tier): lights, shadows + shadow
    // map size, pixel ratio, cheap materials, bloom, composer on/off,
    // crowd cap/LOD-bias/update-rate, arena LOD stem, anisotropy cap.
    // BANNON_GFX, perf_match, the crowd brick and the arena LOD used to
    // decide these separately and fight (measured at POTATO pin: GFX MED
    // re-applied pr 1.0 + shadows on + 6 costly lights, crowd built
    // 'medium' 1,500 fans on a desktop UA). MEDIUM is the normal tier and
    // is NOT downgraded: composer on, crowd medium, arena raw stem, PBR.
    { id:0, name:'FULL',   maxLights:99, shadowLights:99, casters:'all',      pr:2.0,  cheapMaterials:false, bloom:true,  composer:true,  shadowMap:2048, crowdQuality:'high',   crowdLodBias:0, crowdUpdateEvery:1, arenaLod:'high',  aniso:8 },
    { id:1, name:'HIGH',   maxLights:8,  shadowLights:2,  casters:'fighters', pr:1.75, cheapMaterials:false, bloom:true,  composer:true,  shadowMap:2048, crowdQuality:'high',   crowdLodBias:0, crowdUpdateEvery:1, arenaLod:'high',  aniso:4 },
    { id:2, name:'MEDIUM', maxLights:5,  shadowLights:1,  casters:'fighters', pr:1.5,  cheapMaterials:false, bloom:false, composer:true,  shadowMap:1024, crowdQuality:'medium', crowdLodBias:0, crowdUpdateEvery:1, arenaLod:'high',  aniso:4 },
    { id:3, name:'LOW',    maxLights:3,  shadowLights:1,  casters:'fighters', pr:1.25, cheapMaterials:true,  bloom:false, composer:false, shadowMap:1024, crowdQuality:'low',    crowdLodBias:1, crowdUpdateEvery:2, arenaLod:'phone', aniso:2 },
    { id:4, name:'POTATO', maxLights:2,  shadowLights:0,  casters:'none',     pr:0.75,  cheapMaterials:true,  bloom:false, composer:false, shadowMap:0,    crowdQuality:'potato', crowdLodBias:1, crowdUpdateEvery:3, arenaLod:'phone', aniso:2 } // pr 0.75: 44% fewer pixels than 1.0 (phone fill-rate)""")

# publish opening quality at eval (crowd/arena modules read it before arm)
rep("""  function scene_(){ try{ return (typeof scene !== 'undefined') ? scene : null; }catch(e){ return null; } }
  function rend_(){ try{ return (typeof renderer !== 'undefined') ? renderer : null; }catch(e){ return null; } }""",
    """  function scene_(){ try{ return (typeof scene !== 'undefined') ? scene : null; }catch(e){ return null; } }
  function rend_(){ try{ return (typeof renderer !== 'undefined') ? renderer : null; }catch(e){ return null; } }

  // The one published quality state. Other systems READ this; only
  // applyTier (and the opening guess below) writes it.
  function publishQuality(T){
    var q = { tier:T.name, tierId:T.id, maxLights:T.maxLights, shadowLights:T.shadowLights,
      casters:T.casters, pr:T.pr, cheapMaterials:T.cheapMaterials, bloom:T.bloom,
      composer:T.composer, composerBypass:!T.composer, shadowMap:T.shadowMap,
      crowdQuality:T.crowdQuality, crowdLodBias:T.crowdLodBias,
      crowdUpdateEvery:T.crowdUpdateEvery, arenaLod:T.arenaLod, aniso:T.aniso };
    window.BANNON_QUALITY = q;
    window.__composerBypass = !T.composer;
    return q;
  }""")

# applyTier: publish + shadow map size + composer bypass handling
rep("""    var T = TIERS[Math.max(0, Math.min(TIERS.length - 1, t))];
    ST.tier = T.id;""",
    """    var T = TIERS[Math.max(0, Math.min(TIERS.length - 1, t))];
    ST.tier = T.id;
    publishQuality(T);""")
rep("""      if (l.userData.__perfBaseShadow && !free){
        if (shadowsLeft > 0 && l.visible){ l.castShadow = true; shadowsLeft--; }
        else l.castShadow = false;
      }""",
    """      if (l.userData.__perfBaseShadow && !free){
        if (shadowsLeft > 0 && l.visible){ l.castShadow = true; shadowsLeft--; }
        else l.castShadow = false;
        // shadow map size is the owner's too (was BANNON_GFX's)
        if (l.castShadow && T.shadowMap && l.shadow && l.shadow.mapSize && l.shadow.mapSize.x !== T.shadowMap){
          l.shadow.mapSize.set(T.shadowMap, T.shadowMap);
          if (l.shadow.map){ l.shadow.map.dispose(); l.shadow.map = null; }
        }
      }""")
# composer: skip realloc while bypassed; bloom pass follows composer too
rep("""        var want = Math.min(T.pr, window.devicePixelRatio || 1);""",
    """        var want = Math.min(T.pr, window.devicePixelRatio || 1);
        // COMPOSER BYPASS (ranked #2): LOW/POTATO render direct — no
        // RenderPass target, no grade/gamma full-screen passes. While
        // bypassed, do not reallocate composer targets nobody draws;
        // __prWant is still recorded so stepping back up settles it.
        if (!T.composer) C.__prWant = want;""")
rep("""        if (C.setPixelRatio && Math.abs((C.__pr || 0) - want) > 0.01){""",
    """        if (T.composer && C.setPixelRatio && Math.abs((C.__pr || 0) - want) > 0.01){""")
rep("""          if (p && p.constructor && /BloomPass/.test(p.constructor.name || '')) p.enabled = !!T.bloom;""",
    """          if (p && p.constructor && /BloomPass/.test(p.constructor.name || '')) p.enabled = !!(T.bloom && T.composer);""")
# notify crowd + aniso after material tier
rep("""    var matMoved = { down:0, up:0 };
    try{ matMoved = applyMaterialTier(T); }catch(e){}""",
    """    var matMoved = { down:0, up:0 };
    try{ matMoved = applyMaterialTier(T); }catch(e){}
    // crowd LOD + anisotropy follow the owner (crowd brick debounces its
    // rebuild; perf_match only executes the aniso cap, never decides it)
    try{ if (window.BANNON_CROWD_2K && window.BANNON_CROWD_2K.applyQualityTier) window.BANNON_CROWD_2K.applyQualityTier(); }catch(e){}
    try{ if (window.BANNON_PERF_MATCH && window.BANNON_PERF_MATCH.clampAniso) window.BANNON_PERF_MATCH.clampAniso(); }catch(e){}""")
rep("""      ', materials ' + (T.cheapMaterials ? ('LAMBERT ' + matMoved.down + ' swapped') : ('PBR ' + matMoved.up + ' restored')) + ')','color:#ffb000');""",
    """      ', materials ' + (T.cheapMaterials ? ('LAMBERT ' + matMoved.down + ' swapped') : ('PBR ' + matMoved.up + ' restored')) +
      ', composer ' + (T.composer ? 'on' : 'BYPASSED (direct render)') + ', crowd ' + T.crowdQuality + ')','color:#ffb000');""")

# opening tier published at eval + API additions
rep("""  (function tryArm(n){ if (arm() || n > 120) return; setTimeout(function(){ tryArm(n + 1); }, 250); })(0);""",
    """  // Publish the opening tier NOW, before arm(): the crowd and arena
  // modules evaluate around this one and must read the owner's decision,
  // not run their own device tests. arm() applies the same tier for real.
  try{ ST.tier = guessTier(); publishQuality(TIERS[ST.tier]); }catch(e){}
  (function tryArm(n){ if (arm() || n > 120) return; setTimeout(function(){ tryArm(n + 1); }, 250); })(0);""")
rep("""    tier: function(){ return (TIERS[ST.tier || 0] || {}).name; },
    setTier: function(n){ applyTier(n); },""",
    """    tier: function(){ return (TIERS[ST.tier || 0] || {}).name; },
    quality: function(){ return window.BANNON_QUALITY || null; },
    openingTier: function(){ return guessTier(); },
    setTier: function(n){
      if (typeof n === 'string'){ var m = { FULL:0, HIGH:1, MEDIUM:2, MED:2, LOW:3, POTATO:4 };
        n = m[n.toUpperCase()]; if (n == null) return false; }
      applyTier(n); return true;
    },""")
rep("""        tier: (TIERS[ST.tier || 0] || {}).name,
        tierChanges: ST.applied,""",
    """        tier: (TIERS[ST.tier || 0] || {}).name,
        quality: window.BANNON_QUALITY || null,
        composerBypass: !!window.__composerBypass,
        tierChanges: ST.applied,""")

SRC.write_text(s)
print('PERF owner + composer bypass ok')
