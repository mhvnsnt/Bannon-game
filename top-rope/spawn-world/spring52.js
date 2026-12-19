// Four distributed contact loads. Metres, seconds. Stiffer apron at the beam.
export const schema={deck:'f32',speed54:'f32',x:'f32[4]',z:'f32[4]',sink:'f32[4]',v:'f32[4]',air:'bool[4]',down:'bool[4]'}
export function deflect52(s,p){let y=s.deck;for(let i=0;i<4;i++){const x=p.x-s.x[i],z=p.z-s.z[i];y+=s.sink[i]*Math.exp(-1.65*(x*x+z*z))}return Math.max(-.08,Math.min(.08,y))}
export function canvas52(seats,dt){for(const o of having('spring52')){const s=o.spring52;let total=0,impulse=0
 for(let i=0;i<4;i++){const f=seats[i],b=f.bout,p=f.at,down=b.action===8,air=b.air>0,loaded=b.active&&!b.outside&&!b.room38&&!b.roof&&!air&&!b.crossing&&!b.height&&Math.max(Math.abs(p.x),Math.abs(p.z))<5.48
 let v=s.v[i],u=s.sink[i],k=b.apron?1540:780
 if(loaded){if(Math.hypot(s.x[i]-p.x,s.z[i]-p.z)>1.7)v=u=0;s.x[i]=p.x;s.z[i]=p.z
 if(!b.apron)total+=b.mass
 if(s.air[i]||down&&!s.down[i]){const hit=Math.min(2.7,(1.28+.44*b.amplitude)*b.mass/100);if(b.apron)v-=hit;else impulse+=hit*50}}
 const n=Math.max(1,Math.ceil(dt*120)),h=dt/n
 for(let j=0;j<n;j++){let prev=u;v-=h*(24*v+(loaded&&b.apron?5*b.mass/100:0));u+=h*v;u-=u/(1+1/(k*h*h));v=(u-prev)/h}
 s.v[i]=v;s.sink[i]=Math.max(-.069,Math.min(.022,u));s.down[i]=down;s.air[i]=air
 }
 for(const obj of having('loot','at')){const g=obj.loot;if(g.kg58>0&&!g.outside&&(g.mode===0||g.mode===2)&&Math.max(Math.abs(obj.at.x),Math.abs(obj.at.z))<4.98)total+=g.kg58}
 let y=s.deck,v=s.speed54-impulse/50
 const n=Math.ceil(dt*240),h=dt/n
 for(let j=0;j<n;j++){const prev=y;v-=h*(9.81*total/50+24*v);y+=h*v;y-=y/(1+50/(220000*h*h));y=Math.min(.08,Math.max(-.08,y));v=(y-prev)/h;if(Math.abs(y)>=.08)v=0}
 s.deck=y;s.speed54=v
 for(const f of seats){const b=f.bout;if(b.ready&&b.active&&!b.outside&&!b.room38&&!b.roof&&!b.air&&!b.crossing&&Math.abs(b.floorY)<.001){const y=deflect52(s,f.at);b.floorY+=y;f.at.y+=y}}
}}
