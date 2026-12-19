export function roomContact(f){const p=f.at,b=f.bout,r=b.room38
 b.outside=b.apron=b.cleared=false;b.count=0
 let speed=0
 function stop(k,l){const v=k==='x'?'vx':'vz';speed=Math.max(speed,Math.abs(b[v]));p[k]=l;b[v]=0}
 if(r===4){for(const k of ['x','z'])if(Math.abs(p[k])>5.05)stop(k,Math.sign(p[k])*5.05);return speed}
 if(Math.abs(p.x)>7.36)stop('x',Math.sign(p.x)*7.36)
 if(p.z>7.25)stop('z',7.25)
 const front=Math.abs(p.x)<2.22?-4.65:-6.1;if(p.z<front)stop('z',front)
 const w=[0,1.49,2.65,.86][r],d=[0,1.66,1.52,6.2][r],z=r===3?1:Math.max(0,Math.min(3,Math.round((p.z+5)/3)))*3-5
 const x=Math.abs(p.x),sg=Math.sign(p.x)
 if(Math.abs(x-6)<w&&Math.abs(p.z-z)<d){if(p.z-z>0&&z===4&&d-(p.z-z)<w-(6-x))stop('z',z+d);else stop('x',sg*(6-w))}
 return speed}
