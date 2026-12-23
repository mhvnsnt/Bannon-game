// BANNON_IK_GRIP — cross-game IK targeting: actual grab/fold, not arc-follow.
// KOC/VPW/AKI/FirePro/TNA/DoR/AEW/HCTP/SYM -> 2K26 rig/previewer. — Muse Cape (lane AV)
(function(g){'use strict';
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],
mul=(a,s)=>[a[0]*s,a[1]*s,a[2]*s],len=a=>Math.hypot(...a),norm=a=>{const l=len(a)||1;return mul(a,1/l)},
dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
// Analytic two-bone IK: root->mid->end reaches target, pole controls fold direction.
function twoBone(root,target,l1,l2,pole){
 let d=Math.min(len(sub(target,root)),l1+l2-1e-6); d=Math.max(d,Math.abs(l1-l2)+1e-6);
 const dir=norm(sub(target,root)), a=(l1*l1-l2*l2+d*d)/(2*d), h=Math.sqrt(Math.max(0,l1*l1-a*a));
 let perp=sub(pole,mul(dir,dot(pole,dir))); if(len(perp)<1e-6)perp=cross(dir,[0,1,0]); perp=norm(perp);
 const mid=add(add(root,mul(dir,a)),mul(perp,h)), end=add(root,mul(dir,d));
 return{mid,end,reachError:len(sub(end,target)),foldAngle:Math.acos(Math.max(-1,Math.min(1,(l1*l1+l2*l2-d*d)/(2*l1*l2))))};
}
// Grip: deliverer hand pinned to opponent grip point (neck/waist/wrist/ankle...)
function grip(deliverer,opponent,pairs,phase){
 const out=[];
 for(const [hand,point] of pairs){
  const arm=deliverer.arms[hand], target=opponent.points[point];
  const blend=Math.min(1,Math.max(0,phase)); // 0 approach -> 1 locked grip
  const goal=add(mul(arm.end,1-blend),mul(target,blend));
  // Lean/root-shift: shoulder moves toward grip when arm alone cannot reach
  const dist=len(sub(goal,arm.root)), maxReach=arm.l1+arm.l2-0.02;
  const lean=dist>maxReach?mul(norm(sub(goal,arm.root)),Math.min(0.85,dist-maxReach)): [0,0,0];
  const sol=twoBone(add(arm.root,lean),goal,arm.l1,arm.l2,arm.pole||[0,-1,0]); sol.lean=len(lean);
  out.push({hand,point,mid:sol.mid,end:sol.end,error:len(sub(sol.end,target)),locked:blend>=1&&len(sub(sol.end,target))<0.02,foldAngle:sol.foldAngle});
 } return out;
}
// Opponent fold: spine/hip/knee/elbow fold toward family targets (not rigid arc)
function fold(opponent,targets,phase){
 const joints={}; let total=0;
 for(const [j,t] of Object.entries(targets)){const cur=opponent.fold[j]||0;const v=cur+(t-cur)*Math.min(1,phase);joints[j]=v;total+=Math.abs(v-cur);}
 return{joints,foldAmount:total,folded:total>0.3};
}
// Root alignment: deliverer/opponent relative position+heading for family
function align(delivererRoot,opponentRoot,offset,heading){
 const desired=add(opponentRoot,offset); return{desired,error:len(sub(delivererRoot,desired)),heading};
}
const FAMILIES={front_grapple:{grips:[['hand_l','neck'],['hand_r','waist']],fold:{spine:.5,hip:.4},offset:[0,0,.45]},
back_grapple:{grips:[['hand_l','waist'],['hand_r','shoulder']],fold:{spine:-.4,hip:.3},offset:[0,0,-.45]},
suplex:{grips:[['hand_l','neck'],['hand_r','waist']],fold:{spine:-.8,hip:.9,knee_l:.7,knee_r:.7},offset:[0,0,.4]},
powerbomb:{grips:[['hand_l','waist'],['hand_r','waist']],fold:{spine:.9,hip:1.2,knee_l:1,knee_r:1},offset:[0,0,.4]},
submission_ground:{grips:[['hand_l','ankle_l'],['hand_r','knee_l']],fold:{hip:.8,knee_l:1.4},offset:[0,0,.6]},
dive:{grips:[['hand_l','shoulder'],['hand_r','shoulder']],fold:{spine:.6},offset:[0,.8,.5]}};
function solve(family,deliverer,opponent,phase){
 const f=FAMILIES[family]||FAMILIES.front_grapple;
 const grips=grip(deliverer,opponent,f.grips,phase), fo=fold(opponent,f.fold,phase);
 const al=align(deliverer.root,opponent.root,f.offset,0);
 return{family,grips,fold:fo,align:al,contact:grips.every(x=>x.locked),replay:{family,gripErrors:grips.map(x=>+x.error.toFixed(4)),fold:fo.joints,alignError:+al.error.toFixed(4)}};
}
g.BANNON_IK_GRIP={twoBone,grip,fold,align,solve,FAMILIES};
if(typeof module!=='undefined')module.exports=g.BANNON_IK_GRIP;
})(typeof window!=='undefined'?window:globalThis);
