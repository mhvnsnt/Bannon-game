#!/usr/bin/env python3
"""PERF RANKED #4: arena material sharing + static merge by shared material.
Measured before: attached 2K arena = 110 meshes / 110 unique materials
(applyMaterials minted one MeshStandardMaterial per mesh). Sharing by
signature + merging static meshes per shared material cuts both.
Originals are hidden, not deleted (name-based systems keep their meshes);
screen/letter/logo-textured meshes are excluded from merging because the
reskin pass hides/retargets them by name — their shared material still
propagates reskin texture swaps to any merged user of the same material.
"""
import pathlib
ROOT = pathlib.Path(__file__).resolve().parents[2]
SRC = ROOT / 'BANNON_v150.src.html'
s = SRC.read_text()

def rep(old, new, n=1):
    global s
    c = s.count(old)
    assert c == n, f'anchor count {c} != {n}: {old[:110]!r}'
    s = s.replace(old, new)

rep("""function fallbackMaterial(meshName, shader, accent){
  var n = (meshName || '').toLowerCase();
  var m = new THREE.MeshStandardMaterial({ side:THREE.DoubleSide, roughness:0.85, metalness:0.1 });""",
    """var _matCache = {};   // PERF RANKED #4: shared arena materials by signature
function fallbackMaterial(meshName, shader, accent){
  var n = (meshName || '').toLowerCase();
  var cat = /screen|monita|movie|led|tron|score|display/.test(n) ? 'screen'
    : shader === 'yIllumination' ? 'illum'
    : /truss|speaker|pipe|tube|frame|rig/.test(n) ? 'truss'
    : /seat|chair/.test(n) ? 'seat'
    : /curtain/.test(n) ? 'curtain'
    : /sky/.test(n) ? 'sky' : 'shell';
  var ckey = 'fb|' + cat + '|' + (accent >>> 0).toString(16);
  if (_matCache[ckey]) return _matCache[ckey];
  var m = new THREE.MeshStandardMaterial({ side:THREE.DoubleSide, roughness:0.85, metalness:0.1 });""")
rep("""  } else {
    m.color.setHex(0x232028);
  }
  return m;
}""",
    """  } else {
    m.color.setHex(0x232028);
  }
  _matCache[ckey] = m;
  return m;
}""")
rep("""    if (e && e.procedural === 'screen'){
      var st = screenTexture(accent);
      o.material = new THREE.MeshStandardMaterial({ map:st, emissive:0xffffff, emissiveMap:st,
        emissiveIntensity:1.0, roughness:0.6, metalness:0.0, side:THREE.DoubleSide });
      return;
    }
    if (e && (e.map || e.emissiveMap)){
      var mat = new THREE.MeshStandardMaterial({ side:THREE.DoubleSide, roughness:0.85, metalness:0.05 });
      if (e.map) mat.map = loadTex(e.map, true);
      if (e.normalMap) mat.normalMap = loadTex(e.normalMap, false);
      if (e.emissiveMap){
        mat.emissiveMap = loadTex(e.emissiveMap, true);
        mat.emissive = new THREE.Color(0xffffff); mat.emissiveIntensity = 1.1;
      }
      o.material = mat;
      return;
    }""",
    """    if (e && e.procedural === 'screen'){
      var skey = 'screen|' + (accent >>> 0).toString(16);
      if (!_matCache[skey]){
        var st = screenTexture(accent);
        _matCache[skey] = new THREE.MeshStandardMaterial({ map:st, emissive:0xffffff, emissiveMap:st,
          emissiveIntensity:1.0, roughness:0.6, metalness:0.0, side:THREE.DoubleSide });
      }
      o.material = _matCache[skey];
      return;
    }
    if (e && (e.map || e.emissiveMap)){
      var tkey = 'tex|' + (e.map || '') + '|' + (e.normalMap || '') + '|' + (e.emissiveMap || '');
      if (!_matCache[tkey]){
        var mat = new THREE.MeshStandardMaterial({ side:THREE.DoubleSide, roughness:0.85, metalness:0.05 });
        if (e.map) mat.map = loadTex(e.map, true);
        if (e.normalMap) mat.normalMap = loadTex(e.normalMap, false);
        if (e.emissiveMap){
          mat.emissiveMap = loadTex(e.emissiveMap, true);
          mat.emissive = new THREE.Color(0xffffff); mat.emissiveIntensity = 1.1;
        }
        _matCache[tkey] = mat;
      }
      o.material = _matCache[tkey];
      return;
    }""")

