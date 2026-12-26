import {Jolt} from './jolt125.js'
let solver,err=''
Jolt().then(J=>{
const s=new J.JoltSettings(),p=new J.ObjectLayerPairFilterTable(2);p.EnableCollision(0,1);let bt=new J.BroadPhaseLayerInterfaceTable(2,2);for(let i=0;i<2;i++)bt.MapObjectToBroadPhaseLayer(i,new J.BroadPhaseLayer(i));s.mObjectLayerPairFilter=p;s.mBroadPhaseLayerInterface=bt;s.mObjectVsBroadPhaseLayerFilter=new J.ObjectVsBroadPhaseLayerFilterTable(bt,2,p,2);const j=new J.JoltInterface(s),bi=j.GetPhysicsSystem().GetBodyInterface();function box(x,y,z,h,l){let cfg=new J.BodyCreationSettings(new J.BoxShape(new J.Vec3(x,y,z),.005),new J.RVec3(0,h,0),J.Quat.prototype.sIdentity(),l?J.EMotionType_Dynamic:J.EMotionType_Static,l);cfg.mRestitution=l?.36:0;let b=bi.CreateBody(cfg);bi.AddBody(b.GetID(),J.EActivation_Activate);return b}box(5,.1,5,-.1,0);
 const zero=new J.Vec3(0,0,0),body=box(.23,.05,.11,.051,1),v=new J.Vec3(0,0,0),pos=new J.RVec3(0,.051,0),rot=J.Quat.prototype.sIdentity()
 solver=(y,vy,dt)=>{pos.Set(0,.051+y,0);v.Set(0,vy,0);bi.SetPositionRotationAndVelocity(body.GetID(),pos,rot,v,zero);j.Step(dt,Math.max(1,Math.ceil(120*dt)));return [Math.max(0,body.GetPosition().GetY()-.051),body.GetLinearVelocity().GetY()]}
}).catch(e=>err=String(e))
export function bounce125(o,dt){let g=o.loot;o.engine125=solver?'ready':err||'loading';if(!solver||!dt||!g.bounce122||g.age>.9)return;try{const [y,v]=solver(g.rise125,g.speed125,dt);g.rise125=y;g.speed125=v;g.live125=true}catch(e){err=String(e);solver=null}}
// Isolated Y solve at floor crossings. Other joints remain length-constrained in fall104.
export function landing127(speed,dt,e){if(!solver||!(dt>0))return speed*e;try{let v=solver(0,-speed,dt)[1];return Math.max(0,v)*e/.36}catch(err){return speed*e}}
