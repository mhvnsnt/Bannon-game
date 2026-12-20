/* BANNON_MENDO_VARIANTS — ground-hit branch + velocity variants (Dec 20 2026).
 * Port of M-Endorphin ground_branch_selector.py (Dec 19) + variant system.
 * Source core intact to contact; branch decided by match state + landing.
 * Created branches labelled CREATED. Kip-up = resilient/no-sell ONLY, never
 * automatic (gate cb2389d). Yaw earned from asymmetry/impulse, never random;
 * seed only breaks near-ties. Thresholds are OURS (no retail values held).
 * Models-stay-clean: cleanGate() checks segment lengths vs bind baseline. */
(function(){'use strict';
var SURF=(typeof module!=='undefined'&&module.exports)?require('./BANNON_MENDO_SURFACES.js')
 :(typeof window!=='undefined'?window.BANNON_MENDO_SURFACES:null);
var BRANCHES={source_sell:['SOURCE SELL','SOURCE'],flat_sprawl:['FLAT SPRAWL','CREATED'],
 roll_through:['ROLL-THROUGH','CREATED'],bounce_sit_up:['BOUNCE-SIT-UP','CREATED'],
 ragdoll_loose:['RAGDOLL LOOSE','CREATED'],side_sprawl:['SIDE SPRAWL CLUTCH','CREATED'],
 seated_clutch:['SEATED CLUTCH','CREATED'],prone_crawl:['PRONE CRAWL TO ROPES','CREATED'],
 roll_to_apron:['ROLL TO APRON','CREATED'],kip_up:['KIP-UP GET-UP','CREATED']};
var REASONS={source_sell:'near-neutral: move own source sell (source first)',
 flat_sprawl:'wrecked + low restitution: stays flat',roll_through:'horizontal momentum + fresh tone',
 bounce_sit_up:'hard flat mat hit: restitution to seated',ragdoll_loose:'no tone + shoulder-first torque',
 side_sprawl:'asymmetric landing + damage: side clutch',seated_clutch:'damage high, tone left: seated clutch',
 prone_crawl:'near ropes + wrecked: crawl',roll_to_apron:'near ropes + momentum: roll to apron',
 kip_up:'RESILIENT NO-SELL explicit trigger only'};
function defaults(s){s=s||{};var d={stamina:.6,damage:.3,v_down:4,v_horiz:.5,impact_angle_deg:10,
 asym:.2,surface:'mat',dist_to_ropes_m:2.5,near_apron:false,momentum:0,prior_big_moves:0,
 same_move_repeats:0,secs_since_knockdown:30,source_def_down_branches:1,
 resilient_flag:false,resilience:0,no_sell_input:false,comeback_state:false,resilient_trait:false};
 for(var k in d)if(s[k]===undefined)s[k]=d[k];return s;}
function poorBoost(n){return 1+.35*Math.max(0,5-n);}
function scores(s){var rest={mat:.42,apron:.30,floor:.18,steps:.12,table:.08,barricade:.15}[s.surface]||.3;
 var fresh=s.stamina*(1-s.damage),wrecked=(1-s.stamina)*.6+s.damage*.7+.08*s.prior_big_moves;
 var near=Math.max(0,1-s.dist_to_ropes_m/1.6),repeat=Math.min(.5,.18*s.same_move_repeats);
 var extreme=Math.abs(s.stamina-.55)+Math.abs(s.damage-.35)+repeat,sc={};
 sc.source_sell=2.2-2.4*extreme+.10*s.source_def_down_branches;
 sc.flat_sprawl=.4+1.5*wrecked-1.2*fresh+.3*(1-rest);
 sc.roll_through=-.6+.85*s.v_horiz+1.6*fresh+.7*Math.max(0,s.momentum)-1.4*wrecked;
 sc.bounce_sit_up=-1.6+.42*s.v_down+2.2*rest+.7*fresh+.03*s.impact_angle_deg-1.6*s.damage;
 sc.ragdoll_loose=-.8+2.6*wrecked+1.8*s.asym+.25*s.v_down-2*fresh;
 sc.side_sprawl=.1+1.6*s.asym+1.1*s.damage+.5*(1-s.stamina);
 sc.seated_clutch=-.2+1.2*s.damage+.8*s.stamina+.25*s.v_down-.8*s.asym;
 sc.prone_crawl=-1.1+3.6*near+1.2*wrecked+.6*s.damage;
 sc.roll_to_apron=-1.6+2.8*near+.9*s.v_horiz+(s.near_apron?.8:0);
 if(s.dist_to_ropes_m>1.6){sc.prone_crawl=-99;sc.roll_to_apron=-99;}
 if(s.stamina>.28)sc.ragdoll_loose=-99;
 if(s.v_horiz<.9)sc.roll_through=-99;
 if(s.v_horiz<.8)sc.roll_to_apron=-99;
 if(s.asym<.3&&s.stamina>.2)sc.ragdoll_loose=-99;
 if(rest<.25||s.v_down<3.2)sc.bounce_sit_up=-99;
 var boost=1+(poorBoost(s.source_def_down_branches)-1)*Math.min(1,extreme*1.7);
 for(var k in sc)if(BRANCHES[k][1]==='CREATED'&&sc[k]>-90)sc[k]*=boost;
 return sc;}
function rng(seed){var x=(seed*2654435761)>>>0||1;return function(){x^=x<<13;x^=x>>>17;x^=x<<5;x>>>=0;return x/4294967296;};}
function getUp(s,branch){var base={kip_up:0,roll_through:1.2,bounce_sit_up:2.5,seated_clutch:4,
 side_sprawl:5,flat_sprawl:6,source_sell:4.5,prone_crawl:5.5,roll_to_apron:4,ragdoll_loose:8}[branch];
 var scale=.55+1.5*s.damage+.9*(1-s.stamina)+.12*s.prior_big_moves;
 if(s.secs_since_knockdown<6)scale*=1.25;return Math.min(12,Math.round(base*scale*10)/10);}
function resilientCheck(s,seed){if(!s.resilient_flag)return{triggered:false,probability:0,blocked:'resilient_flag off (automatic pool has no kip-up)'};
 var src=[];if(s.no_sell_input)src.push('no_sell_input');if(s.comeback_state)src.push('comeback_state');
 if(s.resilient_trait)src.push('resilient_trait');
 if(!src.length)return{triggered:false,probability:0,blocked:'no explicit source'};
 if(s.surface!=='mat')return{triggered:false,probability:0,blocked:'surface '+s.surface+': no mat spring'};
 if(s.stamina<.45)return{triggered:false,probability:0,blocked:'stamina<0.45'};
 if(s.damage>.55)return{triggered:false,probability:0,blocked:'damage>0.55'};
 var p=Math.max(.05,Math.min(.95,.15+.55*s.resilience+(s.comeback_state?.2:0)+(s.no_sell_input?.15:0)+(s.resilient_trait?.1:0)-.45*s.damage));
 var draw=rng((seed||0)*7919+104729)();
 return{triggered:draw<p,probability:Math.round(p*1000)/1000,draw:Math.round(draw*1000)/1000,conditions:src};}
/* Velocity variant: same source clip, delivery speed/impulse scaled by approach
 * velocity ratio (clamped). Source poses unchanged; timing + impact change. */
function velocityVariant(vApproach,vSource){var r=Math.max(.7,Math.min(1.45,vApproach/Math.max(.1,vSource)));
 return{time_scale:Math.round(r*1000)/1000,impulse_scale:Math.round(r*r*1000)/1000,
  label:r>1.08?'FAST/HARD delivery':(r<.92?'SLOW/WEAK delivery':'SOURCE delivery'),provenance:'CREATED scaling on source clip'};}
function select(state,seed){var s=defaults(state);seed=seed||0;
 var rc=resilientCheck(s,seed);
 if(rc.triggered)return{branch:'kip_up',label:BRANCHES.kip_up[0],origin:'CREATED',
  branch_class:'RESILIENT_NO_SELL',reason:REASONS.kip_up,get_up_s:0,resilient:rc,yaw_deg_earned:0};
 var sc=scores(s);if('kip_up' in sc)throw new Error('GATE: kip-up leaked into automatic pool');
 var top=Math.max.apply(null,Object.keys(sc).map(function(k){return sc[k];}));
 var cont=Object.keys(sc).filter(function(k){return sc[k]>=top-.35;});
 var w=cont.map(function(k){return Math.exp(sc[k]-top);}),sum=w.reduce(function(a,b){return a+b;},0);
 var draw=rng(seed+1)()*sum,branch=cont[cont.length-1];
 for(var i=0;i<cont.length;i++){draw-=w[i];if(draw<=0){branch=cont[i];break;}}
 var yaw=(branch==='ragdoll_loose'||branch==='side_sprawl')?38*s.asym*(1-s.stamina):0;
 var slide=SURF?SURF.slideDistance(Math.max(0,s.v_horiz-.4),s.surface==='barricade'?'floor':s.surface):0;
 return{branch:branch,label:BRANCHES[branch][0],origin:BRANCHES[branch][1],
  branch_class:'AUTOMATIC_KNOCKDOWN',reason:REASONS[branch],get_up_s:getUp(s,branch),
  contenders:cont,scores:sc,resilient:rc,yaw_deg_earned:Math.round(yaw*10)/10,
  slide_m:Math.round(slide*1000)/1000,velocity:velocityVariant(s.v_horiz+2,2.5)};}
/* Models-stay-clean gate: every segment length vs bind/source baseline.
 * frames: [{joint:[x,y,z]}]; segments [[a,b]]; tol = max relative deviation. */
function cleanGate(frames,segments,baseline,tol){tol=tol||.06;var worst=0,worstAt=null;
 frames.forEach(function(f,fi){segments.forEach(function(seg,i){var a=f[seg[0]],b=f[seg[1]];
  if(!a||!b)return;var d=Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
  var dev=Math.abs(d-baseline[i])/baseline[i];
  if(dev>worst){worst=dev;worstAt={frame:fi,segment:seg,dev:dev};}});});
 return{pass:worst<=tol,worst_dev:Math.round(worst*10000)/10000,worst_at:worstAt,tol:tol,
  rule:'models stay clean every animation; bind/source baseline, FAIL never shown as progress'};}
function selfTest(){var a=[];
 var fresh=select({stamina:.9,damage:.05,v_horiz:.3,v_down:4,asym:.1},1);
 var wrecked=select({stamina:.08,damage:.9,v_horiz:.3,v_down:5,asym:.85,prior_big_moves:3},1);
 a.push(['fresh vs wrecked same move land different',fresh.branch!==wrecked.branch]);
 a.push(['kip never automatic',select({stamina:.95,damage:0},7).branch!=='kip_up']);
 a.push(['velocity scales impulse',velocityVariant(4,2.5).impulse_scale>velocityVariant(1.5,2.5).impulse_scale]);
 var base=[1];a.push(['clean gate pass/fail',
  cleanGate([{a:[0,0,0],b:[1,0,0]}],[['a','b']],base).pass&&
  !cleanGate([{a:[0,0,0],b:[1.4,0,0]}],[['a','b']],base).pass]);
 return{pass:a.every(function(x){return x[1];}),checks:a,fresh:fresh.branch,wrecked:wrecked.branch};}
var api={BRANCHES:BRANCHES,select:select,scores:scores,resilientCheck:resilientCheck,
 velocityVariant:velocityVariant,cleanGate:cleanGate,getUp:getUp,selfTest:selfTest};
if(typeof module!=='undefined'&&module.exports)module.exports=api;
if(typeof window!=='undefined')window.BANNON_MENDO_VARIANTS=api;})();