# merge function + call in finishAttach after bakeStatic
rep("""/* ---------- preset attach ---------- */""",
    """/* ---------- PERF RANKED #4: static arena merge ----------
   The attached arena is never posed. After bakeStatic, visible static
   meshes sharing one material merge into a single mesh per material
   (world transforms baked relative to the arena group): 110 draw calls
   of arena shell become a handful. Originals are hidden, never deleted,
   so name-based systems (reskin, placement, census) keep their meshes,
   and a reskin texture swap on the shared material reaches the merged
   mesh through the same material object. Excluded: skinned/instanced,
   multi-material, transparent, and screen/letter/logo-textured meshes
   (the reskin pass hides/retargets those by name). Kill switch:
   window.BANNON_ARENA_MERGE_OFF = true (before attach). */
function mergeStaticArena(group){
  if (window.BANNON_ARENA_MERGE_OFF === true || !group) return 0;
  if (group.userData.__arenaMerged) return group.userData.__arenaMerged;
  var buckets = {};
  try{ group.updateMatrixWorld(true); }catch(e){ return 0; }
  var inv = new THREE.Matrix4().copy(group.matrixWorld).invert();
  group.traverse(function(o){
    if (!o.isMesh || o.isSkinnedMesh || o.isInstancedMesh || o.visible === false) return;
    if (!o.geometry || !o.geometry.attributes || !o.geometry.attributes.position) return;
    if (Array.isArray(o.material) || !o.material || o.material.transparent) return;
    var nm = (o.name || '').toLowerCase();
    if (/screen|monita|movie|led|tron|score|display|letter/.test(nm)) return;
    var m = o.material;
    var texName = '';
    try{ var img = (m.map && m.map.image) || (m.emissiveMap && m.emissiveMap.image);
      texName = (img && (img.src || img.currentSrc)) || ''; }catch(e){}
    if (/ent_letters|_logo|wm31/.test(texName)) return;
    var attrs = Object.keys(o.geometry.attributes).sort().join(',');
    if (attrs.indexOf('skinIndex') >= 0 || attrs.indexOf('morph') >= 0) return;
    var key = m.uuid + '|' + attrs + '|' + (o.receiveShadow ? 1 : 0) + '|' + (o.renderOrder || 0);
    (buckets[key] = buckets[key] || { mat:m, attrs:attrs, receive:!!o.receiveShadow,
      renderOrder:o.renderOrder || 0, meshes:[] }).meshes.push(o);
  });
  var merged = 0, hidden = 0, idx = 0;
  Object.keys(buckets).forEach(function(key){
    var b = buckets[key];
    if (b.meshes.length < 4) return;
    try{
      var attrNames = b.attrs.split(',');
      var parts = [], totalVerts = 0;
      b.meshes.forEach(function(o){
        var g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry;
        var rel = new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld);
        var nm3 = new THREE.Matrix3().getNormalMatrix(rel);
        var rec = { g:g, rel:rel, nm3:nm3, n:g.attributes.position.count };
        parts.push(rec); totalVerts += rec.n;
      });
      var out = new THREE.BufferGeometry();
      attrNames.forEach(function(an){
        var itemSize = parts[0].g.attributes[an].itemSize;
        var arr = new Float32Array(totalVerts * itemSize);
        var off = 0, v = new THREE.Vector3();
        parts.forEach(function(rec){
          var a = rec.g.attributes[an];
          for (var i = 0; i < rec.n; i++){
            if (an === 'position'){
              v.fromBufferAttribute(a, i).applyMatrix4(rec.rel);
              arr[off++] = v.x; arr[off++] = v.y; arr[off++] = v.z;
            } else if (an === 'normal'){
              v.fromBufferAttribute(a, i).applyMatrix3(rec.nm3).normalize();
              arr[off++] = v.x; arr[off++] = v.y; arr[off++] = v.z;
            } else {
              for (var k = 0; k < itemSize; k++) arr[off++] = a.array[i * itemSize + k];
            }
          }
        });
        out.setAttribute(an, new THREE.BufferAttribute(arr, itemSize));
      });
      out.computeBoundingSphere();
      var mesh = new THREE.Mesh(out, b.mat);
      mesh.name = 'BANNON_2K_MERGED_' + (idx++);
      mesh.castShadow = false; mesh.receiveShadow = b.receive;
      mesh.renderOrder = b.renderOrder;
      mesh.matrixAutoUpdate = false;
      group.add(mesh);
      b.meshes.forEach(function(o){
        o.visible = false; o.matrixAutoUpdate = false;
        o.userData.__mergedInto = mesh.name; hidden++;
      });
      merged++;
    }catch(e){ try{ console.warn('[BANNON_ARENA_2K] arena merge bucket failed', e); }catch(_){} }
  });
  group.userData.__arenaMerged = merged;
  group.userData.__arenaMergedHidden = hidden;
  if (merged) try{ console.log('%c[BANNON_ARENA_2K] arena merge: ' + hidden + ' static meshes -> ' +
    merged + ' merged draw(s)','color:#ff7a1a'); }catch(e){}
  return merged;
}

/* ---------- preset attach ---------- */""")
rep("""        var _bake = (window.BANNON_TRI_BUDGET && window.BANNON_TRI_BUDGET.bakeStatic) || null;
        if (_bake) _bake(group);
        else setTimeout(function(){ try{ var b = window.BANNON_TRI_BUDGET && window.BANNON_TRI_BUDGET.bakeStatic; if (b) b(group); }catch(e){} }, 2000);""",
    """        var _bake = (window.BANNON_TRI_BUDGET && window.BANNON_TRI_BUDGET.bakeStatic) || null;
        if (_bake){ _bake(group); mergeStaticArena(group); }
        else setTimeout(function(){ try{ var b = window.BANNON_TRI_BUDGET && window.BANNON_TRI_BUDGET.bakeStatic; if (b) b(group); mergeStaticArena(group); }catch(e){} }, 2000);""")
# status: merged counts
rep("""    return { preset:key, is2K:true, ready:ready, enabled:enabled,""",
    """    return { preset:key, is2K:true, ready:ready, enabled:enabled,
      mergedDraws:(currentGroup && currentGroup.userData.__arenaMerged) || 0,
      mergedHidden:(currentGroup && currentGroup.userData.__arenaMergedHidden) || 0,""")

SRC.write_text(s)
print('arena materials + merge ok')
