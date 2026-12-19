// Flat XYZ arrays, meters. Pairs: body vertex, covering garment triangle offset, outward sign.
export function surface70(bind,live,indices,pairs){
 let max=0,failed=0,poke=null
 const sub=(a,i,j)=>[0,1,2].map(k=>a[3*i+k]-a[3*j+k]),length=(a,i,j)=>Math.hypot(...sub(a,i,j))
 for(let k=0;k<indices.length;k+=3){let peak=0
 for(let j=0;j<3;j++){let a=indices[k+j],b=indices[k+(j+1)%3],l=length(bind,a,b);if(l)peak=Math.max(peak,length(live,a,b)/l)}
 max=Math.max(max,peak);if(peak>1.6)failed++}
 for(const [i,k,sign] of pairs||[]){const a=indices[k], [x,y,z]=sub(live,indices[k+1],a),[u,v,w]=sub(live,indices[k+2],a),n=[y*w-z*v,z*u-x*w,x*v-y*u],p=sub(live,i,a),l=Math.hypot(...n);if(l)poke=Math.max(poke||0,sign*p.reduce((s,t,j)=>s+t*n[j],0)/l)}
 return {max,failed,poke,stretch:failed===0,covered:poke===null?null:poke<=.005}
}
// Inspection only. Bind-space proximity union preserves distinct UV corners on the render mesh.
export function stretch71(bind,live,indices){
 const parent=[],cells=new Map(),root=i=>{while(parent[i]!==i)i=parent[i];return i}
 for(let i=0;i<bind.length/3;i++){
  parent.push(i);let [x,y,z]=[0,1,2].map(k=>Math.floor(bind[3*i+k]*10000))
  for(let a=x-1;a<=x+1;a++)for(let b=y-1;b<=y+1;b++)for(let c=z-1;c<=z+1;c++)for(const j of cells.get(`${a},${b},${c}`)||[])if(Math.hypot(...[0,1,2].map(k=>bind[3*i+k]-bind[3*j+k]))<.0001)parent[root(j)]=root(i)
  const key=`${x},${y},${z}`;if(!cells.has(key))cells.set(key,[]);cells.get(key).push(i)
 }
 function mean(p){let m=new Float64Array(p.length),n=new Uint32Array(parent.length);parent.forEach((_,i)=>{let j=root(i);n[j]++;for(let k=0;k<3;k++)m[3*j+k]+=p[3*i+k]});return (i,j)=>Math.hypot(...[0,1,2].map(k=>m[3*i+k]/n[i]-m[3*j+k]/n[j]))}
 let base=mean(bind),now=mean(live),total=0,max=0,high=0,over=0
 for(let i=0;i<indices.length;i+=3){let t=0;for(let k=0;k<3;k++){let a=root(indices[i+k]),b=root(indices[i+(k+1)%3]),l=base(a,b);if(l<.002){t=-1;break}t=Math.max(t,now(a,b)/l)}if(t<0)continue;total++;max=Math.max(max,t);if(t>1.6)high++;if(t>1.3)over++}
 return {max,total,high,over,pass:total>0&&!high&&over<=total*.005}
}
