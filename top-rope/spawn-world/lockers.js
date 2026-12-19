// Sparse actor snapshots. Key 0 is the six independent legacy rig profiles.
const fields=['suit','form','buildShape','detailKit','edits','templates','manual','bias','cards','layers']
export function changeLocker(c){
 if(c.castId===c.dressed)return
 const data=Array.from(c.lockers),kept=[],current=[];let restore=null
 for(let i=0;i<data.length;){const key=data[i++],len=data[i++],chunk=data.slice(i,i+len);i+=len;if(key===c.castId)restore=chunk;else if(key!==c.dressed)kept.push(key,len,...chunk)}
 let used=false
 for(const field of fields){const a=c[field];current.push(a.length);for(const n of a){if(n)used=true;current.push(n+128)}}
 if(used)kept.push(c.dressed,current.length,...current)
 c.lockers=kept;c.dressed=c.castId
 let i=0
 for(const field of fields){const variable=field==='cards'||field==='layers',len=restore?restore[i++]:variable?0:c[field].length,values=[];for(let j=0;j<len;j++)values.push(restore?restore[i++]-128:0);if(variable)c[field]=values;else for(let j=0;j<len;j++)c[field][j]=values[j]}
}
