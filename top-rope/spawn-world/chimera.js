// Top Rope owns simulation. Hosts supply frames, consume snapshots, never double-apply contacts.
export function load(base){
 if(base.version!==1||typeof base.read!=='function'||typeof base.accept!=='function')throw Error('Chimera host v1 required')
 let last=-1
 return {frame(now){if(now===last)return;last=now;const views=[];for(const t of base.read()){const b=t.bout;if(b.active)views.push({slot:b.slot,x:t.at.x,y:t.at.y,z:t.at.z,state:b.action,life:b.hp,partner:b.link})}base.accept(now,views);return views}}
}
export function stub(seats){return {version:1,read:()=>seats,accept(now,views){this.output=views}}}
export const standalone=load({version:1,read:()=>having('bout','at'),accept(now,views){this.snapshot=views}})
