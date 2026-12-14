<script>
// ===== BANNON · GRAPPLE WATCHDOG + DOWNED-FIGHTER SAFETY BRICK =====
// Ported verbatim from the v2-playtest-fixes lane (PR #241, still open) by the
// 2K26 combat lane (2026-11-22) — the grapple watchdog and the non-ragdoll down
// exit are required for real-rules matches to resolve. See docs/K26-COMBAT.md.
// A hold with no input must never strand the match: the grabbed fighter's escape only
// runs in stage 1, and a stage-2/3 hold waits forever for a deliver press. 6s of game
// time in one stage is far beyond any deliberate hold/reposition: stage 2/3
// auto-delivers, stage 1 breaks apart.
// WALL-CLOCK thresholds (not game dt): the game loop clamps dt to 0.05s, so at 1fps
// game time runs 20x slow and a game-time watchdog would take minutes to fire on a
// slow rig. A watchdog guards the player's real-time experience. On a real phone
// (60fps) game time == real time, so this changes nothing there.
// Placed HERE (end of file) deliberately: the base Fighter.update is superseded by
// later bricks, so a watchdog inside it never runs (proven by playtest run 3 — a
// stage-2 hold lasted 30s+ with no resolution). This brick wraps the LIVE update,
// whatever it is by the end of the file. Uses its own accumulator because stateTime
// is reset by stage transitions.
(function(){
  if (typeof Fighter==='undefined' || !Fighter.prototype || typeof Fighter.prototype.update!=='function') return;
  if (Fighter.prototype.update.__grapWatchdog) return;
  var _up = Fighter.prototype.update;
  var w = function(dt){
    var r = _up.apply(this, arguments);
    try{
      var _now = (typeof performance!=='undefined') ? performance.now() : Date.now();
      if (this.state==='grab' && this.grappling){
        var st = this.grappleStage||0;
        if (this._gwStage !== st){ this._gwStage = st; this._gwT0 = _now; }
        this._gwT = (_now - (this._gwT0||_now))/1000;
        if (this._gwT > 6){
          this._gwT0 = _now; this._gwT = 0;
          if (st >= 2 && typeof this.grappleDeliver==='function'){ this.grappleDeliver('slam', 0); }
          else { var _gt=this.grabTarget; this.grappling=false; this.grappleStage=0; this.state='idle'; this.stateTime=0; this.grabTarget=null; if(_gt){ _gt.grabbedBy=null; if(_gt.state==='grabbed'){ _gt.state='idle'; _gt.stateTime=0; } } }
        }
      } else { this._gwT = 0; this._gwStage = undefined; this._gwT0 = 0; }
      // DOWNED-FIGHTER SAFETY (v2 playtest run 4): a fighter in state 'down' with hp left
      // must ALWAYS get up — run 4 found P1 stuck 'down' for 170s+ (knocked down by a
      // physics overlap while walking into the opponent; the normal getup never ran).
      // 8s is beyond any normal getup (the ragdoll backstop is 2.6s + the rise), so this
      // only fires when the normal path has genuinely stalled. KO'd fighters stay down.
      if (this.state==='down' && (this.hp||0) > 0){
        if (!this._downT0) this._downT0 = _now;
        this._downT = (_now - this._downT0)/1000;
        if (this._downT > 8){
          this._downT0 = 0; this._downT = 0;
          try{ if (typeof this.exitRagdollToGetup==='function') this.exitRagdollToGetup();
               else { this.ragdoll=false; this.state='getup'; this.stateTime=0; this.getupStage=0; this._groundT=0; } }
          catch(e2){ try{ this.ragdoll=false; this.state='getup'; this.stateTime=0; this.getupStage=0; this._groundT=0; }catch(e3){} }
        }
      } else { this._downT = 0; this._downT0 = 0; }
    }catch(e){}
    return r;
  };
  w.__grapWatchdog = true;
  Fighter.prototype.update = w;
})();
</script>