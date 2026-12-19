// v150 guard + stance + gait rows, expressed in our rigs' upright frame.
// Width per side, lead stagger, knee bend, tilt, blade, chin, sway, spring,
// gait duration and clearance, then lead and rear (pitch, elbow, spread, inward).
export const styles=[
 [.166,.082,.88,-.15,.25,-.06,.036,.065,1.04,.92,[.64,1.61,-.26,.34],[.44,1.86,-.32,.33]], // orthodox, powerhouse
 [.145,.117,.65,-.16,-.65,-.18,.087,.155,.83,1.17,[.24,1.06,-.39,.91],[.54,2.08,-.36,.44]], // southpaw shell
 [.161,.072,.77,-.24,.32,.07,.065,.088,1,.91,[.19,1.09,-.16,.25],[.38,1.67,-.24,.32]], // brawler
 [.18,.059,.85,-.13,.14,.06,.03,.059,1.17,.82,[.51,1.11,-.11,.32],[.34,1.31,-.15,.28]], // giant powerhouse
 [.17,.064,.53,-.052,.085,.12,.019,.037,1.23,.77,[.18,.71,-.46,.2],[.08,.52,-.43,.13]], // enforcer
 [.145,.105,.95,-.27,.49,-.07,.045,.082,.88,1,[.97,.54,-.35,.22],[.51,1.34,-.39,.32]] // technician
]
const {min,max,sin,cos,PI}=Math
const sat=x=>max(0,min(1,x)),mix=(a,b,u)=>a+(b-a)*u
export const limp=b=>sat((b.legs-35)/65)
export function guard(b,walk,beat,dash,breath){
 const st=styles[b.who],timeB=time.now*4.2+b.slot,rock=b.action===6?min(1,b.rock*3):0
 const ache=b.action===6?min(1,b.elapsed*4):1
 const wind=sat((32-b.gas)/25)*(1-.72*walk)*ache,wear=sat((64-b.hp)/64)*ache
 const leg=limp(b),side=b.lameSide||1,arm=sat((b.arms-45)/55),ribs=sat((b.ribs-40)/60),head=sat((b.head-50)/50),back=sat(((b.backWear||0)-30)/70)
 const favor=leg*(.56+.4*side*beat),sway=sin(timeB*.71)*st[6]*(1-walk),heave=sin(timeB*1.87)
 const daze=max(rock,sat((b.stun-36)/55)*.63,head*.47)
 const crouch=st[2]+st[7]*breath+walk*.1+wind*.27+wear*.13+favor*.32
 const pitch=st[3]-.14*walk-.13*dash-(.69+.12*heave)*wind-.31*ribs-.39*back-.18*wear-.11*daze+.034*breath
 const lean=sway+.07*beat+.17*side*favor+sin(timeB)*.16*daze-.14*ribs*(b.ribSide||1)
 const spin=st[4]*(1-.75*walk)+beat*.3+sway*.65
 const chin=st[5]-.21*wear-.24*head-.31*wind+.22*daze*sin(timeB*1.5)
 return {pitch,spin,lean,knee:crouch,chin,tilt:daze*.23*cos(timeB),wind,wear,ribs,arm,head,st}
}
export function hands(b,g,s,front,walk,swing,dash,breath){
 const row=g.st[front?10:11],bad=s===(b.weakSide||-1),guard=s===-(b.ribSide||1)
 let arm=row[0]+.052*breath-swing*(.46+.32*dash),fore=row[1]-walk*.35,open=row[2],inside=row[3]
 const sag=max(g.wind,bad?g.arm:0,g.wear*(bad?.66:.39),g.head*.56)
 arm=mix(arm,.08-swing*.26,sag);fore=mix(fore,.19,sag);open=mix(open,-.42,sag);inside=mix(inside,.06,sag)
 // Opposite arm comes across the abdomen. Occasionally wipe the brow.
 const brow=!guard&&b.part===0?g.head*sat(2*sin(time.now*2.6+b.slot))*(1-walk):0
 const cover=guard?max(g.ribs,b.part===1?g.wear*.61:0):brow
 if(cover){const k=cover*(bad?1-g.arm*.82:1);arm=mix(arm,brow?.79:.19,k);fore=mix(fore,brow?2.04:1.19,k);inside=mix(inside,brow?.57:1.24,k);open=mix(open,-.46,k)}
 return [arm,fore,open,inside]
}
// Normalized hip height, whole-body pitch, back flexion, hip and knee,
// shoulder, elbow, spread, trailing leg offset. Angles unwrap across inversion.
const rest=[0,.158,1.55,-.05,.16,.23,.15,.45,.41,0]
const tuck=[.24,.22,1.87,-.26,1.93,.68,2.64,.52,-.32,0]
const squat=[.76,.345,.06,-.75,1.19,1.78,1.38,.27,-.13,0]
const end=[1,.51,0,-.16,.39,.75,.58,1.41,-.32,0]
const kip=[rest,tuck,[.46,.418,1.4,.28,.66,.16,2.38,.2,-.25,0],[.6,.487,.78,.13,.18,.41,.86,.08,.17,0],squat,end]
const spring=[rest,tuck,[.405,.51,2.68,-.21,1.34,.25,2.86,.14,-.39,.36],[.53,.67,PI,.06,.17,.21,3.02,.06,-.41,.24],[.69,.69,4.62,.21,.24,.34,2.85,.18,-.32,.09],[.825,.365,6.24,-.52,1.04,1.74,1.73,.19,.11,0],[1,.51,2*PI,-.16,.39,.75,.58,1.41,-.32,0]]
const sit=[rest,[.28,.16,.29,-.38,1.42,.27,.25,.18,-.25,0],[.44,.159,.23,-.18,1.37,.24,-.19,.25,-.35,0],[.66,.24,.14,-.79,1.51,1.86,.93,.54,-.26,.72],[.82,.321,.08,-.66,1.1,1.51,.44,.31,-.28,.36],end]
const crawl=[[0,.155,-1.55,.03,.16,.23,1.29,.59,-.24,0],[.22,.204,-1.23,.06,1.16,1.79,1.12,1.17,-.36,0],[.38,.307,-1.09,-.17,1.15,1.64,1.38,.21,-.38,0],[.61,.292,-.19,-.44,.97,1.88,.69,.46,-.35,.84],[.82,.358,-.06,-.51,.85,1.34,.36,.54,-.34,.46],end]
export function recovery(b){
 const duration=b.riseSpan||.54,style=b.riseKind||0,phase=sat(1-b.down/duration),face=!!b.plane
 const roll=face===(style!==0),fraction=roll?.23:0
 const u=sat((phase-fraction)/(1-fraction)),track=style===1?kip:style===2?spring:style===3?sit:crawl
 let i=1;while(i<track.length-1&&u>track[i][0])i++
 const a=track[i-1],z=track[i],t=(u-a[0])/(z[0]-a[0]),p=t*t*(3-2*t)
 const values=a.map((v,j)=>mix(v,z[j],p))
 // Turn the whole pelvis about its long axis, keeping the head end fixed.
 const twist=roll?PI*(1-sat(phase/fraction)):0
 return {values,yaw:roll?PI*(1-sat((phase-.23)/.77)):0,twist,phase,blend:sat(phase*10),finish:sat((phase-.84)/.16)}
}
