#!/usr/bin/env node
/* Sync referenced model/character GLBs from the archive repo into this repo folder.
   Delivery model: game repo stays lean; assets/asset-manifest.json lists every GLB the
   shipped code references (path, bytes, git blob sha). This script materializes them
   locally (device/APK/served folder cache) via authenticated gh, verifying size.
   Usage: node scripts/sync_assets.cjs --check | --pilot | --all [--limit N] */
const fs=require('fs'),path=require('path'),{execFileSync}=require('child_process');
const ROOT=path.dirname(__dirname);
const man=JSON.parse(fs.readFileSync(path.join(ROOT,'assets/asset-manifest.json'),'utf8'));
const args=process.argv.slice(2);
const mode=args.includes('--all')?'all':args.includes('--pilot')?'pilot':'check';
const limI=args.indexOf('--limit'); const limit=limI>=0?parseInt(args[limI+1],10):Infinity;
let files=man.files;
if(mode==='pilot') files=files.filter(f=>man.pilot_in_repo.includes(f.path));
let present=0,missing=0,missingBytes=0;
for(const f of files){const p=path.join(ROOT,f.path);
  if(fs.existsSync(p)&&fs.statSync(p).size===f.bytes)present++;
  else{missing++;missingBytes+=f.bytes;}}
console.log(`manifest ${man.counts.referenced_glb} referenced GLBs (${(man.counts.total_bytes/1e9).toFixed(2)} GB) from ${man.source_repo}@${man.source_ref}`);
console.log(`scope=${mode}: present ${present}/${files.length}, missing ${missing} (${(missingBytes/1e9).toFixed(2)} GB)`);
if(mode==='check')process.exit(missing?2:0);
let done=0; const failures=[];
for(const f of files){ if(done>=limit)break;
  const p=path.join(ROOT,f.path);
  if(fs.existsSync(p)&&fs.statSync(p).size===f.bytes)continue;
  fs.mkdirSync(path.dirname(p),{recursive:true});
  // Contents API stream-errors on many large GLBs; git blob API by sha is the
  // reliable route (measured 2026-12-14: 103 contents failures, blob route
  // landed all). Try blob first when sha known, fall back to contents, retry.
  let buf=null,lastErr=null;
  for(let attempt=0;attempt<3&&!buf;attempt++){
    const routes=f.git_blob_sha?[`repos/${man.source_repo}/git/blobs/${f.git_blob_sha}`,
      `repos/${man.source_repo}/contents/${f.path}?ref=${man.source_ref}`]
      :[`repos/${man.source_repo}/contents/${f.path}?ref=${man.source_ref}`];
    for(const route of routes){
      try{ const b=execFileSync('gh',['api','-H','Accept: application/vnd.github.raw',route],
        {maxBuffer:512*1024*1024});
        if(b.length===f.bytes){buf=b;break;}
        lastErr=new Error(`size mismatch ${f.path}: got ${b.length} want ${f.bytes}`);
      }catch(e){ lastErr=e; }
    }
  }
  if(!buf){ failures.push(f.path+': '+(lastErr&&lastErr.message)); console.log('FAIL',f.path); continue; }
  fs.writeFileSync(p,buf); done++;
  console.log(`synced ${f.path} (${(f.bytes/1e6).toFixed(1)} MB)`);
}
console.log(`done: ${done} file(s) synced, ${failures.length} failed`);
if(failures.length){failures.forEach(f=>console.log('FAILED',f));process.exit(1);}
