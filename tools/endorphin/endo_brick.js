  // ── v1.9 ENDORPHIN PULL-OVER (2026-12-18, owner 17:30/17:35/17:39 CST) ──
  // Owner: animations clean like M-Endorphin; everything M-Endorphin that
  // fixes/corrects animations comes over and stacks onto Bannon models —
  // missing/broken/all animations. Bannon characters NOT into M-Endorphin.
  // Procedural models/ring do NOT come over. Locomotion is good; do not
  // regress it (this section touches no loco clip, rate, or fade).
  // What stacks on: (1) source-exact registry (2,479 unique entries,
  // evidence-gate 2,336 pass; assets/moves/2k26/source-exact-registry.json)
  // loaded lazily for pairing/gate lookup by clip hash; (2) exact-pairing
  // data — J_Opponent frame-0 placement read from the attacker clip itself
  // (bind() skips the track for posing; the placement is data, stamped on
  // the fighter for the engine dock, never guessed); (3) physics variance
  // on top of the source core (tools/endorphin/physics_variance.cjs,
  // spliced verbatim below by sync_endo_brick.py), applied at the grapple
  // delivery build point in grappleDeliver. window.ENDORPHIN_PHYSICS=false
  // restores exact old delivery; window.ENDORPHIN_REGISTRY=false skips load.
  var ENDO = { registry: null, entries: 0, byClip: null, oppStamps: 0, oppMiss: 0,
               pairingSeen: {}, gateSeen: {} };
  /*__PHYSICS_VARIANCE__*/
  function endoLoadRegistry(){
    if (ENDO.registry || window.ENDORPHIN_REGISTRY === false) return;
    ENDO.registry = 'loading';
    try { fetch('assets/moves/2k26/source-exact-registry.json')
      .then(function(r){ return r && r.ok ? r.json() : null; })
      .then(function(j){
        if (!j || !j.rows) { ENDO.registry = null; return; }
        var ci = {}; j.columns.forEach(function(c, i){ ci[c] = i; });
        ENDO.byClip = {}; ENDO.entries = j.rows.length; ENDO.totals = j.totals;
        j.rows.forEach(function(row){
          var e = { key: row[ci.key], name: row[ci.name], paired: !!row[ci.paired],
                    mode: row[ci.mode], pairing: row[ci.pairing], gate: row[ci.gate],
                    status: row[ci.status] };
          if (row[ci.clip_a]) ENDO.byClip[row[ci.clip_a]] = e;
          if (row[ci.clip_d]) ENDO.byClip[row[ci.clip_d]] = e;
        });
        ENDO.registry = 'loaded';
      }).catch(function(){ ENDO.registry = null; });
    } catch (e) { ENDO.registry = null; }
  }
  function endoPairingFor(hash){
    endoLoadRegistry();
    var e = ENDO.byClip && ENDO.byClip[String(hash || '').toUpperCase()];
    return e || null; // unknown stays unknown: no entry, no invented pairing
  }
  /* Exact pairing, J_Opponent half: defender placement = attacker clip's
     J_Opponent frame-0 position+yaw, rigid. Read from the raw track the
     pose bind skips. Model space metres (AnimIT cm, (x,-y,-z)/100, same
     conversion sample() uses). Stamped f._afxNatOpp for the engine dock;
     counted in stats so a harness can prove the data path, and pairing /
     gate class of the playing clip is tallied from the registry. */
  function endoStampOpp(f, hash){
    try {
      var e = endoPairingFor(hash);
      if (e){ ENDO.pairingSeen[e.pairing] = (ENDO.pairingSeen[e.pairing] || 0) + 1;
              ENDO.gateSeen[e.gate + ':' + e.status] = (ENDO.gateSeen[e.gate + ':' + e.status] || 0) + 1; }
      var c = cache[hash]; if (!c || !c.bones) return;
      if (c.__endoOpp !== undefined){ if (c.__endoOpp) f._afxNatOpp = c.__endoOpp; return; }
      var k = K(), want = k && k.fnv64 ? k.fnv64('J_Opponent') : null, tr = null;
      if (want != null) for (var i = 0; i < c.bones.length; i++)
        if (c.bones[i].hash === want){ tr = c.bones[i]; break; }
      if (!tr || !tr.t || !tr.t.length){ c.__endoOpp = null; ENDO.oppMiss++; return; }
      var t0 = tr.t[0], yaw = 0;
      if (tr.q && tr.q.length){ var q = conv(tr.q[0], new THREE.Quaternion()); yaw = 2 * Math.atan2(q.y, q.w); }
      c.__endoOpp = { x: t0[0] * 0.01, y: -t0[1] * 0.01, z: -t0[2] * 0.01, yaw: yaw, hash: hash };
      f._afxNatOpp = c.__endoOpp; ENDO.oppStamps++;
    } catch (err) {}
  }
