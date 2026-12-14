/* ===== BANNON_AUDIO_2K26 — real WWE 2K26 audio in the game ===== */
/* Lane (d)/(d2) AUDIO, full 2K26 pull, 2026-11-22. First real samples in the game:
   the engine had zero audio samples before this (only an oscillator synth +
   the jukebox's owner-music tracks). Clips decoded from the 2K26 FitGirl
   repack fg-03 sound banks with vgmstream (Wwise Vorbis .wem -> .ogg) and
   opusww2ogg.py (Wwise Opus .wem -> .ogg).
   v1 (PR #336): crowd beds (3 heat tiers, crossfaded by live match heat),
   crowd pops (crowdReaction wrap), tiered hit sounds (registerHit wrap,
   fires only when hitConnected flips false->true), winner pop
   (declareWinner wrap), 10 entrance themes registered into BANNON_JUKEBOX.
   v2 (lane d2): crowd chant beds (layer in at high heat) + chant pops,
   commentary stingers (big moments, 8 s cooldown, beds duck under lines),
   superstar VO lines on entrances, ring bell on declareWinner, 5 more
   entrance themes, huge pop tier.
   v3 (lane d2, wave 2): 4 more commentary stingers (lines_2.pck) + 5 more
   entrance themes (music_5.pck) — 20 commentary lines, 20 themes total.
   v4 (lane d2, wave 3): 8 more commentary stingers (lines_bs.pck,
   lines_ts.pck) — 28 commentary lines total.
   v5 (lane d5, fg-03 batches E+F: lines_3 + music_6 + music_4): 8 more commentary stingers (comm_29-36), 10 more entrance themes (21-30).
   v6 (lane d8, wave G+H+I): 10 more themes (31-40), 7 bell variants (bell becomes a pool), 1 huge pop (pop_huge becomes a pool); no extra hits matched.
   v7 (lane d8, wave J+K): 12 more commentary stingers (37-48) from lines_ps_1 + lines_tses.
   Everything is lazy/guarded: no engine system is required, a missing
   jukebox/hook/clip degrades to silence, never a boot failure. No visuals,
   no on-screen text (presentation standard). Clips stream from
   assets/audio/2k26/ (same CDN pattern as the jukebox tracks).
   Commentary lines are content-unlabeled (Wwise banks carry hashed IDs, no
   transcripts) — stingers are picked by duration/energy, not by meaning. */
