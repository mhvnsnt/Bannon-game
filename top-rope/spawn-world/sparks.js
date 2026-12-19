let motes = Array.of()
export function burst(f,ground,large){
 const n=large?27:14
 const x=f.at.x,y=ground?(f.bout.outside?-1.19:.078):f.at.y+.34,z=f.at.z
 for(let i=0;i<n;i++){
  let a=i/n*6.283,b=ground?.15:Math.sin(i*23)*.62,r=(large?2:1)*(.62+.4*Math.sin(i*13))
  let o=spawn({flare:true,at:[1,x,y,z],size:[.1,.1,.1],rotation:[0,a,b],passable:true,ends:time.now+.52})
  motes.push({o,x,y,z,t:0,dx:Math.cos(a)*r,dy:Math.sin(b)*r,dz:-Math.sin(a)*r})
 }
 if(ground){let o=spawn({marker:true,at:[1,x,y,z],color:[.97,.12,77],size:[1,1,1],passable:true,ends:time.now+.46});motes.push({o,wave:true,t:0})}
}
export function animate(dt){for(let i=motes.length-1;i>=0;i--){const p=motes[i];if(p.o.at===undefined||p.o.size===undefined){motes.splice(i,1);continue}p.t+=dt;if(p.t>.4){destroy(p.o);motes.splice(i,1);continue}const t=p.t*2.5,u=1-(1-t)**3,s=p.o.size
 if(p.wave){s.x=s.z=.8+u*3;s.y=(1-u)*2+.04;continue}
 let a=p.o.at;a.x=p.x+p.dx*u*1.75;a.y=p.y+p.dy*u*1.75;a.z=p.z+p.dz*u*1.75;s.x=s.y=s.z=(1-t)*.95
}}
