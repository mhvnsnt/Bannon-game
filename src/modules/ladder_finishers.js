/* ===== BANNON_LADDER_FINISHERS — WWE 2K25 ladder finishers, pulled back =====
 *
 * WHAT THIS IS. WWE 2K25 was the LAST WWE game with finishers off the ladder —
 * "You can now perform Finishers and Signatures from the top of the Ladder
 * like in the old games!" (The SmackDown Hotel, WWE 2K25 hub). WWE 2K26
 * removed them: the full named 2K26 move catalogue (14,999 entries, from the
 * real 2K26 v1.06 files) contains 26 ladder moves and ZERO ladder finishers,
 * and the 358-slot 2K26 moveset model has no ladder-finisher slot. Full
 * research + sources: docs/LADDER_FINISHERS.md.
 *
 * THE MECHANIC (2K25 rules, from GameRant's 2K25 ladder guide + SmackDown
 * Hotel): climb the ladder (RB/R1), press RB/R1 again at the top to STAND
 * ATOP it, then with a finisher stored press the finisher input (RT+A /
 * R2+X). Two variants, both implemented here:
 *
 *   A. ON-LADDER FINISHER — the opponent climbs the opposite side; both are
 *      at the top. Attacker hits their assigned ladder finisher (RKO,
 *      Rock Bottom class — grapple-type snap, never a jump-required move)
 *      and the opponent falls off the ladder.
 *   B. DIVING FINISHER — attacker stands atop the ladder, opponent PRONE on
 *      the mat below within dive range. Attacker performs their diving
 *      finisher (Swanton / Frog Splash / Moonsault class) onto them.
 *
 * 2K25 also allowed SIGNATURES from the ladder top; those are wired the same
 * way (MOD+jab, 50+ momentum, banks a finisher per the engine's signature
 * rule) and marked as such below.
 *
 * REAL vs RECONSTRUCTED — read this before claiming anything. The 2K25
 * ladder finisher is NOT a unique animation clip: it plays the wrestler's
 * assigned finisher animation from the ladder-top position. No 2K25 clip
 * bank is in hand (2K25 FitGirl v1.28 is staged, not downloaded — VM disk;
 * AnimIT decodes 2K26/K26 clips only, no K25 decoder exists), so there is
 * no 2K25 motion to decode. The delivery here is RECONSTRUCTED on Bannon's
 * own real systems: variant A = finisher-grade damage + ragdoll knock-off
 * the ladder (the grapple-hold system is deliberately bypassed — a hold
 * cannot be established on ladder rungs, and the 2K ladder finisher is a
 * snap, not a carry); variant B = the real startDive pipeline with the
 * wrestler's diving finisher type + a finisher damage premium at impact.
 * When the 2K25 files land, the motion layer can be swapped for a decoded
 * clip without touching the gate (see docs/LADDER_FINISHERS.md §6).
 *
 * HOOKS (all additive, all guarded — nothing in the engine is edited):
 *   - window.playerAttack: intercepted BEFORE the original. While the
 *     fighter is on the ladder the original returns early anyway
 *     (state==='climb' is its "busy" check), so without this hook the
 *     finisher input on a ladder does literally nothing.
 *   - Fighter.prototype.diveImpact: finisher top-up + presentation when
 *     the dive is a ladder finisher (flag set at trigger).
 *   - Fighter.prototype.diveCrash / exitAerial: clear the flag on a miss
 *     or an aborted aerial so a later normal dive never inherits it.
 *
 * LADDER-PROP CONTRACT (what this brick expects — the weapons lane builds
 * the climbable ladder): a BANNON_PROPS ladder prop with type 'ladder',
 * state 'upright' (NOT 'leaned'), standHeight 2.4; the fighter carries
 * _onProp (the prop) + _onTop (true once standing on top via standTop).
 * The brick reads ONLY those fields; it never moves the ladder itself.
 */