window.BANNON_AUDIO_2K26 = (function(){
  'use strict';
  var W = window;
  if (W.BANNON_AUDIO_2K26) return W.BANNON_AUDIO_2K26; // install-once
  var NS = {};

  /* ---------------- config ---------------- */
  var A = 'assets/audio/2k26/';
  var CDN = (W.MODEL_CDN_BASE || 'https://raw.githubusercontent.com/mhvnsnt/Bannon/main/');
  function resolveAudioUrl(rel){
    if (!rel || /^(https?:|blob:|data:|idb:)/.test(rel)) return rel;
    try { if (typeof location !== 'undefined' && location.protocol === 'file:') return CDN + rel; } catch (e) {}
    return (W.BANNON_AUDIO_CDN) ? CDN + rel : rel;
  }
  // v1 clip set (13 clips, 0.74 MB) — decoded from fg-03 sound/crowds_1.pck
  // and the sfx banks. Source wem ids + features: assets/audio/2k26/clips-manifest.json
  // v2 additions (lane d2): chant beds/pops (crowdchants_lines_1.pck),
  // commentary stingers (lines_1/lines_2/lines_psms_1/lines_tsms.pck),
  // superstar VO (ssvo_lines_1.pck), ring bell + extra hits (game_mode_2.pck).
  var CLIPS = {
    bed_quiet: A + 'bed_quiet.ogg',   // crowd murmur, quiet (wem 1011416557)
    bed_med:   A + 'bed_med.ogg',     // crowd murmur, medium (wem 492814031)
    bed_loud:  A + 'bed_loud.ogg',    // crowd murmur, loud (wem 153353181)
    pop_small: A + 'pop_small.ogg',   // crowd swell, small (wem 28013131)
    pop_med:   A + 'pop_med.ogg',     // crowd swell, medium (wem 360943639)
    pop_big:   A + 'pop_big.ogg',     // crowd swell, big (wem 293969023)
    hit_light: [A + 'hit_light_1.ogg', A + 'hit_light_2.ogg'],
    hit_med:   [A + 'hit_med_1.ogg', A + 'hit_med_2.ogg'],
    hit_heavy: [A + 'hit_heavy_1.ogg', A + 'hit_heavy_2.ogg', A + 'hit_heavy_3.ogg'],
    pop_huge: [A + 'pop_4.ogg', A + 'pop_5.ogg'],       // v2: huge pop tier (wem 1069160986, game_mode_2)
    // v2: chant beds (looping, high-heat layer) + chant pops (one-shots)
    chant_bed: [A + 'chant_bed_1.ogg', A + 'chant_bed_2.ogg', A + 'chant_bed_3.ogg'],
    chant_pop: [A + 'chant_pop_1.ogg', A + 'chant_pop_2.ogg'],
    // v2: commentary stingers (content-unlabeled — picked by duration/energy)
    // comm_1..8 lines_1.pck, comm_9..12 lines_psms_1.pck, comm_13..16 lines_tsms.pck,
    // comm_17..20 lines_2.pck (v3), comm_21..24 lines_bs.pck, comm_25..28 lines_ts.pck (v4)
    comm: [
           A + 'comm_1.ogg', A + 'comm_2.ogg', A + 'comm_3.ogg', A + 'comm_4.ogg',
           A + 'comm_5.ogg', A + 'comm_6.ogg', A + 'comm_7.ogg', A + 'comm_8.ogg',
           A + 'comm_9.ogg', A + 'comm_10.ogg', A + 'comm_11.ogg', A + 'comm_12.ogg',
           A + 'comm_13.ogg', A + 'comm_14.ogg', A + 'comm_15.ogg', A + 'comm_16.ogg',
           A + 'comm_17.ogg', A + 'comm_18.ogg', A + 'comm_19.ogg', A + 'comm_20.ogg',
           A + 'comm_21.ogg', A + 'comm_22.ogg', A + 'comm_23.ogg', A + 'comm_24.ogg',
           A + 'comm_25.ogg', A + 'comm_26.ogg', A + 'comm_27.ogg', A + 'comm_28.ogg',
           A + 'comm_29.ogg', A + 'comm_30.ogg', A + 'comm_31.ogg', A + 'comm_32.ogg',
           A + 'comm_33.ogg', A + 'comm_34.ogg', A + 'comm_35.ogg', A + 'comm_36.ogg',
           A + 'comm_37.ogg', A + 'comm_38.ogg', A + 'comm_39.ogg', A + 'comm_40.ogg',
           A + 'comm_41.ogg', A + 'comm_42.ogg', A + 'comm_43.ogg', A + 'comm_44.ogg',
           A + 'comm_45.ogg', A + 'comm_46.ogg', A + 'comm_47.ogg', A + 'comm_48.ogg'],
    // v2: superstar voice-over lines, played on entrances (ssvo_lines_1.pck)
    vo: [A + 'vo_1.ogg', A + 'vo_2.ogg', A + 'vo_3.ogg',
         A + 'vo_4.ogg', A + 'vo_5.ogg', A + 'vo_6.ogg'],
    // v2: ring bell (wem 78856878, game_mode_2 — best tonal candidate:
    // flatness 0.135, centroid 1392 Hz, decay 0.48; lane (d) found no bell)
    bell: [A + 'bell_1.ogg', A + 'bell_2.ogg', A + 'bell_3.ogg', A + 'bell_4.ogg', A + 'bell_5.ogg', A + 'bell_6.ogg', A + 'bell_7.ogg', A + 'bell_8.ogg']
  };
  // Entrance themes (2K26 music bank probe, batch 3). Each entry:
  // {id, name, url, artist, assign:[CHAR_KEY,...]} — assign maps the theme
  // to specific superstars via jukebox assignEntrance(); unassigned themes
  // join the entrance pool (random pick). Populated when the music probe lands.
  var THEMES = [
    { id: '2k26_theme_01', name: '2K26 Entrance Theme 01 (wem 453703603)', url: A + 'theme_2k26_01.ogg', artist: 'WWE 2K26', assign: [] },
    { id: '2k26_theme_02', name: '2K26 Entrance Theme 02 (wem 719657592)', url: A + 'theme_2k26_02.ogg', artist: 'WWE 2K26', assign: [] },
    { id: '2k26_theme_03', name: '2K26 Entrance Theme 03 (wem 566670010)', url: A + 'theme_2k26_03.ogg', artist: 'WWE 2K26', assign: [] },
    { id: '2k26_theme_04', name: '2K26 Entrance Theme 04 (wem 949456788)', url: A + 'theme_2k26_04.ogg', artist: 'WWE 2K26', assign: [] },
    { id: '2k26_theme_05', name: '2K26 Entrance Theme 05 (wem 655118620)', url: A + 'theme_2k26_05.ogg', artist: 'WWE 2K26', assign: [] },
    { id: '2k26_theme_06', name: '2K26 Entrance Theme 06 (wem 1070482653)', url: A + 'theme_2k26_06.ogg', artist: 'WWE 2K26', assign: [] },
    { id: '2k26_theme_07', name: '2K26 Entrance Theme 07 (wem 494504571)', url: A + 'theme_2k26_07.ogg', artist: 'WWE 2K26', assign: [] },
    { id: '2k26_theme_08', name: '2K26 Entrance Theme 08 (wem 838755165)', url: A + 'theme_2k26_08.ogg', artist: 'WWE 2K26', assign: [] },
    { id: '2k26_theme_09', name: '2K26 Entrance Theme 09 (wem 1021446560)', url: A + 'theme_2k26_09.ogg', artist: 'WWE 2K26', assign: [] },
    { id: '2k26_theme_10', name: '2K26 Entrance Theme 10 (wem 839200418)', url: A + 'theme_2k26_10.ogg', artist: 'WWE 2K26', assign: [] },
    { id: '2k26_theme_11', name: '2K26 Entrance Theme 11 (wem 897465410)', url: A + 'theme_2k26_11.ogg', artist: 'WWE 2K26', assign: [] },
    { id: '2k26_theme_12', name: '2K26 Entrance Theme 12 (wem 228803616)', url: A + 'theme_2k26_12.ogg', artist: 'WWE 2K26', assign: [] },
    { id: '2k26_theme_13', name: '2K26 Entrance Theme 13 (wem 551606098)', url: A + 'theme_2k26_13.ogg', artist: 'WWE 2K26', assign: [] },
    { id: '2k26_theme_14', name: '2K26 Entrance Theme 14 (wem 339287613)', url: A + 'theme_2k26_14.ogg', artist: 'WWE 2K26', assign: [] },
    { id: '2k26_theme_15', name: '2K26 Entrance Theme 15 (wem 513277290)', url: A + 'theme_2k26_15.ogg', artist: 'WWE 2K26', assign: [] },
    { id: '2k26_theme_16', name: '2K26 Entrance Theme 16 (wem 196348380)', url: A + 'theme_2k26_16.ogg', artist: 'WWE 2K26', assign: [] },
    { id: '2k26_theme_17', name: '2K26 Entrance Theme 17 (wem 525917398)', url: A + 'theme_2k26_17.ogg', artist: 'WWE 2K26', assign: [] },
    { id: '2k26_theme_18', name: '2K26 Entrance Theme 18 (wem 261428306)', url: A + 'theme_2k26_18.ogg', artist: 'WWE 2K26', assign: [] },
    { id: '2k26_theme_19', name: '2K26 Entrance Theme 19 (wem 721518150)', url: A + 'theme_2k26_19.ogg', artist: 'WWE 2K26', assign: [] },
    { id: '2k26_theme_20', name: '2K26 Entrance Theme 20 (wem 892417327)', url: A + 'theme_2k26_20.ogg', artist: 'WWE 2K26', assign: [] },
    { id: '2k26_theme_21', name: '2K26 Entrance Theme 21 (wem 557616688)', url: A + 'theme_2k26_21.ogg', artist: 'WWE 2K26', assign: [] },
    { id: '2k26_theme_22', name: '2K26 Entrance Theme 22 (wem 162299150)', url: A + 'theme_2k26_22.ogg', artist: 'WWE 2K26', assign: [] },
    { id: '2k26_theme_23', name: '2K26 Entrance Theme 23 (wem 225368356)', url: A + 'theme_2k26_23.ogg', artist: 'WWE 2K26', assign: [] },
    { id: '2k26_theme_24', name: '2K26 Entrance Theme 24 (wem 419486840)', url: A + 'theme_2k26_24.ogg', artist: 'WWE 2K26', assign: [] },
    { id: '2k26_theme_25', name: '2K26 Entrance Theme 25 (wem 422045628)', url: A + 'theme_2k26_25.ogg', artist: 'WWE 2K26', assign: [] },
    { id: '2k26_theme_26', name: '2K26 Entrance Theme 26 (wem 95914306)', url: A + 'theme_2k26_26.ogg', artist: 'WWE 2K26', assign: [] },
    { id: '2k26_theme_27', name: '2K26 Entrance Theme 27 (wem 301862964)', url: A + 'theme_2k26_27.ogg', artist: 'WWE 2K26', assign: [] },
    { id: '2k26_theme_28', name: '2K26 Entrance Theme 28 (wem 648054804)', url: A + 'theme_2k26_28.ogg', artist: 'WWE 2K26', assign: [] },
    { id: '2k26_theme_29', name: '2K26 Entrance Theme 29 (wem 142321458)', url: A + 'theme_2k26_29.ogg', artist: 'WWE 2K26', assign: [] },
    { id: '2k26_theme_30', name: '2K26 Entrance Theme 30 (wem 866726996)', url: A + 'theme_2k26_30.ogg', artist: 'WWE 2K26', assign: [] },
    { id: '2k26_theme_31', name: '2K26 Entrance Theme 31 (wem 842323976)', url: A + 'theme_2k26_31.ogg', artist: 'WWE 2K26', assign: [] },
    { id: '2k26_theme_32', name: '2K26 Entrance Theme 32 (wem 993801903)', url: A + 'theme_2k26_32.ogg', artist: 'WWE 2K26', assign: [] },
    { id: '2k26_theme_33', name: '2K26 Entrance Theme 33 (wem 262995508)', url: A + 'theme_2k26_33.ogg', artist: 'WWE 2K26', assign: [] },
    { id: '2k26_theme_34', name: '2K26 Entrance Theme 34 (wem 521193088)', url: A + 'theme_2k26_34.ogg', artist: 'WWE 2K26', assign: [] },
    { id: '2k26_theme_35', name: '2K26 Entrance Theme 35 (wem 690781352)', url: A + 'theme_2k26_35.ogg', artist: 'WWE 2K26', assign: [] },
    { id: '2k26_theme_36', name: '2K26 Entrance Theme 36 (wem 254482803)', url: A + 'theme_2k26_36.ogg', artist: 'WWE 2K26', assign: [] },
    { id: '2k26_theme_37', name: '2K26 Entrance Theme 37 (wem 374600101)', url: A + 'theme_2k26_37.ogg', artist: 'WWE 2K26', assign: [] },
    { id: '2k26_theme_38', name: '2K26 Entrance Theme 38 (wem 253221036)', url: A + 'theme_2k26_38.ogg', artist: 'WWE 2K26', assign: [] },
    { id: '2k26_theme_39', name: '2K26 Entrance Theme 39 (wem 252928542)', url: A + 'theme_2k26_39.ogg', artist: 'WWE 2K26', assign: [] },
    { id: '2k26_theme_40', name: '2K26 Entrance Theme 40 (wem 500274605)', url: A + 'theme_2k26_40.ogg', artist: 'WWE 2K26', assign: [] },
  ];

  /* ---------------- state ---------------- */
  var state = {
    enabled: true, unlocked: false, heat: 0, hitHeat: 0,
    entranceUntil: 0, lastTick: 0,
    played: { hits: 0, pops: 0, beds: 0, comm: 0, vo: 0, bell: 0, chants: 0 },
    commUntil: 0, commDuckUntil: 0, chantIdx: 0,
    failed: [],            // urls that errored (404s etc) — browser verification reads this
    hooks: { registerHit: false, crowdReaction: false, declareWinner: false, jukebox: false },
    themesRegistered: 0
  };
  try { var v = localStorage.getItem('bannon_audio2k_vol'); if (v !== null) NS._vol = Math.max(0, Math.min(1, parseFloat(v))); } catch (e) {}
  NS._vol = (typeof NS._vol === 'number' && isFinite(NS._vol)) ? NS._vol : 0.7;
  try { if (localStorage.getItem('bannon_audio2k_enabled') === '0') state.enabled = false; } catch (e) {}
  function log(){ try { console.log.apply(console, ['[Audio2K]'].concat([].slice.call(arguments))); } catch (e) {} }

  /* ---------------- audio elements ---------------- */
  var AudioCtor = (typeof Audio === 'function') ? Audio : null;
  function makeEl(url, loop){
    if (!AudioCtor) return null;
    var el = new AudioCtor();
    el.preload = 'auto';
    if (loop) el.loop = true;
    el.src = resolveAudioUrl(url);
    el.volume = 0;
    try { el.addEventListener('error', function(){ if (state.failed.indexOf(url) < 0) state.failed.push(url); }); } catch (e) {}
    return el;
  }
  // beds: one looping element per tier, volumes crossfaded by heat
  var beds = { quiet: null, med: null, loud: null };
  function bedEls(){
    if (!beds.quiet) beds.quiet = makeEl(CLIPS.bed_quiet, true);
    if (!beds.med)   beds.med   = makeEl(CLIPS.bed_med, true);
    if (!beds.loud)  beds.loud  = makeEl(CLIPS.bed_loud, true);
    return beds;
  }
  // v2: chant beds — one element cycling through the chant_bed clips,
  // fading in only at high heat (a second crowd layer over the beds).
  var chantEl = null, chantCur = -1;
  function chantElement(){
    if (!chantEl && CLIPS.chant_bed.length){
      chantEl = makeEl(CLIPS.chant_bed[0], false);
      chantCur = 0;
    }
    return chantEl;
  }
  function chantNext(){
    if (!CLIPS.chant_bed.length) return;
    state.chantIdx = (state.chantIdx + 1) % CLIPS.chant_bed.length;
    var url = CLIPS.chant_bed[state.chantIdx];
    try {
      chantEl.src = resolveAudioUrl(url);
      chantCur = state.chantIdx;
    } catch (e) {}
  }
  // one-shot pools (round-robin so overlaps never cut each other off)
  function makePool(urls, size){
    var els = [];
    for (var i = 0; i < size; i++) els.push(makeEl(urls[i % urls.length], false));
    return { els: els, i: 0, urls: urls };
  }
  var hitPool = null, popPool = null, commPool = null, voPool = null, bellPool = null;
  function playOne(pool, url, vol, rate){
    if (!pool) return false;
    var el = pool.els[pool.i % pool.els.length]; pool.i++;
    if (!el) return false;
    try {
      var src = resolveAudioUrl(url);
      if (el.src !== src) el.src = src;
      el.volume = Math.max(0, Math.min(1, vol * NS._vol));
      el.playbackRate = rate || 1;
      el.currentTime = 0;
      var p = el.play();
      if (p && p.catch) p.catch(function(){});
      return true;
    } catch (e) { return false; }
  }
  function pick(arr){ return arr[Math.floor(Math.random() * arr.length)]; }
  function jitter(base, amt){ return base * (1 - amt + Math.random() * 2 * amt); }

  /* ---------------- heat ---------------- */
  function clamp01(x){ return Math.max(0, Math.min(1, x)); }
  function smoothstep(a, b, x){ var t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); }
  function gameStateNow(){
    try { return (typeof gameState !== 'undefined') ? gameState : W.gameState; } catch (e) { return undefined; }
  }
  function computeHeat(){
    var h = 0;
    try { h = Math.max(h, W.__crowdHype || 0); } catch (e) {}
    try { if (W.Crowd && typeof W.Crowd.momentum === 'number') h = Math.max(h, clamp01((W.Crowd.momentum - 50) / 100) * 1.2); } catch (e) {}
    h = Math.max(h, state.hitHeat);
    return clamp01(h);
  }
  function bedTargets(heat){
    return {
      quiet: 1 - smoothstep(0.15, 0.45, heat),
      med:   smoothstep(0.15, 0.45, heat) * (1 - smoothstep(0.55, 0.85, heat)),
      loud:  smoothstep(0.55, 0.85, heat)
    };
  }

  /* ---------------- tick (beds follow heat + game state) ---------------- */
  function tick(){
    var now = Date.now();
    var dt = state.lastTick ? (now - state.lastTick) / 1000 : 0.15;
    state.lastTick = now;
    if (!state.enabled || !state.unlocked || !AudioCtor) return;
    // hit-heat decays (~0.1/s)
    state.hitHeat = Math.max(0, state.hitHeat - dt * 0.1);
    var target = computeHeat();
    state.heat += (target - state.heat) * Math.min(1, dt * 3); // smooth, no jumps
    var gs = gameStateNow();
    var inEntrance = now < state.entranceUntil;
    var active = (gs === 'fight') || inEntrance;
    var duck = inEntrance && gs !== 'fight' ? 0.35 : 1; // duck beds under entrance themes
    if (now < state.commDuckUntil) duck *= 0.3; // v2: duck beds under commentary lines
    var tg = bedTargets(state.heat);
    var b = bedEls();
    ['quiet', 'med', 'loud'].forEach(function(k){
      var el = b[k]; if (!el) return;
      var goal = active ? tg[k] * NS._vol * duck : 0;
      var cur = el.volume;
      var step = dt * 0.6; // ~1.5s full fade
      var next = (goal > cur) ? Math.min(goal, cur + step) : Math.max(goal, cur - step);
      el.volume = next;
      try {
        if (next > 0.005 && el.paused) { var p = el.play(); if (p && p.catch) p.catch(function(){}); state.played.beds++; }
        else if (next <= 0.005 && !el.paused) el.pause();
      } catch (e) {}
    });
    // v2: chant beds layer in at high heat (heat > 0.55), cycling clips
    try {
      var ce = chantElement();
      if (ce){
        var chantGoal = (active && state.heat > 0.55) ? smoothstep(0.55, 0.85, state.heat) * NS._vol * duck : 0;
        var cCur = ce.volume;
        var cStep = dt * 0.6;
        var cNext = (chantGoal > cCur) ? Math.min(chantGoal, cCur + cStep) : Math.max(chantGoal, cCur - cStep);
        ce.volume = cNext;
        if (cNext > 0.005 && ce.paused){
          if (ce.ended || ce.currentTime === 0) chantNext();
          var cp = ce.play(); if (cp && cp.catch) cp.catch(function(){});
          state.played.chants++;
        } else if (cNext <= 0.005 && !ce.paused) ce.pause();
      }
    } catch (e) {}
  }
  setInterval(function(){ try { tick(); } catch (e) {} }, 150);

  /* ---------------- gesture unlock ---------------- */
  function unlock(){ if (state.unlocked) return; state.unlocked = true; }
  ['pointerdown', 'touchstart', 'keydown'].forEach(function(ev){
    try { W.addEventListener(ev, unlock, { passive: true }); } catch (e) {}
  });

  /* ---------------- hits (registerHit wrap) ---------------- */
  function hitTier(move){
    var power = (move && typeof move.power === 'number') ? move.power : 50;
    var cat = move ? String(move.cat || '') : '';
    if (cat === 'THROW' || cat === 'GRAPPLE' || cat === 'FINISHER') return 'hit_heavy';
    if (power < 35) return 'hit_light';
    if (power < 70) return 'hit_med';
    return 'hit_heavy';
  }
  function onHitConnected(move){
    if (!state.enabled || !state.unlocked || !AudioCtor) return;
    if (!hitPool) hitPool = makePool(CLIPS.hit_heavy.concat(CLIPS.hit_med, CLIPS.hit_light), 4);
    var tier = hitTier(move);
    var power = (move && typeof move.power === 'number') ? move.power : 50;
    var vol = 0.55 + 0.45 * clamp01(power / 100);
    if (playOne(hitPool, pick(CLIPS[tier]), vol, jitter(1, 0.08))) state.played.hits++;
    state.hitHeat = Math.min(1, state.hitHeat + 0.18 + 0.2 * clamp01(power / 100));
    // v2: finishers / heavy connects can trigger a commentary stinger
    try {
      var cat2 = move ? String(move.cat || '') : '';
      if (cat2 === 'FINISHER' || (tier === 'hit_heavy' && Math.random() < 0.25)) playComm();
    } catch (e) {}
  }
  try {
    if (typeof W.registerHit === 'function' && !W.registerHit.__audio2k){
      var _rh = W.registerHit;
      W.registerHit = function(attacker, move){
        var before = false;
        try { before = !!(attacker && attacker.hitConnected); } catch (e) {}
        var r = _rh.apply(this, arguments);
        try {
          var after = !!(attacker && attacker.hitConnected);
          if (!before && after) onHitConnected(move);
        } catch (e) {}
        return r;
      };
      W.registerHit.__audio2k = 1;
      state.hooks.registerHit = true;
    }
  } catch (e) {}

  /* ---------------- crowd pops (crowdReaction wrap) ---------------- */
  function playPop(intensity){
    if (!state.enabled || !state.unlocked || !AudioCtor) return;
    if (!popPool) popPool = makePool([CLIPS.pop_small, CLIPS.pop_med, CLIPS.pop_big], 2);
    var url = intensity < 0.5 ? CLIPS.pop_small : (intensity < 0.8 ? CLIPS.pop_med : CLIPS.pop_big);
    if (intensity >= 0.9 && CLIPS.pop_huge) url = pick([].concat(CLIPS.pop_huge)); // v2/v6: huge pop tier (pool)
    // v2: huge pops sometimes come as a chant pop instead (crowd chanting)
    if (intensity >= 0.8 && CLIPS.chant_pop.length && Math.random() < 0.3) url = pick(CLIPS.chant_pop);
    var vol = 0.45 + 0.55 * clamp01(intensity);
    if (playOne(popPool, url, vol, jitter(1, 0.05))) state.played.pops++;
    state.hitHeat = Math.min(1, state.hitHeat + 0.3 * clamp01(intensity));
    // v2: huge pops can trigger a commentary stinger
    try { if (intensity >= 0.8) playComm(); } catch (e) {}
  }
  try {
    if (typeof W.crowdReaction === 'function' && !W.crowdReaction.__audio2k){
      var _cr = W.crowdReaction;
      W.crowdReaction = function(intensity){
        var r = _cr.apply(this, arguments);
        try { if (typeof intensity === 'number' && intensity > 0.3) playPop(intensity); } catch (e) {}
        return r;
      };
      W.crowdReaction.__audio2k = 1;
      state.hooks.crowdReaction = true;
    }
  } catch (e) {}

  /* ---------------- v2: commentary stingers ---------------- */
  // Content-unlabeled lines (hashed Wwise IDs, no transcripts): fired on big
  // moments with an 8 s cooldown so they stay rare. Beds duck while a line
  // plays (commDuckUntil, read by tick()).
  var COMM_COOLDOWN_MS = 8000, COMM_DUCK_MS = 4000;
  function playComm(){
    if (!state.enabled || !state.unlocked || !AudioCtor) return false;
    if (!CLIPS.comm.length) return false;
    var now = Date.now();
    if (now < state.commUntil) return false;
    if (!commPool) commPool = makePool(CLIPS.comm, 2);
    if (playOne(commPool, pick(CLIPS.comm), 0.9, 1)){
      state.played.comm++;
      state.commUntil = now + COMM_COOLDOWN_MS;
      state.commDuckUntil = now + COMM_DUCK_MS;
      return true;
    }
    return false;
  }
  /* ---------------- v2: ring bell ---------------- */
  function playBell(){
    if (!state.enabled || !state.unlocked || !AudioCtor) return false;
    if (!CLIPS.bell) return false;
    var bells = [].concat(CLIPS.bell);
    if (!bellPool) bellPool = makePool(bells, 1);
    if (playOne(bellPool, pick(bells), 0.9, 1)){ state.played.bell++; return true; }
    return false;
  }
  /* ---------------- v2: superstar VO (entrances) ---------------- */
  function playVO(){
    if (!state.enabled || !state.unlocked || !AudioCtor) return false;
    if (!CLIPS.vo.length) return false;
    if (!voPool) voPool = makePool(CLIPS.vo, 1);
    if (playOne(voPool, pick(CLIPS.vo), 0.85, 1)){ state.played.vo++; return true; }
    return false;
  }

  /* ---------------- winner pop (declareWinner wrap) ---------------- */
  try {
    if (typeof W.declareWinner === 'function' && !W.declareWinner.__audio2k){
      var _dw = W.declareWinner;
      W.declareWinner = function(w){
        var r = _dw.apply(this, arguments);
        try { state.hitHeat = 1; playBell(); playComm(); playPop(1); } catch (e) {}
        return r;
      };
      W.declareWinner.__audio2k = 1;
      state.hooks.declareWinner = true;
    }
  } catch (e) {}

  /* ---------------- jukebox attach (deferred: the jukebox IIFE runs after this module) ---------------- */
  function attachJukebox(){
    var jb = W.BANNON_JUKEBOX;
    if (!jb || state.hooks.jukebox) return !!state.hooks.jukebox;
    try {
      // FIX: callers already use playEntrance()/entranceFor() (Universe shell,
      // playEntrance/entranceOf) but the jukebox never exposed them, so
      // entrance themes silently never played. Add both.
      if (typeof jb.playEntrance !== 'function' && typeof jb.entrance === 'function'){
        jb.playEntrance = function(k){ return jb.entrance(k); };
      }
      if (typeof jb.entranceFor !== 'function'){
        jb.entranceFor = function(k){
          try {
            var cfg = (typeof jb.cfg === 'function') ? jb.cfg() : {};
            var id = cfg && cfg.entrance ? cfg.entrance[k] : null;
            if (id && typeof jb.trackById === 'function' && jb.trackById(id)) return id;
            if (typeof jb.pool === 'function'){
              var p = jb.pool('entrance');
              if (p && p.length) return p[0].id;
            }
          } catch (e) {}
          return null;
        };
      }
      // register 2K26 themes into the live DEFAULT_TRACKS array (the jukebox
      // builds its pools from it on every call, so pushed tracks join at once)
      if (THEMES.length && Array.isArray(jb.DEFAULT_TRACKS) && typeof jb.assignEntrance === 'function'){
        THEMES.forEach(function(t){
          var exists = jb.DEFAULT_TRACKS.some(function(x){ return x.id === t.id; });
          if (!exists){
            jb.DEFAULT_TRACKS.push({ id: t.id, name: t.name, url: t.url, cat: ['entrance', 'victory'], artist: t.artist || 'WWE 2K26' });
            state.themesRegistered++;
          }
          (t.assign || []).forEach(function(ck){ try { jb.assignEntrance(ck, t.id); } catch (e) {} });
        });
      }
      // duck the beds while an entrance theme plays
      if (typeof jb.entrance === 'function' && !jb.entrance.__audio2k){
        var _ent = jb.entrance;
        jb.entrance = function(k){
          state.entranceUntil = Date.now() + 30000;
          try { playVO(); } catch (e) {} // v2: superstar VO line on entrances
          return _ent.apply(this, arguments);
        };
        jb.entrance.__audio2k = 1;
        // keep the alias pointing at the wrapped entrance
        if (jb.playEntrance) jb.playEntrance = function(k){ return jb.entrance(k); };
      }
      state.hooks.jukebox = true;
      log('jukebox attached; themes registered:', state.themesRegistered);
      return true;
    } catch (e) { return false; }
  }
  var _jbTries = 0;
  var _jbTimer = setInterval(function(){
    try {
      if (attachJukebox() || ++_jbTries > 120){ clearInterval(_jbTimer); } // 60s max
    } catch (e) { clearInterval(_jbTimer); }
  }, 500);

  /* ---------------- public API ---------------- */
  NS.setVolume = function(v){ NS._vol = Math.max(0, Math.min(1, v)); try { localStorage.setItem('bannon_audio2k_vol', String(NS._vol)); } catch (e) {} return NS._vol; };
  NS.setEnabled = function(on){
    state.enabled = !!on;
    try { localStorage.setItem('bannon_audio2k_enabled', state.enabled ? '1' : '0'); } catch (e) {}
    if (!state.enabled){ ['quiet', 'med', 'loud'].forEach(function(k){ try { if (beds[k] && !beds[k].paused) beds[k].pause(); } catch (e) {} }); try { if (chantEl && !chantEl.paused) chantEl.pause(); } catch (e) {} }
    return state.enabled;
  };
  NS.heat = function(){ return state.heat; };
  NS.stats = function(){
    return { enabled: state.enabled, unlocked: state.unlocked, heat: +state.heat.toFixed(3),
      gameState: gameStateNow(), hooks: state.hooks, played: state.played,
      failed: state.failed.slice(), themesRegistered: state.themesRegistered, volume: NS._vol };
  };
  NS.playPop = playPop;               // manual trigger (verification)
  NS.playHit = function(tier){ onHitConnected({ power: tier === 'hit_heavy' ? 90 : tier === 'hit_med' ? 55 : 20, cat: '' }); };
  NS.playComm = playComm;             // v2: manual commentary trigger
  NS.playBell = playBell;             // v2: manual bell trigger
  NS.playVO = playVO;                 // v2: manual VO trigger
  NS._clips = CLIPS;
  NS._themes = THEMES;
  log('loaded (v7: 3 beds, 3 pops + huge, 7 hits, 3 chant beds, 2 chant pops, 48 comm, 6 VO, 8 bells; 40 2K26 themes)');
  return NS;
})();

