/* BANNON_MENDO_SURFACES — M-Endorphin surfaces/yaw/sound crossed into Bannon (Dec 20 2026).
 * Source: mhvnsnt/M-Endorphin docs/dec18/yaw-surfaces-tired/yaw_physics.py.
 * mu/restitution are LABELLED ESTIMATES (no 2K26 friction table held); impact/footstep
 * sounds are labelled synthesis triggers (no Wwise/FMOD banks held). Yaw/spin is EARNED:
 * delta_L = r x J, sign(delta_phi) = -sign((r x J)_y) (measured convention, Rocket Kick
 * wrong-direction fix Dec 18). Never random. Node-safe: require() + selfTest(). */
(function(){'use strict';
var G=9.81;
var SURFACES={
 mat:{mu_s:.70,mu_k:.55,e:.10,zone:'ring canvas inside ropes',impact:'canvas thump + fabric rustle',step:'canvas scuff',label:'RING MAT (canvas over padding)',provenance:'ESTIMATE'},
 apron:{mu_s:.62,mu_k:.48,e:.14,zone:'apron canvas over wood, outside ropes',impact:'hollow wood-backed thud',step:'apron board creak/scuff',label:'APRON (canvas over wood)',provenance:'ESTIMATE'},
 floor:{mu_s:.75,mu_k:.60,e:.16,zone:'ringside floor / mats at ringside',impact:'hard floor slap',step:'floor squeak/tap',label:'RINGSIDE FLOOR',provenance:'ESTIMATE'},
 concrete:{mu_s:.80,mu_k:.65,e:.20,zone:'exposed concrete / ramp / stage',impact:'concrete slap + grit scrape',step:'concrete tap',label:'CONCRETE',provenance:'ESTIMATE'},
 post:{mu_s:.40,mu_k:.30,e:.35,zone:'ring post / steps metal (vertical)',impact:'metal clang/ring',step:'metal clank (steps)',label:'RING POST (steel, vertical)',provenance:'ESTIMATE'},
 ropes:{mu_s:.50,mu_k:.40,e:.55,zone:'ropes (elastic, tensioned)',impact:'rope twang + rebound',step:'n/a',label:'ROPES (elastic)',provenance:'ESTIMATE'},
 table:{mu_s:.50,mu_k:.38,e:.28,zone:'announce table top (wood, breakable)',impact:'hollow wood knock / break crack',step:'n/a',label:'ANNOUNCE TABLE (wood)',provenance:'ESTIMATE'},
 steps:{mu_s:.55,mu_k:.45,e:.30,zone:'steel steps (horizontal treads)',impact:'steel steps clank',step:'metal clank',label:'STEEL STEPS',provenance:'ESTIMATE'}};
var OMEGA_DEADBAND=.35,THETA_TRIGGER_DEG=15;
function cross(a,b){return[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];}
function yawFromImpulse(r,J,inertiaYaw){var L=cross(r,J),w=L[1]/inertiaYaw;
 return{L:L,L_y:L[1],omega_y:w,dphi_rate:-w,sign:Math.abs(w)<1e-9?0:(-w>0?1:-1)};}
function frictionAlpha(surface,rEff,k2){return SURFACES[surface].mu_k*G*rEff/k2;}
function predictSpin(omegaPhi,tAir,surface,rEff,k2){var a=frictionAlpha(surface,rEff,k2);
 var thA=omegaPhi*tAir,thC=omegaPhi?Math.sign(omegaPhi)*omegaPhi*omegaPhi/(2*a):0;
 var total=(thA+thC)*180/Math.PI;
 return{alpha:a,theta_air_deg:thA*180/Math.PI,theta_contact_deg:thC*180/Math.PI,total_deg:total,
  triggered:Math.abs(omegaPhi)>=OMEGA_DEADBAND&&Math.abs(total)>=THETA_TRIGGER_DEG,
  stop_s:a?Math.abs(omegaPhi)/a:0,surface:surface,provenance:'ESTIMATE mu_k'};}
function slideDistance(v,surface){return v*v/(2*SURFACES[surface].mu_k*G);}
function bounceVelocity(vDown,surface){return Math.abs(vDown)*SURFACES[surface].e;}
/* Geometric zoning. ringHalf = half-width of mat (m), apronWidth m. y = height above mat. */
function zoneAt(x,z,y,opts){opts=opts||{};var half=opts.ringHalf||3.05,apron=opts.apronWidth||0.65;
 var ax=Math.abs(x),az=Math.abs(z),m=Math.max(ax,az);
 if(y>0.25&&m>half&&m<half+0.25)return'ropes';
 if(ax>half-0.18&&az>half-0.18&&m<half+0.3)return'post';
 if(m<=half)return'mat'; if(m<=half+apron)return'apron';
 if(opts.table&&x>opts.table.x0&&x<opts.table.x1&&z>opts.table.z0&&z<opts.table.z1)return'table';
 if(opts.steps&&x>opts.steps.x0&&x<opts.steps.x1&&z>opts.steps.z0&&z<opts.steps.z1)return'steps';
 return opts.concrete?'concrete':'floor';}
function impactSound(surface,jN,bodyPart){var s=SURFACES[surface];
 return{surface:surface,sound:s.impact,zone:s.zone,body_part:bodyPart||'back',j_n:Math.round(jN*10)/10,
  intensity_rtpc:Math.round(Math.min(1,jN/900)*1000)/1000,
  trigger:jN>=120?'j_n>=120 Ns contact threshold':'below threshold: no impact voice',
  provenance:'SYNTHESIS trigger, no Wwise/FMOD bank held'};}
function footstepSound(surface,footSpeedDown){var s=SURFACES[surface];
 return{surface:surface,sound:s.step,trigger:'foot plant: foot_y<0.08m and downward vel crosses 0',
  intensity_rtpc:Math.round(Math.min(1,footSpeedDown/3)*1000)/1000,provenance:'SYNTHESIS trigger'};}
function selfTest(){var a=[];
 var y1=yawFromImpulse([0.3,0,0],[0,0,-400],12),y2=yawFromImpulse([-0.3,0,0],[0,0,-400],12);
 a.push(['mirror contact flips earned yaw sign',y1.sign===-y2.sign&&y1.sign!==0]);
 a.push(['centred contact earns no yaw',yawFromImpulse([0,0,0],[0,0,-400],12).sign===0]);
 a.push(['mat slide > concrete slide at same v',slideDistance(2,'mat')>slideDistance(2,'concrete')]);
 a.push(['spin below deadband does not trigger',!predictSpin(0.1,0.3,'mat',0.14,0.09).triggered]);
 a.push(['zoning mat/apron/floor',zoneAt(0,0,0)==='mat'&&zoneAt(3.4,0,0)==='apron'&&zoneAt(6,0,0)==='floor']);
 a.push(['all surfaces labelled ESTIMATE',Object.keys(SURFACES).every(function(k){return SURFACES[k].provenance==='ESTIMATE';})]);
 return{pass:a.every(function(x){return x[1];}),checks:a};}
var api={SURFACES:SURFACES,G:G,cross:cross,yawFromImpulse:yawFromImpulse,frictionAlpha:frictionAlpha,
 predictSpin:predictSpin,slideDistance:slideDistance,bounceVelocity:bounceVelocity,zoneAt:zoneAt,
 impactSound:impactSound,footstepSound:footstepSound,selfTest:selfTest};
if(typeof module!=='undefined'&&module.exports)module.exports=api;
if(typeof window!=='undefined')window.BANNON_MENDO_SURFACES=api;})();