window.BANNON_LADDER_FINISHERS = (function(){
  if (window.__ladderFinishersInstalled) return window.BANNON_LADDER_FINISHERS;
  window.__ladderFinishersInstalled = true;

  // ---- tuning (2K25 behaviour, Bannon units) ----
  var DIVE_RANGE = 2.5;    // max horizontal ladder-to-prone-opponent distance for variant B (metres)
  var FIN_TOPUP = 0.5;     // variant B finisher premium: +50% of the dive's base damage at impact
  var SIG_TOPUP = 0.25;    // variant B signature premium: +25%
  var HEIGHT_MULT = 1.25;  // variant A premium: the victim falls 2.4 m off the ladder
  var FIN_POW = 100;       // finisher power tier (matches the engine's finisher: power 100)
  var SIG_POW = 85;        // signature power tier (matches the engine's signature: power 85)

  // ---- assignment table ----
  // 2K25's documented ladder-finisher examples (GameRant 2K23/2K25 guides):
  // RKO — Randy Orton; Rock Bottom — The Rock. Mapped onto Bannon canon via
  // the PR #252 canon→model alias (Drake Vane→Orton, Boulder→Rock).
  // Everything else resolves from the fighter's own equipped finisher /
  // CHAR_FINISHERS entry (see ladderFinisherName), so this table only pins
  // the two sourced examples. assign() lets the moveset creator override.
  var DEFAULTS = { DRAKE_VANE: 'RKO', BOULDER: 'ROCK BOTTOM' };
  var assignments = {};

  function assign(fighterKey, moveName){
    if (!fighterKey) return false;
    assignments[String(fighterKey).toUpperCase()] = String(moveName || '').toUpperCase();
    return true;
  }

  // Same key derivation as the engine's finisher path (playerAttack).
  function fighterKey(f){
    try { return ((f.specName || (f.opts && f.opts.name) || '') + '')
      .toUpperCase().replace(/[^A-Z0-9]+/g, '_'); }
    catch (e) { return ''; }
  }

  function isDown(f){
    if (!f) return true;
    try { if (typeof f.isDown === 'function') return !!f.isDown(); } catch (e) {}
    return !!(f.ragdoll || f.state === 'down' || f.state === 'pinnedDown');
  }

  function opponentOf(f){
    try { if (typeof f.opponent === 'function') return f.opponent(); } catch (e) {}
    try {
      var fs = (typeof fighters !== 'undefined') ? fighters : window.fighters;
      if (fs && fs.length >= 2) return (f === fs[0]) ? fs[1] : fs[0];
    } catch (e) {}
    return null;
  }

  function propsApi(){
    try { return window.BANNON_PROPS || null; } catch (e) { return null; }
  }

  function powerModHeld(){
    try {
      var k = (typeof keys !== 'undefined') ? keys : {};
      var hb = (typeof heldBtns !== 'undefined') ? heldBtns : (window.heldBtns || {});
      return !!(k['shift'] || hb['block'] || hb['mod']);
    } catch (e) { return false; }
  }

  // ---- the ladder-finisher name for a fighter ----
  // Order: authored CHAR_FINISHERS.ladderFin → assign() override → the two
  // sourced 2K25 defaults → equipped FINISHER grapple move → FINISHER_MOVES
  // entry → generic. The NAME is presentation; the delivery is always the
  // snap (variant A) — a carry hoist cannot happen on ladder rungs.
  function ladderFinisherName(f){
    var key = fighterKey(f);
    try {
      var CF = window.CHAR_FINISHERS || {};
      if (CF[key] && CF[key].ladderFin) return String(CF[key].ladderFin).toUpperCase();
    } catch (e) {}
    if (assignments[key]) return assignments[key];
    if (DEFAULTS[key]) return DEFAULTS[key];
    try {
      if (typeof pickEquipped === 'function') {
        var eq = pickEquipped(f, 'FINISHER', true);
        if (eq && eq.name) return String(eq.name).toUpperCase();
      }
    } catch (e) {}
    try {
      var FF = (window.FINISHER_MOVES || {})[key];
      if (FF && FF.name) return String(FF.name).toUpperCase();
    } catch (e) {}
    return 'LADDER SLAM';
  }

  function signatureName(f){
    var key = fighterKey(f);
    try {
      var CF = window.CHAR_FINISHERS || {};
      if (CF[key] && CF[key].sig) return String(CF[key].sig).split('\u2014')[0].trim().toUpperCase();
    } catch (e) {}
    try {
      if (typeof pickEquipped === 'function') {
        var eq = pickEquipped(f, 'SIGNATURE', false);
        if (eq && eq.name) return String(eq.name).toUpperCase();
      }
    } catch (e) {}
    return 'SIGNATURE';
  }

  // ---- diving-finisher type for variant B ----
  // Maps the wrestler's diving finisher NAME onto a DIVE_TYPES key. Falls
  // back to the archetype default (high-flyers Swanton, everyone else the
  // Frog Splash) — same fallback shape as the engine's DIVE_SLOTS.
  var DIVE_NAME_MAP = [
    [/SWANTON/, 'SWANTON'], [/SPIRAL TAP/, 'SPIRAL_TAP'], [/PHOENIX/, 'PHOENIX'],
    [/SHOOTING STAR/, 'SHOOTING_STAR'], [/450/, 'CORKSCREW_450'],
    [/MOONSAULT/, 'MOONSAULT'], [/SENTON/, 'SENTON'],
    [/FROG SPLASH|SPLASH/, 'SPLASH'], [/TORNILLO/, 'TORNILLO'],
    [/HEADBUTT/, 'DIVING_HEADBUTT'], [/LEG DROP|LEGDROP/, 'DIVING_LEGDROP'],
    [/DOUBLE STOMP/, 'DOUBLE_STOMP'], [/STOMP/, 'DIVING_STOMP'],
    [/ELBOW/, 'DIVING_ELBOW'], [/CROSSBODY|CROSS BODY/, 'CROSSBODY']
  ];

  function diveTypeForFinisher(f, signature){
    var name = '';
    try {
      if (signature) { name = signatureName(f); }
      else {
        var key = fighterKey(f);
        var CF = window.CHAR_FINISHERS || {};
        if (CF[key] && (CF[key].fin || CF[key].finisher)) {
          name = String(CF[key].fin || CF[key].finisher).toUpperCase();
        } else if (typeof pickEquipped === 'function') {
          var eq = pickEquipped(f, 'FINISHER', false);
          if (eq && eq.name) name = String(eq.name).toUpperCase();
        }
      }
    } catch (e) {}
    var DT = null;
    try { DT = (typeof DIVE_TYPES !== 'undefined') ? DIVE_TYPES : null; } catch (e) {}
    for (var i = 0; i < DIVE_NAME_MAP.length; i++) {
      if (DIVE_NAME_MAP[i][0].test(name)) {
        var k = DIVE_NAME_MAP[i][1];
        if (!DT || DT[k]) return k;
      }
    }
    // No diving finisher by name: archetype default. A wrestler whose
    // finisher is NOT a dive still gets the ladder-top dive — 2K25 lets any
    // wrestler dive from the ladder top; the finisher premium is what makes
    // it a finisher rather than a normal dive.
    var arch = '';
    try { arch = ((f.opts && f.opts.archetype) || f.archetype || '').toLowerCase(); } catch (e) {}
    if (arch === 'highflyer' || arch === 'high-flyer' || arch === 'luchador') return 'SWANTON';
    return 'SPLASH';
  }

  // ---- position checks ----
  function onLadderTop(f){
    if (!f || !f._onProp) return false;
    var p = f._onProp;
    if (p.type !== 'ladder') return false;
    if (p.state === 'leaned') return false;   // a leaned ladder has no top to stand on
    return !!f._onTop;                        // standTop() sets this; rungs alone are NOT the top
  }

  function hasFinisher(f){
    return ((f._finBank || 0) > 0) || ((f.momentum || 0) >= 100);
  }

  function hasSignature(f){
    return ((f.momentum || 0) >= 50);   // engine signature threshold (playerAttack)
  }

  // Spend exactly like the engine's finisher path: a banked finisher
  // converts to full momentum first, then the finisher zeroes it.
  function spendFinisher(f){
    if ((f._finBank || 0) > 0 && (f.momentum || 0) < 100) { f._finBank--; f.momentum = 100; }
    f.momentum = 0;
  }

  function spendSignature(f){
    f.momentum = Math.max(0, (f.momentum || 0) - 50);
    f._finBank = Math.min(3, (f._finBank || 0) + 1);   // engine rule: a signature BANKS a finisher
  }

  function finisherPresentation(f, name, kind){
    try { if (typeof flashScreen === 'function') flashScreen(0.7); } catch (e) {}
    try { if (typeof chromAb !== 'undefined') chromAb = 0.7; } catch (e) {}
    try { if (typeof camShake !== 'undefined') camShake = Math.max(camShake, 0.5); } catch (e) {}
    try {
      if (typeof announce === 'function') {
        var who = (typeof fname === 'function') ? fname(f) : '';
        announce(name, who, { kind: kind || 'finisher' });
      }
    } catch (e) {}
  }

  function baseDmg(pow){
    var diff = 1, ds = 8.0;
    try { if (typeof difficulty !== 'undefined') diff = difficulty; } catch (e) {}
    try { if (typeof DMG_SCALE !== 'undefined') ds = DMG_SCALE; } catch (e) {}
    return pow * (0.6 + diff * 0.05) * ds / 2.0;   // diveImpact's formula, pow 100/85
  }

  // ---- the gate: returns {ok, variant, opp, reason} ----
  // variant 'ON_LADDER' (A) wins over 'DIVE' (B): if the opponent is up on
  // the ladder with you, the ladder finisher hits THEM, not the mat.
  function gate(f, opts){
    opts = opts || {};
    var signature = !!opts.signature;
    var fail = function(reason){ return { ok: false, variant: null, opp: null, reason: reason }; };
    if (!f) return fail('NO_FIGHTER');
    if (f.ragdoll || f.grappling || f.state === 'grabbed' || f.state === 'down' || f.state === 'dive')
      return fail('ATTACKER_BUSY');
    if (!f._onProp || f._onProp.type !== 'ladder') return fail('NOT_ON_LADDER');
    if (f._onProp.state === 'leaned') return fail('LADDER_LEANED');
    if (!f._onTop) return fail('NOT_ON_TOP');
    if (signature ? !hasSignature(f) : !hasFinisher(f)) return fail(signature ? 'NO_SIGNATURE' : 'NO_FINISHER');
    var opp = opponentOf(f);
    if (!opp) return fail('NO_TARGET');
    // Variant A: opponent on the SAME ladder prop. Bannon's ladder is a
    // single perch point, so 2K's "opposite sides" collapses to "same
    // ladder" — the opponent may be on the rungs or the top.
    if (opp._onProp === f._onProp && !isDown(opp) && !opp.ragdoll)
      return { ok: true, variant: 'ON_LADDER', opp: opp, reason: 'OK' };
    // Variant B: opponent PRONE on the mat within dive range of the ladder.
    // Standing opponents do NOT qualify: the 2K25 top-rope finisher rule is
    // "against a grounded opponent", and the ladder top follows it.
    if (isDown(opp)) {
      var d = Math.hypot((opp.x || 0) - (f.x || 0), (opp.z || 0) - (f.z || 0));
      if (d <= DIVE_RANGE) return { ok: true, variant: 'DIVE', opp: opp, reason: 'OK' };
      return fail('TARGET_OUT_OF_RANGE');
    }
    return fail('NO_TARGET');
  }

  // ---- variant A: on-ladder snap finisher ----
  function doOnLadder(f, opp, signature){
    var name = signature ? signatureName(f) : ladderFinisherName(f);
    var pow = signature ? SIG_POW : FIN_POW;
    var dir = ((opp.x || 0) >= (f.x || 0)) ? 1 : -1;
    // The victim leaves the ladder FIRST (clear the prop binding), then
    // takes finisher damage + a ragdoll knockdown from 2.4 m. The attacker
    // stays on top — same as 2K.
    opp._onProp = null; opp._onTop = false;
    try {
      if (typeof applyDamage === 'function') {
        applyDamage(opp, baseDmg(pow) * HEIGHT_MULT, f,
          { power: pow, follow: 'KNOCKDOWN', height: 'HIGH', traj: 'THROW' }, true);
      }
    } catch (e) {}
    try { if (typeof opp.triggerKnockdown === 'function') opp.triggerKnockdown(dir, 1.15); } catch (e) {}
    try { if (typeof spawnDust === 'function') spawnDust(opp.x || 0, opp.z || 0, 2.2); } catch (e) {}
    finisherPresentation(f, name, signature ? 'signature' : 'finisher');
    return true;
  }

  // ---- variant B: diving finisher from the ladder top ----
  function doDive(f, opp, signature){
    var name = signature ? signatureName(f) : ladderFinisherName(f);
    var type = diveTypeForFinisher(f, signature);
    // Leave the ladder the way diveOff does, then run the REAL dive
    // pipeline — startDive aims at the opponent and diveImpact lands it.
    // The flag tells the diveImpact wrapper this is a finisher, not a
    // normal dive (top-up damage + finisher presentation at impact).
    f._ladderFinisher = { name: name, type: type, signature: !!signature };
    f._onProp = null; f._onTop = false;
    try {
      if (typeof f.startDive === 'function') { f.startDive(type, false); }
      else { f._ladderFinisher = null; return false; }
    } catch (e) { f._ladderFinisher = null; return false; }
    finisherPresentation(f, name, signature ? 'signature' : 'finisher');
    return true;
  }

  // ---- public entry: fighter-agnostic, so the AI can call it too ----
  function tryLadderFinisher(f, opts){
    opts = opts || {};
    var g = gate(f, opts);
    if (!g.ok) return false;
    if (opts.signature) spendSignature(f); else spendFinisher(f);
    // A missed diving finisher still costs the stock — same as 2K.
    if (g.variant === 'ON_LADDER') return doOnLadder(f, g.opp, !!opts.signature);
    return doDive(f, g.opp, !!opts.signature);
  }

  // AI read: "should I even try?" — no spend, no side effects.
  function aiShouldLadderFinisher(f){
    try { return !!gate(f, {}).ok; } catch (e) { return false; }
  }

  // ---- hook 1: the finisher/signature input ----
  // The original playerAttack returns early on state 'climb' (its "busy"
  // check), so this MUST run before it — otherwise the finisher input on a
  // ladder does nothing at all. Only MOD+special (finisher) and MOD+jab
  // (signature) are intercepted, and only when the gate passes; everything
  // else delegates to the original untouched.
  try {
    if (typeof window.playerAttack === 'function' && !window.playerAttack.__ladderFinishers) {
      var _origPA = window.playerAttack;
      var wrappedPA = function(kind){
        try {
          var fs = (typeof fighters !== 'undefined') ? fighters : window.fighters;
          var p = fs && fs[0];
          if (p && powerModHeld()) {
            if (kind === 'special' && onLadderTop(p)) {
              if (tryLadderFinisher(p, {})) return;
            } else if (kind === 'jab' && onLadderTop(p)) {
              if (tryLadderFinisher(p, { signature: true })) return;
            }
          }
        } catch (e) {}
        return _origPA.apply(this, arguments);
      };
      wrappedPA.__ladderFinishers = true;
      window.playerAttack = wrappedPA;
    }
  } catch (e) {}

  // ---- hook 2: the diving finisher lands ----
  // The original diveImpact already applies the dive's damage; the wrapper
  // adds the finisher premium + finisher-grade shake/flash when the dive
  // was a ladder finisher. The flag is consumed here — exactly once.
  try {
    if (typeof Fighter !== 'undefined' && Fighter.prototype && typeof Fighter.prototype.diveImpact === 'function'
        && !Fighter.prototype.diveImpact.__ladderFinishers) {
      var _origDI = Fighter.prototype.diveImpact;
      var wrappedDI = function(opp){
        var flag = this._ladderFinisher;
        this._ladderFinisher = null;
        var r = _origDI.call(this, opp);
        if (flag) {
          try {
            var realOpp = opp || opponentOf(this);
            var d = null;
            try { d = (typeof DIVE_TYPES !== 'undefined') ? DIVE_TYPES[flag.type || this.diveType] : null; } catch (e) {}
            var topup = baseDmg((d && d.pow) || 100) * (flag.signature ? SIG_TOPUP : FIN_TOPUP);
            if (realOpp && typeof applyDamage === 'function') {
              applyDamage(realOpp, topup, this,
                { power: flag.signature ? SIG_POW : FIN_POW, follow: 'KNOCKDOWN', height: 'HIGH', traj: 'DIVING' }, true);
            }
          } catch (e) {}
          try { if (typeof camShake !== 'undefined') camShake = Math.max(camShake, 1.0); } catch (e) {}
          try { if (typeof triggerHitStop === 'function') triggerHitStop(0.16); } catch (e) {}
          try { if (typeof flashScreen === 'function') flashScreen(0.45); } catch (e) {}
        }
        return r;
      };
      wrappedDI.__ladderFinishers = true;
      Fighter.prototype.diveImpact = wrappedDI;
    }
  } catch (e) {}

  // ---- hook 3: a missed or aborted ladder dive must not poison the next dive ----
  try {
    if (typeof Fighter !== 'undefined' && Fighter.prototype) {
      if (typeof Fighter.prototype.diveCrash === 'function' && !Fighter.prototype.diveCrash.__ladderFinishers) {
        var _origDC = Fighter.prototype.diveCrash;
        var wrappedDC = function(){ this._ladderFinisher = null; return _origDC.apply(this, arguments); };
        wrappedDC.__ladderFinishers = true;
        Fighter.prototype.diveCrash = wrappedDC;
      }
      if (typeof Fighter.prototype.exitAerial === 'function' && !Fighter.prototype.exitAerial.__ladderFinishers) {
        var _origEA = Fighter.prototype.exitAerial;
        var wrappedEA = function(){ this._ladderFinisher = null; return _origEA.apply(this, arguments); };
        wrappedEA.__ladderFinishers = true;
        Fighter.prototype.exitAerial = wrappedEA;
      }
    }
  } catch (e) {}

  return {
    VERSION: '1.0.0',
    SOURCE_GAME: 'WWE 2K25',
    tryLadderFinisher: tryLadderFinisher,
    canLadderFinisher: gate,
    aiShouldLadderFinisher: aiShouldLadderFinisher,
    assign: assign,
    ladderFinisherName: ladderFinisherName,
    diveTypeForFinisher: diveTypeForFinisher,
    DEFAULTS: DEFAULTS,
    TUNING: { DIVE_RANGE: DIVE_RANGE, FIN_TOPUP: FIN_TOPUP, SIG_TOPUP: SIG_TOPUP,
              HEIGHT_MULT: HEIGHT_MULT, FIN_POW: FIN_POW, SIG_POW: SIG_POW }
  };
})();
