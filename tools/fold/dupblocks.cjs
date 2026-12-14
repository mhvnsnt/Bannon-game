#!/usr/bin/env node
// dupblocks.cjs — census of script blocks that run more than once in a built BANNON_v150.html.
// Usage: node tools/fold/dupblocks.cjs BANNON_v150.html   (2026-12-12: found 84 identical + 9 diverged twins
// left by commit e1de52eba; fixed by tools/fold/dedupe_fold_copies.cjs). A block-level census cannot see a module
// that runs both from src/modules (inside the marker block) and inline — check module lines against the src HTML too.
// (original header lines folded into the comment above)
const fs=require('fs'), crypto=require('crypto');
const f=process.argv[2]; const src=fs.readFileSync(f,'utf8');
const lines=src.split('\n'); const lineAt=[]; {let n=1; for(let i=0;i<src.length;i++){ lineAt.push(n); if(src[i]==='\n') n++; }}
const re=/<script(\s[^>]*)?>([\s\S]*?)<\/script>/g; let m; const blocks=[];
while((m=re.exec(src))){ const attrs=m[1]||''; if(/\bsrc=/.test(attrs)) continue; const body=m[2]; if(body.trim().length<200) continue;
  const start=lineAt[m.index]; const end=lineAt[m.index+m[0].length-1];
  const norm=body.replace(/\s+/g,' ').trim(); const head=norm.slice(0,1500);
  const assigns=[...new Set([...body.matchAll(/window\.(BANNON_[A-Z0-9_]+)\s*=(?!=)/g)].map(x=>x[1]))];
  const title=(body.match(/BANNON_[A-Z0-9_]{3,}/)||['?'])[0];
  blocks.push({start,end,len:end-start+1,hash:crypto.createHash('md5').update(norm).digest('hex').slice(0,10),head:crypto.createHash('md5').update(head).digest('hex').slice(0,10),assigns,title}); }
console.log('inline script blocks >200 chars:', blocks.length);
const byH={}, byHead={}; for(const b of blocks){ (byH[b.hash]=byH[b.hash]||[]).push(b); (byHead[b.head]=byHead[b.head]||[]).push(b); }
let exact=0, headOnly=0; console.log('\n== IDENTICAL BODIES (run twice, byte-for-byte modulo whitespace)');
for(const k in byH){ const g=byH[k]; if(g.length>1){ exact++; console.log(g.map(b=>b.title+' @'+b.start+'-'+b.end+' ('+b.len+')').join('  |  ')); } }
console.log('\n== SAME OPENING 1500 CHARS, DIFFERENT BODY (same module, diverged copies)');
for(const k in byHead){ const g=byHead[k]; const hs=new Set(g.map(b=>b.hash)); if(g.length>1 && hs.size>1){ headOnly++; console.log(g.map(b=>b.title+' @'+b.start+'-'+b.end+' ('+b.len+')').join('  |  ')); } }
console.log('\n== window.BANNON_X ASSIGNED IN MORE THAN ONE BLOCK');
const who={}; for(const b of blocks) for(const a of b.assigns) (who[a]=who[a]||[]).push(b.start);
const multi=Object.entries(who).filter(([a,s])=>s.length>1); for(const [a,s] of multi) console.log(a.padEnd(34), s.join(', '));
console.log('\nsummary: identical groups', exact, '| diverged-copy groups', headOnly, '| multiply-assigned globals', multi.length);
