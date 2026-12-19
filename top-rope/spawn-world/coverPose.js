// Shared cover clock; fold and count remain independent of the attacker's old action timer.
const {sin,cos,PI}=Math
export function coverPose(f,b,d,turn,h,ground){
 const k=b.cover,t=b.coverAge,top=b.action===7,scramble=k>=13
 const u=Math.min(1,t/(scramble?.42:.24)),v=u*u*(3-2*u),roll=sin(PI*v)
 const wriggle=sin(17*t+b.mash)*(.018+Math.min(.08,b.mash*.015)),hook=k===2||k===3||k===4||scramble
 const bridge=k===4||[17,18,19,24,26,28].includes(k),seat=k===11||scramble&&!bridge
 const style=(k+1)%3,dir=k%2?1:-1
 let pitch=0,yaw=f.rotation.y,lean=0,y=0,bend=0
 if(!top){
  pitch=1.54-(hook?.13:0)+wriggle;lean=wriggle*1.9
  y=.226+(hook?.06:0)+Math.abs(wriggle)*.5;bend=hook?-.23:0
  if(scramble){pitch*=v;pitch+=roll*(style===1?1.05:-.29);lean+=dir*roll*(style===2?1.36:.52);yaw+=dir*PI*(1-v);y+=(1-v)*.65+.23*roll}
 }else{
  pitch=k===9?0:k===6?-.28:bridge?-.99:seat?-.4:-1.37
  y=k===9?h*.5:k===6?.72:bridge?.79:seat?.49:.531
  bend=k===9?.08:bridge?-.66:seat?-.77:-.22;lean=(k===10?.43:k===2?.15:.014)+.36*wriggle
  if(scramble){yaw+=PI*(1-v)*dir;lean+=roll*dir*(style===0?1.53:.4);pitch-=roll*(style===1?2.55:.86)}
  y+=(h*.49-y)*(1-v)+roll*(scramble?.17:0);pitch*=v
 }
 // Rotate about pelvis, not boot origin.
 const cx=cos(pitch),sx=sin(pitch),cz=cos(lean),sz=sin(lean),cy=cos(yaw),sy=sin(yaw),off=h*.5
 d.rotation=[pitch,yaw,lean];d.at.x=f.at.x+off*(cy*sz-sy*sx*cz);d.at.y=ground+y-off*cx*cz;d.at.z=f.at.z-off*(sy*sz+cy*sx*cz)
 turn(d,'Hips');turn(d,'Spine',bend*.61,wriggle,.04);turn(d,'Spine2',bend*.39);turn(d,'Head',.12,top?.44:-.36);turn(d,'Neck',top?.24:-.11)
 for(const s of [-1,1]){
  const j=(b.who>=4?s<0:s>0)?'Left':'Right'
  let thigh=.09,knee=.14,out=.15,arm=.43,elbow=.52,open=.83
  if(top){
   thigh=seat?1.3:bridge?.75:.36;knee=seat?.57:bridge?1.56:.93;out=seat?.45:.34
   arm=hook?1.04:1.32;elbow=hook?1.47:.65;open=hook?-.38:.02
   if(k===6||k===9){thigh=s>0?.95:.07;knee=s>0?1.27:.16;arm=.23;elbow=.64;open=-.24}
   if(k===10&&s>0||k===11){arm=2.27;elbow=.19;open=.39}
   if(k===12){arm=1.45;elbow=.13+.7*Math.abs(sin(t*5))}
   if(k===5){out=.24;knee=1.12;thigh=.39}
  }else{
   const fold=hook&&(s>0||k!==2&&(!scramble||s===dir||bridge||k===14))
   if(fold){thigh=(bridge?1.94:1.55)+wriggle;knee=bridge?.54:1.13+.3*sin(t*5);out=.08}
   if(k===5){out=.39;knee=.71;thigh=.53}
   if(k===7||k===16){arm=s>0?2.29:1.18;elbow=.44;open=.01}
   arm+=wriggle*3;thigh+=wriggle*1.5
  }
  turn(d,j+'Arm',arm,s*.11,s*open);turn(d,j+'ForeArm',elbow,s*.24)
  turn(d,j+'UpLeg',thigh*v,0,s*out);turn(d,j+'Leg',-knee*v);turn(d,j+'Foot',.12)
 }
}
