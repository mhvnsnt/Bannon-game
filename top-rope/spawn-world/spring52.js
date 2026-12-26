// Four distributed contact loads. Metres, seconds. Stiffer apron at the beam.
export const schema={deck:'f32',speed54:'f32',x:'f32[4]',z:'f32[4]',sink:'f32[4]',v:'f32[4]',air:'bool[4]',down:'bool[4]'}
export function deflect52(s,p){let y=s.deck;for(let i=0;i<4;i++){const x=p.x-s.x[i],z=p.z-s.z[i];y+=s.sink[i]*Math.exp(-1.65*(x*x+z*z))}return Math.max(-.08,Math.min(.08,y))}
// Same 50 kg deck and travel stops. The four moving modes represent local
// compliance, not four more deck masses. Load transfer uses the live hold.
function supported(f){
 const b=f.bout,p=f.at
 return b.active&&!b.outside&&!b.room38&&!b.roof&&!b.air&&!b.crossing&&!b.height&&Math.max(Math.abs(p.x),Math.abs(p.z))<5.48
}
export function canvas52(seats,dt){
 if(!(dt>0))return
 const n=Math.ceil(dt*240),h=dt/n
 for(const o of having('spring52')){
  const s=o.spring52
  let total=0,impulse=0
  for(let i=0;i<4;i++){
   const f=seats[i],b=f.bout,down=b.action===8,air=b.air>0
   let v=s.v[i],u=s.sink[i],force=0,apron=b.apron
   if(supported(f)){
    let x=f.at.x,z=f.at.z
    const carrier=b.action===5&&b.link>=0?seats[b.link]:null
    if(carrier&&carrier.bout.link===i&&supported(carrier)){
     // Move the receiver's pressure centre onto the support without
     // adding its weight to both seats, then unload on release.
     const lift=Math.max(0,Math.min(1,b.lift))
     x+=(carrier.at.x-x)*lift;z+=(carrier.at.z-z)*lift
     if(lift>.5)apron=carrier.bout.apron
    }
    if(Math.hypot(s.x[i]-x,s.z[i]-z)>1.7)v=u=0
    s.x[i]=x;s.z[i]=z
    if(!apron)total+=b.mass
    // Existing apron response per 100 kg; share it with the softer mat.
    force=5*b.mass/100
    if(down&&(s.air[i]||!s.down[i])){
     // Same flight derivative as surfaceHit. Dives lose flight state
     // at impact, so retain the sampled descent from movement.
     const vy=Math.max(b.descent,b.flight>0?(4*b.amplitude+.53)/b.flight:0)
     // Tune: 1/5 of relative closing speed couples to the surface;
     // non-flight falls retain the previous base impulse. Bound as before.
     const closing=Math.max(0,vy+s.speed54+v)
     const hit=Math.min(2.7,(s.air[i]?closing*.2:1.28)*b.mass/100)
     // Split velocity budget across global and local natural frequencies.
     const local=apron?hit:hit/(1+Math.sqrt((220000/50)/780))
     v-=local;impulse+=hit-local
    }
   }
   const k=apron?1540:780
   for(let j=0;j<n;j++){
    v=(v-h*(force+k*u))/(1+h*(24+k*h));u+=h*v
    if(u<-.069||u>.022){u=Math.max(-.069,Math.min(.022,u));v=0}
   }
   s.v[i]=v;s.sink[i]=u;s.down[i]=down;s.air[i]=air
  }
  for(const obj of having('loot','at')){const g=obj.loot;if(g.kg58>0&&!g.outside&&(g.mode===0||g.mode===2)&&Math.max(Math.abs(obj.at.x),Math.abs(obj.at.z))<4.98)total+=g.kg58}
  let y=s.deck,v=s.speed54-impulse
  for(let j=0;j<n;j++){const prev=y;v-=h*(9.81*total/50+24*v);y+=h*v;y-=y/(1+50/(220000*h*h));y=Math.min(.08,Math.max(-.08,y));v=(y-prev)/h;if(Math.abs(y)>=.08)v=0}
  s.deck=y;s.speed54=v
  for(const f of seats){const b=f.bout;if(b.ready&&b.active&&!b.outside&&!b.room38&&!b.roof&&!b.air&&!b.crossing&&Math.abs(b.floorY)<.001){const y=deflect52(s,f.at);b.floorY+=y;f.at.y+=y}}
 }
}
