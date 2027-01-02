const fs=require('fs'),crypto=require('crypto'),path=require('path');
const {openArchive,publicSummary}=require('./extracted/electron/cak-reader');
for(const name of ['bakedfile02.cak','bakedfile50.cak']){
 const s=openArchive(path.join(__dirname,name));
 console.log(name,JSON.stringify(publicSummary(s)));
 const types={}; for(const f of s.files) types[f.type]=(types[f.type]||0)+1;
 console.log('types',types);
 console.log('targets',s.files.filter(f=>/input|statemachine|adefs|\.clips|camera|hud|arena/i.test(f.name)).map(f=>f.name));
 fs.writeFileSync(path.join(__dirname,name+'.catalog.json'),JSON.stringify({summary:publicSummary(s),files:s.files.map(({chunks,...f})=>f)},null,1));
 // extract uncompressed extractable entries raw
 const buf=fs.readFileSync(path.join(__dirname,name)); let n=0;
 for(const f of s.files){ if(f.extractable&&!f.compressed&&f.nameResolved){ const dest=path.join(__dirname,'out',name,f.name); fs.mkdirSync(path.dirname(dest),{recursive:true}); const off=Number(f.offset); fs.writeFileSync(dest,buf.subarray(off,off+f.storedSize)); n++; } }
 console.log('uncompressed extracted',n);
}
