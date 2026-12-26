// Transform source-space surfaces onto live supports. UV and triangle order retained.
import {canvas113,strand113,apron113,tower113,pad113,railA113,railB113,rail1113,rail2113} from './fit113.js'
function draw(g,[v,idx],tex,fn,sub=false){
 const rows=[],n=tex?5:3,r=tex?1e-6:1e-5
 g.save();if(tex){g.color('#ffffff');g.texture(tex)}
 for(let i=0;i<v.length;i+=n){const p=fn(v[i]*r,v[i+1]*r,v[i+2]*r);if(tex)p.push(v[i+3]*r,v[i+4]*r);rows.push(p)}
 const mid=(a,b)=>a.map((x,i)=>(x+b[i])*.5),len=(a,b)=>(a[0]-b[0])**2+(a[2]-b[2])**2
 function face(a,b,c){
  if(sub){const u=len(a,b),v=len(b,c),w=len(c,a),s=Math.max(u,v,w);if(s>.104){if(s!==u)return s===v?face(b,c,a):face(c,a,b);let p=mid(a,b);face(a,p,c);face(p,b,c);return}}
  g.tri(a,b,c)
 }
 for(let i=0;i<idx.length;i+=3)face(rows[idx[i]],rows[idx[i+1]],rows[idx[i+2]])
 g.restore()
}
export function mat113(g){draw(g,canvas113,'canvas113',(x,y,z)=>[x*1.84,y-1.0668,z*1.84],true)}
export function ropes113(g,h){
 draw(g,strand113,'strand113',(x,y,z)=>{let u=x/2.5158;return [u*4.75,h+y*1.57,5+z*1.57-.25*Math.max(0,(Math.abs(u)-.90)*10)]})
}
export function side113(g,iron){draw(g,apron113,iron?'iron118':'apron113',(x,y,z)=>[z*1.95,y*1.061-1.24,5.48-(x+2.96)])}
export function posts113(g){const fit=x=>Math.sign(x)*(5.14+(Math.abs(x)-2.94)*1.48);draw(g,tower113,'tower113',(x,y,z)=>[fit(x),y*1.18-1.24,fit(z)])}
export function floor113(g,lod,rails){
 g.save();g.color('#17171a');const fit=x=>x*1.36
 draw(g,pad113,null,(x,y,z)=>[fit(x),y-1.236,fit(z)])
 if(rails){
  // LOD shells behind the two screen paths. Keep aisle and desk access clear.
  const wall=x=>x*1.38
  g.color('#252733');draw(g,lod?rail2113:rail1113,null,(x,y,z)=>[wall(x),y-1.24,wall(z)])
  for(let i=0;i<2;i++)draw(g,i?railB113:railA113,i?'railB113':'railA113',(x,y,z)=>[(i?-1:1)*fit(x),y-1.24,fit(z)])
 }
 g.restore()
}
