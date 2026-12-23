/* BANNON_CROSSGAME_MOVES lane AP: Def Jam + Tekken selectable in create-a-moveset/previewer.
   Tekken7 2787 held (2665 clip-held,122 inline not held), bone-map proven.
   Def Jam FFNY 43 Blazin + 9 systems, ISO held, clips decode owed.
   Naming Name (Source Game) always, no 2K26 collision. Contact via BANNON_CONTACT families.
   Previewer: register() feeds ?moveset=1 list when present; play forwards clip refs guarded.
   — Muse Cape (lane AP) */
(function(g){'use strict';
var CATS={grapple_throw:'grapple_front',strike:'strike_heavy_front',dive_air:'dive',ground:'downed_grapple',
 movement_other:'strike_light_front',blazin_grapple_finisher:'grapple_front',grapple:'grapple_front',
 dive:'dive',environmental:'barricade',submission:'submission_standing',double_team:'double_team'};
var COUNTS={tekken_total:2787,tekken_clip_held:2665,tekken_inline_not_held:122,
 tekken_by_category:{dive_air:86,ground:260,movement_other:1893,strike:502,grapple_throw:46},
 defjam_blazin:43,defjam_systems:9,defjam_clip_held:0};
function contactFor(cat){return CATS[cat]||'strike_light_front';}
function selectable(entry){return !!(entry&&entry.selectable&&entry.display_name&&/\((Tekken 7|Def Jam: Fight for NY)\)$/.test(entry.display_name));}
function resolve(entry,ctx){ctx=ctx||{};var fam=entry.contact_family||contactFor(entry.category);
 var c=(g.BANNON_CONTACT&&g.BANNON_CONTACT.resolve)?g.BANNON_CONTACT.resolve(ctx.position||'ring_center',ctx.input||'grab',entry.display_name):null;
 return {slot:entry.slot,display_name:entry.display_name,source_game:entry.source_game,category:entry.category,
  contact_family:fam,contact:c,clip_held:!!entry.clip_held,previewer:true,
  replay:{source_game:entry.source_game,slot:entry.slot,category:entry.category,contact_family:fam}};}
function register(list){var ok=(list||[]).filter(selectable);
 if(g.BANNON_MOVESET_PREVIEW&&g.BANNON_MOVESET_PREVIEW.addMoves)g.BANNON_MOVESET_PREVIEW.addMoves(ok);
 return ok.length;}
g.BANNON_CROSSGAME_MOVES={COUNTS:COUNTS,CATS:CATS,contactFor:contactFor,selectable:selectable,resolve:resolve,register:register,
 registry:'assets/data/defjam_tekken_registry.json'};
if(typeof module!=='undefined')module.exports=g.BANNON_CROSSGAME_MOVES;
})(typeof window!=='undefined'?window:globalThis);
