// Turned profiles along local X; matching rings share vertices across each shoulder.
export function ferrule(g,x,y,z,s,profile,n=12){
 let prev
 for(const [d,r] of profile){
  const row=[]
  for(let i=0;i<n;i++){const a=i*2*Math.PI/n;row.push([x+s*d,y+r*Math.cos(a),z+r*Math.sin(a)])}
  if(prev)for(let i=0;i<n;i++){const j=(i+1)%n;g.quad(prev[i],prev[j],row[j],row[i])}
  prev=row
 }
}
// Convex striking face, pinched welt, narrow contrasting vinyl piping.
export function cushion(g,col,gold){
 g.save();g.roughness(.43);g.smooth(1.35)
 let prev
 const n=24
 for(const [z,w,h,k] of [[.154,.002,.002,0],[.14,.25,.13,0],[.094,.331,.173,0],[.028,.357,.194,0],[-.072,.363,.194,0],[-.085,.359,.189,0],[-.091,.367,.198,1],[-.102,.367,.198,1],[-.109,.358,.19,1],[-.125,.352,.187,0],[-.159,.308,.164,0],[-.187,.211,.117,0],[-.202,.001,.001,0]]){
  const row=[]
  for(let i=0;i<n;i++){
   const a=(i+.5)*2*Math.PI/n,c=Math.cos(a),s=Math.sin(a)
   row.push([w*Math.sign(c)*Math.sqrt(Math.abs(c)),h*Math.sign(s)*Math.sqrt(Math.abs(s)),z])
  }
  if(prev)for(let i=0;i<n;i++){
   const j=(i+1)%n;g.color(...(k||Math.abs(prev[i][0]+prev[j][0])<.018?gold:col));g.quad(prev[i],prev[j],row[j],row[i])
  }
  prev=row
 }
 g.restore()
}
export function drape(g){
 function p(i,j){
  const u=i/108,v=j/6,x=10.92*(u-.5),a=x*12+.75*Math.sin(3*x)+v*Math.cos(6*x),fold=.5-.5*Math.cos(a)
  return [x,-.18-.98*v-.019*fold*(1-v),5.502+(.035+.016*v)*fold+.018*Math.sin(v*3.14)+.009*Math.sin(2*a),u,v]
 }
 g.smooth(1.3)
 for(let i=0;i<108;i++)for(let j=0;j<6;j++)g.quad(p(i,j),p(i+1,j),p(i+1,j+1),p(i,j+1))
}
