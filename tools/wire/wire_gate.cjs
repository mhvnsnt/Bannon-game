// lane BG gate — Muse Cape
const fs=require('fs'),vm=require('vm');
const ctx={console,location:{search:''},setInterval:()=>0,document:undefined};
ctx.window=ctx;ctx.globalThis=ctx;vm.createContext(ctx);
for(const f of process.argv.slice(2)){let s=fs.readFileSync(f,'utf8');
 s=s.replace('export const MODPACK_BEYOND145','window.MODPACK_BEYOND145')
    .replace('export const OLDANIM_145','window.OLDANIM_145');
 vm.runInContext(s,ctx,{filename:f});}
const c=ctx.BANNON_WIRE_ALL.counts();console.log(JSON.stringify(c,null,1));
let pass=0,fail=0;const ok=(n,v)=>{v?pass++:fail++;console.log((v?'PASS':'FAIL'),n);};
ok('moves>400',c.moves_total>400);ok('oldanim145',c.by_source.oldanim145.total===145);
ok('modpack94',c.by_source.modpack94.total===94);
ok('modes140',c.modes===140);ok('arenas82',c.arenas===82);
ok('positions32',c.positions===32);
ok('universe+gm+rpg',c.systems.universe&&c.systems.gm&&c.systems.rpg);
ok('resolve stunner',!!ctx.BANNON_WIRE_ALL.resolve('Stone Cold Stunner 2'));
ok('wired+slot=total',c.clip_held+c.slot_only===c.moves_total);
console.log(`gate ${pass}/${pass+fail}`);process.exit(fail?1:0);
