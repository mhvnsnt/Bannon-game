const state={gpu:0,frames:0,steps:0,fail:'',light:false}
on('gpu',()=>{state.gpu++;console.log('arena graphics ready',state.gpu)})
on('frame',()=>state.frames++)
let age=0
export function step(dt){
 age+=dt;state.steps++
 const e=mainCamera
 if(!e)return
 e.guard95=state
 if(!state.clear)check96(e);if(age>10&&state.clear)return
 let fail=!state.gpu?'graphics':!canvas.height||!canvas.width?'viewport':!Number.isFinite(e.at.x+e.at.y+e.at.z+e.camera+e.rotation.x+e.rotation.y)||e.camera<=0?'camera':!state.frames?'frame':!e.pool95?'cast':''
 if(fail==='camera'){e.at=[1,0,3.15,7.95];e.rotation=[-.278,0,0];e.camera=canvas.width>canvas.height?.75:1.32}
 if(age>1&&state.fail!==fail){state.fail=fail;console.log('arena',fail||'recovered',canvas.width,canvas.height,state.frames)}
 state.light=!!state.bad||age>1&&!!fail
}
const pixels96=new Uint32Array(192)
export const buffers={meter96:pixels96}
export const passes=[{label:'Arena scene meter',shader:'sample96',target:'meter96',count:192}]
export const shader=`
var<storage,read_write> meter96:array<u32>;
fn sample96(i:u32){let uv=(vec2f(f32(i%16u),f32(i/16u))+.5)/vec2f(16.,12.);meter96[i]=pack4x8unorm(vec4f(clamp(textureLoad(scene,vec2i(uv*vec2f(textureDimensions(scene))),0).rgb,vec3f(0.),vec3f(1.)),1.));}`
Object.assign(state,{tries:0,bad:0,recovered:0,clear:false})
let next96=.999,pending96=false
function check96(e){
 if(!state.gpu||age<next96||pending96)return
 pending96=true;state.tries++
 gpu.readBuffer(pixels96).then(result=>{
 const a=result?.length?result:pixels96
 let lit=0,sum=0,sq=0,valid=0
 for(const p of a){if(p>>>24)valid++;const y=.21*(p&255)+.72*((p>>>8)&255)+.07*((p>>>16)&255);sum+=y;sq+=y*y;if(y>5)lit++}
 state.valid=valid;if(valid!==192){state.missing=(state.missing||0)+1;pending96=false;next96=age+.15;return}state.lit=lit;state.variance=sq/192-(sum/192)**2
 if(lit>=5&&state.variance>1){state.clear=true;if(state.bad)state.recovered++;state.bad=0;state.light=false}
 else {state.bad++;if(!e.inspect63){e.at=[1,0,3.15,7.95];e.rotation=[-.278,0,0];e.camera=(canvas.width>canvas.height?.75:1.32)+.001*(state.bad%2)}}
 if(state.tries<5||state.clear)console.log('arena pixels',lit,state.variance,state.tries)
 pending96=false;next96=age+.45
 }).catch(err=>{if(state.tries===1)console.log(String(err));pending96=false;next96=age+1})
}
