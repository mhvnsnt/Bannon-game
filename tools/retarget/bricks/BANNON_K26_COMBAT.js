// === BANNON_K26_COMBAT — BEGIN — canonical source: tools/retarget/bricks/BANNON_K26_COMBAT.js ===
// BANNON_K26_COMBAT — the 2K26 combat wiring (2026-11-22, working-game program lane (a)).
//
// CANONICAL SOURCE: this file. Do NOT hand-edit the brick inside
// BANNON_v150.html / BANNON_v150.src.html — edit here and re-run
// tools/retarget/inject_k26_combat.py, which injects this brick into both files.
//
// The 97 landed AnimIT 2K26 clips (PR #231) are DATA (assets/moves/clips/K26_*.json.jgz,
// baked by tools/retarget/bake_k26_direct.cjs via the direct converter k26-direct.js:
// every joint the source drives moves — fingers, toes, clavicles, all 3 spine segments).
// This brick is the ENGINE side: the grapple positions the clips drive, the strike pins
// that keep the 5 eye-checked 2K26 strikes from being overridden by variety rotation,
// the exact contact phases for those strikes, the reversal clip playback, the
// clothesline-victim hurt reactions, and the clipPool the warmer uses to prefetch them.
// No on-screen text of any kind is added here.
//
// WHAT IS WIRED (and what is deliberately not):
//   Strikes: the 5 eye-checked PASS strikes only (Toxin strike lane, RETARGET_REPORT.md
//     §5) — left hook, right overhand, overhand chop, back elbow to gut, sliding
//     clothesline — as _WIN window clips (the strike is a ~1 s window inside a longer
//     capture; the full clip would play at 3-7x over the attack window). The 6 CUT
//     strikes (mid kick, left straight, uppercut, running forearm, right elbow, kick to
//     supine head) have NO binding: the strike lane proved they are not strikes.
//   Grapples: 10 positions (4 existing re-bound, 6 new borrowed). Powerbomb 9 uses the
//     game's own native phase clips (a080 lift / a001 carry / a002 deliver); the rest
//     use LIFT/DLV segments split at the receiver's apex frame. SNATCH stays procedural.
//     2K26 is the base: a K26 binding overrides any mocap a brick put on a position
//     (the generic WRESTLING_CHOKESLAM, an AKI substitute) — but never the player's
//     own saved equip in localStorage BANNON_GRAPPLES.
//   Reversals: motion-40 (punch) + motion-825 (kick) REV clips play on the defender
//     when __tryReversal succeeds; the paired 825 victim clip plays on the attacker.
//     Ground reversals (23-27) are baked but unbound: __tryReversal refuses downed
//     defenders, so they need a ground-attack hook (follow-up).
//   Hurt reactions: clothesline victims only (the 5 paired VIC clips). The punch/chop/
//     elbow strikes have no paired receivers in the set — their victims keep the
//     procedural poseHurt.
//   Get-ups: none. No clean 2K26 get-up clip exists in the set (the clothesline
//     receivers who get up do it inside longer clips); the procedural get-up stands.
//   Entrance 65535: baked, not combat-wired (the entrance system owns it).
(function(){
  'use strict';
  if (typeof window === 'undefined') return;

  // ── 0. THE CLIP TABLE ─────────────────────────────────────────────────────
  // Names are K26_<MOTION>_<ROLE>_<HASH8> (+ _LIFT/_DLV_<HASH8> segments,
  // _WIN window clips). The segment suffix goes BEFORE the hash — that is the
  // baker's naming (k26-baked-manifest.json is the source of truth).
  // Roles from world-space FK + recovered FNV clip names (a=attacker, b=receiver);
  // the name side is authoritative where they conflict (11752 b091, 11704 b091).
  var GRAPPLES = {
    // existing positions, re-bound to the 2K26 clips (2K26 is the base: the K26
    // binding overrides any mocap a brick put here, never the player's saved equip)
    POWERBOMB:   { lift:'K26_50079_ATK_9E3A0591', carry:'K26_50079_ATK_9E557491',
                   deliver:'K26_50079_ATK_9E557391',
                   vLift:'K26_50079_VIC_3ED7D199', vCarry:'K26_50079_VIC_3EBCC299',
                   vDeliver:'K26_50079_VIC_3EBCBF99' },   // Powerbomb 9, native phases
    CHOKESLAM:   { lift:'K26_50199_ATK_LIFT_EFBEF315', deliver:'K26_50199_ATK_DLV_EFBEF315',
                   vLift:'K26_50199_VIC_LIFT_FA7AB72F', vDeliver:'K26_50199_VIC_DLV_FA7AB72F' },
    VERTICAL_SUPLEX: { lift:'K26_4022_ATK_LIFT_5C4DB777', deliver:'K26_4022_ATK_DLV_5C4DB777',
                   vLift:'K26_4022_VIC_LIFT_A7904B6E', vDeliver:'K26_4022_VIC_DLV_A7904B6E' },
    BACK_SUPLEX: { lift:'K26_15409_ATK_LIFT_05F95E44', deliver:'K26_15409_ATK_DLV_05F95E44',
                   vLift:'K26_15409_VIC_LIFT_50681A2C', vDeliver:'K26_15409_VIC_DLV_50681A2C' }
  };
  var NEW_POSITIONS = [
    // [key, borrowFrom, label, delivery, basePow, lift0, land, liftDur, rear/back, clips]
    ['POWERBOMB_3', 'POWERBOMB', 'POWERBOMB 3', 'slam', 108, -0.15, 'seat', 1.15, null,
      { lift:'K26_50005_ATK_LIFT_3F0EEAFD', deliver:'K26_50005_ATK_DLV_3F0EEAFD',
        vLift:'K26_50005_VIC_LIFT_89E4FEF5', vDeliver:'K26_50005_VIC_DLV_89E4FEF5' }],
    ['POWERBOMB_16', 'POWERBOMB', 'POWERBOMB 16', 'slam', 108, -0.15, 'seat', 1.15, null,
      { lift:'K26_11753_ATK_LIFT_2EC4C909', deliver:'K26_11753_ATK_DLV_2EC4C909',
        vLift:'K26_11753_VIC_LIFT_CD791511', vDeliver:'K26_11753_VIC_DLV_CD791511' }],
    ['CHOKESLAM_2', 'CHOKESLAM', 'CHOKESLAM 2', 'slam', 112, 0.0, 'back', 0.80, null,
      { lift:'K26_50378_ATK_LIFT_227EDA00', deliver:'K26_50378_ATK_DLV_227EDA00',
        vLift:'K26_50378_VIC_LIFT_6C8115E8', vDeliver:'K26_50378_VIC_DLV_6C8115E8' }],
    ['CHOKESLAM_4', 'CHOKESLAM', 'CHOKESLAM 4', 'slam', 112, 0.0, 'back', 0.80, null,
      { lift:'K26_50552_ATK_LIFT_4535B296', deliver:'K26_50552_ATK_DLV_4535B296',
        vLift:'K26_50552_VIC_LIFT_E59CFE9E', vDeliver:'K26_50552_VIC_DLV_E59CFE9E' }],
    ['SUPLEX_11', 'VERTICAL_SUPLEX', 'SUPLEX 11', 'slam', 100, 0.0, 'back', 0.68, null,
      { lift:'K26_11752_ATK_LIFT_E8F92FF7', deliver:'K26_11752_ATK_DLV_E8F92FF7',
        vLift:'K26_11752_VIC_LIFT_489163EE', vDeliver:'K26_11752_VIC_DLV_489163EE' }],
    ['DOUBLE_CHOKESLAM', 'CHOKESLAM', 'DOUBLE CHOKESLAM', 'slam', 116, 0.0, 'back', 0.80, null,
      { lift:'K26_1294_ATK_LIFT_A9338FF6', deliver:'K26_1294_ATK_DLV_A9338FF6',
        vLift:'K26_1294_VIC_LIFT_B3EF5411', vDeliver:'K26_1294_VIC_DLV_B3EF5411' }]
      // 1294 is a 1-attacker-2-victim move; the second victim clip
      // (K26_1294_VIC_FEC54808) needs a 2-victim system — follow-up.
  ];
  // Strike pins: move name (normalized) -> _WIN clip. Same rule as the AKI pin:
  // these moves have an EXACT authored 2K26 animation; variety rotation must not
  // substitute a different-looking move for them. A manual equip always wins.
  // The name table covers the moves whose NAME identifies the motion (the
  // library's flavor names, the derived running names); the limb/trajectory
  // table below covers the customMoves strikes, whose names are flavor too
  // (SCORPIO HOOK, BODY HOOK, GAZELLE HOOK are all the same left hook).
  var K26_PIN = {
    'OVERHAND_BOMB': 'K26_40_ATK_A872E43D_WIN',
    'KNIFE_EDGE_CHOP_CORNER': 'K26_4662_ATK_17926A6C_WIN',
    'KNIFE_EDGE_CHOP': 'K26_4662_ATK_17926A6C_WIN',
    'BACK_ELBOW': 'K26_133_ATK_A4ABFD99_WIN',
    'BACK_ELBOW_CORNER': 'K26_133_ATK_A4ABFD99_WIN',
    'RUNNING_LARIAT': 'K26_11704_ATK_650300B7_WIN',
    'RUNNING_SCORPIO_LARIAT': 'K26_11704_ATK_650300B7_WIN'
  };
  // Limb + trajectory pins: the clip is the motion, and any move with the same
  // limb + trajectory IS that motion. (LEFT HOOK, HOOK) is the left-hook clip
  // for SCORPIO HOOK, BODY HOOK, GAZELLE HOOK, CHECK HOOK and LIVER SHOT alike;
  // (RIGHT CROSS, OVERHAND) is the overhand for OVERHAND BOMB and HAMMERFIST.
  // Ground moves are excluded — a standing overhand on a ground pound would
  // look wrong. The chop has no limb/traj slot (there is no CHOP limb; it is
  // right-handed, so a (RIGHT CROSS, HOOK) match would steal LEAD BACKFIST)
  // and stays name-only.
  var K26_BY_LIMB = {
    'LEFT HOOK|HOOK': { clip:'K26_40_ATK_5D92D846_WIN', t:0.5667, limb:'LEFT HOOK' },
    'RIGHT CROSS|OVERHAND': { clip:'K26_40_ATK_A872E43D_WIN', t:0.5667, limb:'RIGHT CROSS' },
    'ELBOW|HOOK': { clip:'K26_133_ATK_A4ABFD99_WIN', t:0.5, limb:'ELBOW' }
  };
  // Exact contact phases for the _WIN strikes (contact frame inside the window,
  // measured by the strike lane on world-space signals — never hips/chest-frame
  // peaks). The multi-hit path fires at these phases instead of the generic
  // 0.42-0.58 window, so the hit lands when the limb actually arrives.
  // The chop is RIGHT-handed (FK: right fist 42.3 cm forward at contact vs
  // 6.2 cm left), so its contact limb is RIGHT CROSS, not LEFT JAB.
  var K26_CONTACTS = {
    'LEFT HOOK': [{ t:0.5667, limb:'LEFT HOOK' }],
    'OVERHAND BOMB': [{ t:0.5667, limb:'RIGHT CROSS' }],
    'KNIFE-EDGE CHOP \u00b7 CORNER': [{ t:0.5, limb:'RIGHT CROSS' }],
    'KNIFE-EDGE CHOP': [{ t:0.5, limb:'RIGHT CROSS' }],
    'Knife-Edge Chop': [{ t:0.5, limb:'RIGHT CROSS' }],
    'BACK ELBOW': [{ t:0.5, limb:'ELBOW' }],
    'BACK ELBOW \u00b7 CORNER': [{ t:0.5, limb:'ELBOW' }],
    'RUNNING LARIAT': [{ t:0.1778, limb:'RIGHT CROSS' }],
    'RUNNING SCORPIO LARIAT': [{ t:0.1778, limb:'RIGHT CROSS' }]
  };
  // Reversal pools (full clips, played on the defender when __tryReversal succeeds).
  var REV_PUNCH = ['K26_40_REV_A86BD03D', 'K26_40_REV_5D994646', 'K26_40_REV_5D8F5646', 'K26_40_REV_5D95D846'];
  var REV_KICK = ['K26_825_REV_07367660', 'K26_825_REV_08DB847A', 'K26_825_REV_08DF0A7A',
    'K26_825_REV_08E28F7A', 'K26_825_REV_08E2907A', 'K26_825_REV_1064A060', 'K26_825_REV_1A91487A',
    'K26_825_REV_FE26CC60', 'K26_825_REV_FE26CD60', 'K26_825_REV_FE2A5260', 'K26_825_REV_FE2DB860',
    'K26_825_REV_FFD2E37A', 'K26_825_REV_FFD2E47A', 'K26_825_REV_FFD2E67A'];
  // The one paired kick reversal: FFD2E47A is the reverser, 07367460 the kicker dumped.
  var REV_KICK_PAIR = { 'K26_825_REV_FFD2E47A': 'K26_825_VIC_07367460' };
  // Clothesline-victim hurt reactions (played on the victim when a K26 clothesline lands).
  var CLOTHESLINE_VIC = ['K26_11704_VIC_1A3072C0', 'K26_18152_VIC_92D5C5C4',
    'K26_18152_VIC_92D5C4C4', 'K26_18152_VIC_92D5C7C4', 'K26_11706_VIC_9DF8EB08'];
  var ST = { pinsFired: 0, reversalsPlayed: 0, reactionsPlayed: 0, playCalls: 0, missing: {} };

  // Every baked K26 clip (150: 97 full + 48 LIFT/DLV segments + 5 _WIN windows).
  // BANNON_WARM prefetches this pool at match start so the clips are resident
  // before any strike/grapple/reversal reaches for them.
  var CLIP_POOL = [
    'K26_11704_ATK_64FF7AB7', 'K26_11704_ATK_650300B7', 'K26_11704_ATK_650300B7_WIN', 'K26_11704_ATK_651AEBB7',
    'K26_11704_VIC_1A1561C0', 'K26_11704_VIC_1A3072C0', 'K26_11706_ATK_BD036323', 'K26_11706_ATK_BD06C923',
    'K26_11706_VIC_9DF8EB08', 'K26_11752_ATK_DLV_E8F92FF7', 'K26_11752_ATK_DLV_E917C4F7', 'K26_11752_ATK_E8F92FF7',
    'K26_11752_ATK_E917C4F7', 'K26_11752_ATK_LIFT_E8F92FF7', 'K26_11752_ATK_LIFT_E917C4F7', 'K26_11752_VIC_4872EEEE',
    'K26_11752_VIC_489163EE', 'K26_11752_VIC_DLV_4872EEEE', 'K26_11752_VIC_DLV_489163EE', 'K26_11752_VIC_LIFT_4872EEEE',
    'K26_11752_VIC_LIFT_489163EE', 'K26_11753_ATK_2EA65409', 'K26_11753_ATK_2EC4C909', 'K26_11753_ATK_DLV_2EA65409',
    'K26_11753_ATK_DLV_2EC4C909', 'K26_11753_ATK_LIFT_2EA65409', 'K26_11753_ATK_LIFT_2EC4C909', 'K26_11753_VIC_CD791511',
    'K26_11753_VIC_CD97AA11', 'K26_11753_VIC_DLV_CD791511', 'K26_11753_VIC_DLV_CD97AA11', 'K26_11753_VIC_LIFT_CD791511',
    'K26_11753_VIC_LIFT_CD97AA11', 'K26_1294_ATK_A9338FF6', 'K26_1294_ATK_DLV_A9338FF6', 'K26_1294_ATK_LIFT_A9338FF6',
    'K26_1294_VIC_B3EF5411', 'K26_1294_VIC_DLV_B3EF5411', 'K26_1294_VIC_FEC54808', 'K26_1294_VIC_LIFT_B3EF5411',
    'K26_130_ATK_3AF6984C', 'K26_130_ATK_3B0E224C', 'K26_130_VIC_85E43443', 'K26_130_VIC_85E43643',
    'K26_132_ATK_3DE78AB6', 'K26_132_ATK_3E067FB6', 'K26_132_ATK_48A34DD0', 'K26_132_ATK_48A34ED0',
    'K26_133_ATK_70B2E1B2', 'K26_133_ATK_A4ABFD99', 'K26_133_ATK_A4ABFD99_WIN', 'K26_133_ATK_A4AC0099',
    'K26_133_ATK_ADC23899', 'K26_15409_ATK_05F95E44', 'K26_15409_ATK_DLV_05F95E44', 'K26_15409_ATK_LIFT_05F95E44',
    'K26_15409_VIC_50681A2C', 'K26_15409_VIC_DLV_50681A2C', 'K26_15409_VIC_LIFT_50681A2C', 'K26_18152_ATK_DDA4CDBB',
    'K26_18152_ATK_DDA4CEBB', 'K26_18152_ATK_DDA4CFBB', 'K26_18152_ATK_DDA853BB', 'K26_18152_ATK_DDBFBDBB',
    'K26_18152_ATK_DDBFBEBB', 'K26_18152_ATK_DDBFBFBB', 'K26_18152_VIC_92D5C4C4', 'K26_18152_VIC_92D5C5C4',
    'K26_18152_VIC_92D5C7C4', 'K26_23_REV_5CD13FDC', 'K26_24_REV_0E6B46B7', 'K26_25_REV_598AD772',
    'K26_26_REV_2045A063', 'K26_27_REV_57F7EF08', 'K26_4022_ATK_5C4DB777', 'K26_4022_ATK_DLV_5C4DB777',
    'K26_4022_ATK_LIFT_5C4DB777', 'K26_4022_VIC_A7904B6E', 'K26_4022_VIC_DLV_A7904B6E', 'K26_4022_VIC_LIFT_A7904B6E',
    'K26_40_ATK_5D92D846', 'K26_40_ATK_5D92D846_WIN', 'K26_40_ATK_A872E43D', 'K26_40_ATK_A872E43D_WIN',
    'K26_40_REV_5D8F5646', 'K26_40_REV_5D95D846', 'K26_40_REV_5D994646', 'K26_40_REV_A86BD03D',
    'K26_4662_ATK_17926A6C', 'K26_4662_ATK_17926A6C_WIN', 'K26_50005_ATK_3F0EEAFD', 'K26_50005_ATK_DLV_3F0EEAFD',
    'K26_50005_ATK_LIFT_3F0EEAFD', 'K26_50005_VIC_89E4FEF5', 'K26_50005_VIC_DLV_89E4FEF5', 'K26_50005_VIC_LIFT_89E4FEF5',
    'K26_50079_ATK_9E3A0591', 'K26_50079_ATK_9E557291', 'K26_50079_ATK_9E557391', 'K26_50079_ATK_9E557491',
    'K26_50079_ATK_9E557591', 'K26_50079_ATK_DLV_9E557591', 'K26_50079_ATK_LIFT_9E557591', 'K26_50079_VIC_3EBCBF99',
    'K26_50079_VIC_3EBCC099', 'K26_50079_VIC_3EBCC199', 'K26_50079_VIC_3EBCC299', 'K26_50079_VIC_3ED7D199',
    'K26_50079_VIC_DLV_3EBCC199', 'K26_50079_VIC_LIFT_3EBCC199', 'K26_50199_ATK_DLV_EFBEF315', 'K26_50199_ATK_EFBEF315',
    'K26_50199_ATK_LIFT_EFBEF315', 'K26_50199_VIC_DLV_FA7AB72F', 'K26_50199_VIC_FA7AB72F', 'K26_50199_VIC_LIFT_FA7AB72F',
    'K26_50378_ATK_227EDA00', 'K26_50378_ATK_DLV_227EDA00', 'K26_50378_ATK_LIFT_227EDA00', 'K26_50378_VIC_6C8115E8',
    'K26_50378_VIC_DLV_6C8115E8', 'K26_50378_VIC_LIFT_6C8115E8', 'K26_50552_ATK_4535B296', 'K26_50552_ATK_DLV_4535B296',
    'K26_50552_ATK_LIFT_4535B296', 'K26_50552_VIC_DLV_E59CFE9E', 'K26_50552_VIC_E59CFE9E', 'K26_50552_VIC_LIFT_E59CFE9E',
    'K26_54_ATK_FB7035FF', 'K26_54_ATK_FB73B9FF', 'K26_54_ATK_FB73BAFF', 'K26_54_ATK_FB73BBFF',
    'K26_54_ATK_FB73BDFF', 'K26_65535_ENT_C67E01B1', 'K26_825_REV_07367660', 'K26_825_REV_08DB847A',
    'K26_825_REV_08DF0A7A', 'K26_825_REV_08E28F7A', 'K26_825_REV_08E2907A', 'K26_825_REV_1064A060',
    'K26_825_REV_1A91487A', 'K26_825_REV_FE26CC60', 'K26_825_REV_FE26CD60', 'K26_825_REV_FE2A5260',
    'K26_825_REV_FE2DB860', 'K26_825_REV_FFD2E37A', 'K26_825_REV_FFD2E47A', 'K26_825_REV_FFD2E67A',
    'K26_825_VIC_07367460', 'K26_825_VIC_07367560'
  ];

  // ── 1. ONE-SHOT CLIP PLAYER (the BANNON_TAUNTS pattern) ───────────────────
  // A clip plays on a fighter for its own duration, overriding the procedural
  // pose each frame (applied AFTER updateProcedural, so the clip wins). It is
  // cleared the moment the fighter starts an attack/grapple or goes ragdoll,
  // so a stale reaction can never override combat.
  function resident(name){
    try{ return (typeof STUDIO !== 'undefined' && STUDIO.clips && STUDIO.clips[name]) || null; }
    catch(e){ return null; }
  }
  function playClip(f, clipName, kind){
    if (!f || f.ragdoll) return false;
    var c = resident(clipName);
    if (!c){
      ST.missing[clipName] = (ST.missing[clipName] || 0) + 1;
      try{ if (typeof window.loadClipFor === 'function') window.loadClipFor(clipName); }catch(e){}
      return false;   // fetch it for next time — never block this beat on a request
    }
    var dur = c.duration || c.dur || 1.2;
    f._k26Play = { clip: c, t: 0, dur: Math.max(0.35, Math.min(dur, 3.2)), kind: kind || 'k26' };
    return true;
  }
  function stepPlay(f, dt){
    var p = f._k26Play; if (!p) return;
    if (f.ragdoll || f.state === 'attack' || f.state === 'grab' || f.state === 'deliver' || f.state === 'grabbed'){
      f._k26Play = null; return;
    }
    p.t += dt;
    var k = Math.min(1, p.t / p.dur);
    try{
      if (typeof window.studioApplyClipPose === 'function'){
        window.studioApplyClipPose(f, p.clip, k);
        ST.playCalls++;
      }
    }catch(e){}
    if (k >= 1) f._k26Play = null;
  }

  // ── 2. GRAPPLE POSITIONS ──────────────────────────────────────────────────
  // Each new position borrows the liftPoses + slave of the nearest existing
  // position (the grab-phase poses are procedural; the LIFT/CARRY/DELIVER are
  // the 2K26 clips, bound via .mocap). Same borrow-by-reference rule as the
  // AKI brick: nothing mutates liftPoses at runtime, so sharing is safe.
  //
  // BINDING RULE (2K26 is the base): a K26 binding OVERRIDES any mocap a
  // brick put on the position (the generic WRESTLING_CHOKESLAM, an AKI
  // substitute) — but NEVER the player's own saved equip. The engine applies
  // the saved equips from localStorage BANNON_GRAPPLES to the table at load,
  // so a position whose key is in that map with a mocap is the player's
  // choice and is left alone; anything else in the table came from a brick
  // this session and yields to 2K26.
  function manualEquips(){
    try{ return JSON.parse(localStorage.getItem('BANNON_GRAPPLES') || 'null') || {}; }
    catch(e){ return {}; }
  }
  function mocapOf(g){
    var m = { DELIVER: g.deliver, v: { DELIVER: g.vDeliver } };
    if (g.lift){ m.LIFT = g.lift; }
    if (g.carry){ m.CARRY = g.carry; }
    if (g.vLift){ m.v.LIFT = g.vLift; }
    if (g.vCarry){ m.v.CARRY = g.vCarry; }
    return m;
  }
  function addPositions(){
    try{
      if (typeof GRAPPLE_POSITIONS === 'undefined') return false;
      var G = GRAPPLE_POSITIONS, n = 0;
      var manual = manualEquips();
      // existing positions: K26 wins over brick bindings, never over the player
      for (var key in GRAPPLES){
        if (!G[key]) continue;
        if (manual[key] && manual[key].mocap) continue;
        G[key].mocap = mocapOf(GRAPPLES[key]); n++;
      }
      // new variant positions
      NEW_POSITIONS.forEach(function(row){
        var key = row[0], model = row[1];
        if (manual[key] && manual[key].mocap) return;
        if (G[key]){
          // the position already exists (base or another brick) — rebind its
          // mocap to the 2K26 clips instead of skipping it
          G[key].mocap = mocapOf(row[9]); n++;
          return;
        }
        if (!G[model]) return;
        var p = { label: row[2], off: 0.14, oppYaw: Math.PI,
                  delivery: row[3], basePow: row[4],
                  lift0: row[5], land: row[6], liftDur: row[7],
                  liftPoses: G[model].liftPoses, slave: G[model].slave,
                  mocap: mocapOf(row[9]) };
        // spacing + facing come from the borrowed model (the source pose is
        // what the clip was captured against, not a fresh guess)
        if (G[model].off != null) p.off = G[model].off;
        if (G[model].oppYaw != null) p.oppYaw = G[model].oppYaw;
        if (row[8] === 'rear'){ p.rear = true; p.back = true; }
        G[key] = p; n++;
      });
      return n;
    }catch(e){ return 0; }
  }

  // ── 3. STRIKE PIN + CONTACT PHASES ────────────────────────────────────────
  function _normName(n){ return String(n || '').toUpperCase().replace(/[^A-Z0-9]+/g, '_').replace(/^_+|_+$/g, ''); }
  // NOTE (run 5): an earlier revision gated the pin on _hasManualEquip, a
  // grapple-position check (resolveGrapPos on the move + the saved moveset).
  // That is a category error for strikes — resolveGrapPos on a strike returns
  // a bogus position, and if the fighter's seeded set has that position the
  // pin silently skips (OVERHAND BOMB + RUNNING SCORPIO LARIAT in run 5; the
  // combat-map pin still played the right clip, so the strikes landed, but
  // _k26LastClip went stale). The pin tables are strikes only — the grapple
  // bindings carry their own manual-equip exception in addPositions. A
  // player's strike equip is a choice of CAPTURE for the same motion, and the
  // 2K26 capture is the base, so the pin always fires.
  function pinResolver(){
    try{
      if (typeof window.__resolveMoveClip !== 'function') return false;
      if (window.__resolveMoveClip.__k26Pinned) return true;
      var orig = window.__resolveMoveClip;
      var w = function(f, m){
        var pinned = null, contact = null;
        if (m && m.name){
          pinned = K26_PIN[_normName(m.name)] || null;
          if (pinned){
            // contact phase for the named pin, from the static table if the
            // move's own name is in it, else from the clip's spec
            var c = K26_CONTACTS[m.name];
            if (c) contact = c;
          }
        }
        if (!pinned && m && m.limb && m.traj){
          var cat = String(m.cat || m.kind || '').toUpperCase();
          if (cat !== 'GROUND' && cat !== 'DIVE'){
            var spec = K26_BY_LIMB[String(m.limb).toUpperCase() + '|' + String(m.traj).toUpperCase()];
            if (spec){ pinned = spec.clip; contact = [{ t:spec.t, limb:spec.limb }]; }
          }
        }
        if (pinned){
          ST.pinsFired++;
          try{ if (f) f._k26LastClip = pinned; }catch(e){}   // the hurt-reaction hook reads this
          // The contact phase is a property of the clip — set it for THIS
          // move name, whatever its case, so the multi-hit path fires when
          // the limb actually arrives.
          if (contact){
            try{
              window.__authoredHits = window.__authoredHits || {};
              window.__authoredHits[m.name] = contact;
            }catch(e){}
          }
          return pinned;
        }
        return orig(f, m);
      };
      w.__k26Pinned = true;
      // Propagate the inner wrappers' guards (the variant brick does the same
      // for __akiPinned): AKI's + the variant brick's pin functions can RE-RUN
      // mid-match, and if they don't see their flag on the current resolver
      // they re-wrap OUTSIDE this one — shadowing the pin for every move they
      // match (run 6: OVERHAND BOMB + RUNNING SCORPIO LARIAT showed a stale
      // _k26LastClip while hook/elbow/chop pinned correctly). With the flags
      // propagated, a re-run returns early and this wrapper stays outermost.
      if (orig.__akiPinned) w.__akiPinned = true;
      if (orig.__variantPinned) w.__variantPinned = true;
      window.__resolveMoveClip = w;
      return true;
    }catch(e){ return false; }
  }
  function pinContacts(){
    // The pin guarantees the K26 clip plays, so the contact phase is a property
    // of the clip, not of whatever the move data said for a different capture.
    try{
      window.__authoredHits = window.__authoredHits || {};
      for (var name in K26_CONTACTS) window.__authoredHits[name] = K26_CONTACTS[name];
      return true;
    }catch(e){ return false; }
  }

  // ── 4. REVERSAL CLIPS ─────────────────────────────────────────────────────
  // __tryReversal succeeds -> the defender plays a REV clip (punch or kick by
  // the incoming limb); the paired kick victim plays on the attacker when the
  // paired reversal is picked. The game effect (stumble, momentum) is unchanged.
  function playReversal(def, atk){
    try{
      if (!def || !atk) return false;
      var m = atk.attackData;
      var limb = ((m && m.limb) || '').toUpperCase();
      var pool = (/KICK/.test(limb)) ? REV_KICK : REV_PUNCH;
      var clip = pool[Math.floor(Math.random() * pool.length)];
      var ok = playClip(def, clip, 'reversal');
      if (ok){
        ST.reversalsPlayed++;
        var vic = REV_KICK_PAIR[clip];
        if (vic) playClip(atk, vic, 'reversal-victim');
      }
      return ok;
    }catch(e){ return false; }
  }
  function hookReversal(){
    try{
      if (typeof window.__tryReversal !== 'function') return false;
      if (window.__tryReversal.__k26) return true;
      var orig = window.__tryReversal;
      var w = function(def){
        var atk = def && def.opponent && def.opponent();
        var r = orig.apply(this, arguments);
        if (r) playReversal(def, atk);
        return r;
      };
      w.__k26 = true;
      window.__tryReversal = w;
      return true;
    }catch(e){ return false; }
  }

  // ── 4b. RESOLVE THE CLIP AT ATTACK START (rev 5) ──────────────────────────
  // poseAttack re-resolves the clip every frame (line ~6350), and for
  // hook/elbow/chop that works — but the overhand's moveClip stayed null
  // across runs 5/6/7 and the lariat's came up "Climbing A Rope", i.e. the
  // pin never ran for those attacks even though the direct-resolver probe
  // (run 7) returns the right K26 clip for both. Whatever path those
  // attacks take, it does not reach the poseAttack resolution. startAttack
  // is the choke point for ALL attacks, so resolve the clip here: the
  // pinned resolver runs once per attack, the K26 clip lands on the move
  // object before any pose path runs, and poseAttack's per-frame
  // re-resolution stays idempotent (same clip). Grapples don't use
  // startAttack, so this touches strikes only.
  function hookStartAttack(){
    try{
      if (typeof Fighter !== 'function' || !Fighter.prototype
          || typeof Fighter.prototype.startAttack !== 'function') return false;
      if (Fighter.prototype.startAttack.__k26) return true;
      var orig = Fighter.prototype.startAttack;
      var w = function(move){
        var r = orig.apply(this, arguments);
        if (r && move){
          try{
            var c = window.__resolveMoveClip ? window.__resolveMoveClip(this, move) : null;
            if (c) move.clip = c;
          }catch(e){}
        }
        return r;
      };
      w.__k26 = true;
      Fighter.prototype.startAttack = w;
      return true;
    }catch(e){ return false; }
  }

  // ── 5. HURT REACTIONS (clothesline victims) ───────────────────────────────
  // registerHit is a bare function in the engine scope, not on window, so this
  // brick cannot wrap it. The hurt reaction arms from the per-frame ticker
  // instead: in the first 0.15 s of a 'hurt'/'stumble' state, if the opponent's
  // last resolved clip is the K26 sliding clothesline, the victim plays a
  // paired clothesline-victim clip instead of the procedural poseHurt. (The
  // _k26Play check keeps it to one clip per entry — the reaction outlasts the
  // 0.15 s gate, and the gate keeps it from re-firing on a later hurt state
  // from a different move.) Other K26 strikes have no paired receivers in the
  // set — their victims keep the procedural reaction.
  function maybeReact(f){
    try{
      if (!f || f._k26Play) return;
      if (f.state !== 'hurt' && f.state !== 'stumble') return;
      if ((f.stateTime || 0) >= 0.15) return;
      var opp = f.opponent && f.opponent();
      if (!opp || opp._k26LastClip !== 'K26_11704_ATK_650300B7_WIN') return;
      var clip = CLOTHESLINE_VIC[Math.floor(Math.random() * CLOTHESLINE_VIC.length)];
      if (playClip(f, clip, 'hurt')) ST.reactionsPlayed++;
    }catch(e){}
  }

  // ── 6. THE TICKER + WIRING ────────────────────────────────────────────────
  function arm(n){
    try{
      if (typeof Fighter !== 'function' || !Fighter.prototype
          || typeof Fighter.prototype.updateProcedural !== 'function'){
        if (n < 300) setTimeout(function(){ arm(n + 1); }, 250);
        return false;
      }
      if (Fighter.prototype.updateProcedural.__k26) return true;
      var o2 = Fighter.prototype.updateProcedural;
      var w2 = function(dt){
        var r = o2.call(this, dt);
        try{ if (this._k26Play && !this.ragdoll) stepPlay(this, Math.min(dt || 0.016, 0.05)); }catch(e){}
        try{ maybeReact(this); }catch(e){}
        // Self-heal the resolver pin: if another brick re-wrapped
        // __resolveMoveClip outside this one mid-match (the run-6 re-wrap),
        // re-assert the pin so the K26 clips stay authoritative. Cheap —
        // one property read per frame; pinResolver() early-returns when the
        // flag is already set.
        try{ if (window.__resolveMoveClip && !window.__resolveMoveClip.__k26Pinned) pinResolver(); }catch(e){}
        return r;
      };
      w2.__k26 = true;
      Fighter.prototype.updateProcedural = w2;
      return true;
    }catch(e){
      if (n < 300) setTimeout(function(){ arm(n + 1); }, 250);
      return false;
    }
  }

  var okPos = addPositions();
  var okPin = pinResolver();
  var okContacts = pinContacts();
  var okRev = hookReversal();
  var okStart = hookStartAttack();
  var okArm = arm(0);

  // The retarget brick fills the BANNON_CLIPS2K26.toBannonClip seam, but nothing
  // ever called wireClips2K26() — the seam still returns {ok:false,
  // reason:'retarget-pending'} at runtime. The retarget brick is an IIFE, so
  // the function is NOT on window — it is exposed as
  // BANNON_RETARGET.wireClips2K26 (run 1 of the playtest proved the bare
  // window.wireClips2K26 call silently misses). This brick loads after the
  // retarget brick, so the call lands here; the retry covers a load-order
  // surprise.
  function wire2K26(){
    try{
      var R = window.BANNON_RETARGET;
      if (R && typeof R.wireClips2K26 === 'function'){
        var r = R.wireClips2K26();
        if (r && r.ok) return true;
      }
      if (typeof window.wireClips2K26 === 'function'){
        var r2 = window.wireClips2K26();
        if (r2 && r2.ok) return true;
      }
    }catch(e){}
    return false;
  }
  var okWire = wire2K26();
  if (!okWire) setTimeout(wire2K26, 1000);

  window.BANNON_K26_COMBAT = {
    positions: okPos, pin: okPin, contacts: okContacts, reversal: okRev,
    ticker: okArm, wired2K26: okWire,
    clipPool: function(){ return CLIP_POOL.slice(); },
    playClip: playClip,
    stats: function(){
      var G = (typeof GRAPPLE_POSITIONS !== 'undefined') ? GRAPPLE_POSITIONS : {};
      return {
        positionsBound: okPos,
        powerbombMocap: !!(G.POWERBOMB && G.POWERBOMB.mocap),
        chokeslamMocap: !!(G.CHOKESLAM && G.CHOKESLAM.mocap),
        verticalSuplexMocap: !!(G.VERTICAL_SUPLEX && G.VERTICAL_SUPLEX.mocap),
        backSuplexMocap: !!(G.BACK_SUPLEX && G.BACK_SUPLEX.mocap),
        powerbomb3: !!G.POWERBOMB_3, powerbomb16: !!G.POWERBOMB_16,
        chokeslam2: !!G.CHOKESLAM_2, chokeslam4: !!G.CHOKESLAM_4,
        suplex11: !!G.SUPLEX_11, doubleChokeslam: !!G.DOUBLE_CHOKESLAM,
        resolverPinned: !!(window.__resolveMoveClip && window.__resolveMoveClip.__k26Pinned),
        reversalHooked: !!(window.__tryReversal && window.__tryReversal.__k26),
        startAttackHooked: !!((typeof Fighter !== 'undefined') && Fighter.prototype && Fighter.prototype.startAttack && Fighter.prototype.startAttack.__k26),
        wired2K26: okWire,
        pinsFired: ST.pinsFired, reversalsPlayed: ST.reversalsPlayed,
        reactionsPlayed: ST.reactionsPlayed, playCalls: ST.playCalls,
        missingClips: ST.missing, poolSize: CLIP_POOL.length
      };
    }
  };
  try{ console.log('%c[BANNON_K26_COMBAT] 2K26 combat wired (' + okPos + ' positions, strike pins live)', 'color:#7CFC00'); }catch(e){}
})();
// === BANNON_K26_COMBAT — END ===
