// LEG WRITER TRACE (rig round 7, 2026-12-14). Finds which code writes the thigh and knee bones LAST
// each frame on the template-rig bodies whose legs fold up at idle (RONIN, PERK_SPANGLED,
// O_GODD_DAMME, STONE_CORE, MASATO_IIDA). Offline FK with the clip table's convention gives straight
// legs (WIRING_ROUNDS rig round 2), so the fold comes from a writer after the clip block.
//
// Use: start a CPU-vs-CPU match with one of those bodies, wait until both stand calm, paste this
// file into the console. After 6 seconds it prints:
//   lastWriter  - per bone, which call site wrote it last in each rendered frame, and how often
//   allWrites   - every call site that touched the bone, with counts
//   fold        - per fighter, feet height below the hips as a fraction of leg length
//                 (-1 = straight leg under the hips, +1 = leg folded up above the hips)
// Nothing in the game is changed except a callback on those four bones; reload the page to remove it.
(function(){
  var FL = []; try{ FL = (typeof fighters !== 'undefined' && fighters) || window.fighters || []; }catch(e){ FL = window.fighters || []; }
  var FS = FL.filter(function(f){ return f && f.model; });
  var NAMES = ['LeftUpLeg','RightUpLeg','LeftLeg','RightLeg'];
  var T = window.__LEG_TRACE = { lastWriter:{}, allWrites:{}, fold:{}, frames:0 };
  var cur = {};
  function site(){ return (new Error().stack || '').split('\n').slice(3, 6).map(function(s){ return s.trim().replace(/\(.*\//,'(').slice(0, 90); }).join(' <- '); }
  FS.forEach(function(f, fi){
    NAMES.forEach(function(n){
      var b = window.__boneOf && window.__boneOf(f.model, n); if (!b) return;
      var key = fi + ':' + n;
      function hit(){ var s = site(); cur[key] = s; var k = key + ' ' + s; T.allWrites[k] = (T.allWrites[k] || 0) + 1; }
      var pq = b.quaternion._onChangeCallback; b.quaternion._onChange(function(){ if (pq) pq(); hit(); });
      var pr = b.rotation._onChangeCallback;   b.rotation._onChange(function(){ if (pr) pr(); hit(); });
    });
  });
  var V = window.THREE ? new window.THREE.Vector3() : null, H = V && new window.THREE.Vector3();
  function tick(){
    T.frames++;
    for (var k in cur){ var kk = k + ' ' + cur[k]; T.lastWriter[kk] = (T.lastWriter[kk] || 0) + 1; }
    cur = {};
    FS.forEach(function(f, fi){
      try{
        var hip = window.__boneOf(f.model,'Hips'), up = window.__boneOf(f.model,'LeftUpLeg'), lo = window.__boneOf(f.model,'LeftLeg'), ft = window.__boneOf(f.model,'LeftFoot');
        if (!hip || !up || !lo || !ft) return;
        hip.getWorldPosition(H); var hy = H.y; up.getWorldPosition(V); var a = V.clone(); lo.getWorldPosition(V); var b = V.clone(); ft.getWorldPosition(V);
        var L = a.distanceTo(b) + b.distanceTo(V); var r = (V.y - hy) / (L || 1);
        var o = T.fold[fi] || (T.fold[fi] = { name: f.name || (f.model.name) || ('#' + fi), n:0, sum:0, max:-9 }); o.n++; o.sum += r; if (r > o.max) o.max = r;
      }catch(e){}
    });
    if (T.frames < 360) requestAnimationFrame(tick); else report();
  }
  function top(o){ return Object.keys(o).map(function(k){ return [k, o[k]]; }).sort(function(a,b){ return b[1]-a[1]; }).slice(0, 30); }
  function report(){
    console.log('[LEG_TRACE] frames', T.frames);
    console.log('[LEG_TRACE] lastWriter'); console.table(top(T.lastWriter));
    console.log('[LEG_TRACE] allWrites'); console.table(top(T.allWrites));
    console.log('[LEG_TRACE] fold'); console.table(Object.keys(T.fold).map(function(k){ var o = T.fold[k]; return { fighter:o.name, mean:+(o.sum/o.n).toFixed(2), max:+o.max.toFixed(2) }; }));
  }
  requestAnimationFrame(tick);
  return 'leg trace armed on ' + FS.length + ' fighters; results in about 6 seconds';
})();
