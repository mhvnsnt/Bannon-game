const r=require('/tmp/phys/cak/cak20-reader.js'); const fs=require('fs');
const b=fs.readFileSync('/tmp/phys/cak/bakedfile02.cak'); const key=r.cakeNameKey('bakedfile02.cak');
const d=r.deobfuscateBlock(b.subarray(8,8+200),key);
const w=[];for(let i=0;i<50;i++)w.push(d.readUInt32LE(i*4));
console.log(key.toString(16), b.length); console.log(w.map((x,i)=>i+':'+x).join(' '));
