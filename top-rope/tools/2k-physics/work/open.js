const r=require(process.argv[2]); const a=r.openArchive(process.argv[3]);
console.log(JSON.stringify(r.publicSummary(a)), a.header.version.toString(16), a.header.flags.toString(16), a.header.payloadStart);
for (const f of a.files.slice(0,3)) console.log(JSON.stringify(f));
const g=a.files.filter(f=>/Gameplay|MotionParam/.test(f.name)); console.log(g.map(f=>f.name+' '+f.storedSize+' '+f.offset).join('\n'));
