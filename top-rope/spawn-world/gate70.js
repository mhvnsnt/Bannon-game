// Roster orientation: transverse shoulder line against same pose across primary looks.
export function record70(d,M){
 const a=M.LeftArm.pos,b=M.RightArm.pos
 const deg=Math.atan2(b[2]-a[2],a[0]-b[0])*180/Math.PI
 d.measure70={deg,low:Math.min(M.LeftHand.pos[1],M.RightHand.pos[1])-M.Head.pos[1]}
}
export function facing70(rows){
 const wrap=x=>((x+540)%360)-180
 const vals=rows.map(v=>wrap(v.deg-rows[0].deg)),mid=vals.slice().sort((a,b)=>a-b)[vals.length>>1]
 return vals.map(x=>Math.abs(wrap(x-mid))<=15)
}
